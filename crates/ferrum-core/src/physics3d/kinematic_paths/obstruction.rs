//! Moving platform and dash obstruction: a prescribed group that would hit an
//! obstacle this slice stops (or keeps the safe prefix of a dash) before the
//! characters move.
use super::KinematicPath;
use crate::physics3d::kinematic_motion::{
    accepted_collider_motion, is_moving_kinematic, motion_bounds,
};
use crate::physics3d::world::native_id;
use crate::physics3d::{BodyId, PhysicsWorld3d};
use rapier3d::parry::{
    bounding_volume::BoundingVolume,
    query::{cast_shapes, cast_shapes_nonlinear, NonlinearRigidMotion, ShapeCastOptions},
};
use rapier3d::prelude as rp;
use std::collections::{BTreeMap, BTreeSet};

impl PhysicsWorld3d {
    /// Stops each moving platform group (a platform and the riders it
    /// carries) whose motion this slice would hit an obstacle, before the
    /// character moves. A sensor-sweeping dash keeps its safe prefix instead.
    /// Returns the stopped bodies; velocity bodies clipped to a prefix are
    /// added to `velocity_stops` and stop after the Rapier step.
    pub(in crate::physics3d) fn stop_blocked_platform_groups(
        &mut self,
        paths: &[KinematicPath],
        dt: f32,
        velocity_stops: &mut Vec<BodyId>,
    ) -> Vec<BodyId> {
        let mut platforms: BTreeSet<_> = paths.iter().map(|path| path.body).collect();
        platforms.extend(self.characters.values().filter_map(|rider| {
            rider
                .state
                .ground
                .filter(|_| rider.state.grounded)
                .map(|ground| ground.body)
        }));
        platforms.retain(|&id| is_moving_kinematic(&self.backend.bodies[native_id(id)]));
        if platforms.is_empty() {
            return Vec::new();
        }

        self.refresh_path_motion_queries();
        let schedule = self.backend_pass_schedule();
        let mut blocked = BTreeSet::new();
        let mut clipped = BTreeMap::<BodyId, f32>::new();
        let (mut casts, mut failures) = (0u32, 0u32);
        for id in platforms {
            let platform = &self.backend.bodies[native_id(id)];
            let prescribed = paths.iter().find(|path| path.body == id);
            let next = if platform.body_type() == rp::RigidBodyType::KinematicPositionBased {
                *platform.next_position()
            } else {
                super::super::kinematic_motion::accepted_kinematic_pose(platform, dt, &schedule)
            };
            let riders: Vec<_> = self
                .characters
                .iter()
                .filter(|(_, rider)| rider.stays_on(id))
                .map(|(&rider, _)| native_id(rider))
                .collect();
            let members = std::iter::once(native_id(id)).chain(riders.iter().copied());
            let sweep_sensors = prescribed.is_some_and(|path| path.sweep_sensors);
            let mut blocker = None;
            let mut dash_stop: Option<(f32, Option<BodyId>)> = None;
            let blocked_group = members.clone().any(|handle| {
                self.backend.bodies[handle]
                    .colliders()
                    .iter()
                    .any(|&fixture| {
                        let collider = &self.backend.colliders[fixture];
                        if !collider.is_enabled() || (collider.is_sensor() && !sweep_sensors) {
                            return false;
                        }
                        let motion = if handle == native_id(id) {
                            accepted_collider_motion(platform, collider, dt, &schedule)
                        } else {
                            let start = *collider.position();
                            let delta = next
                                * platform
                                    .position()
                                    .inverse_transform_point(start.translation)
                                - start.translation;
                            NonlinearRigidMotion::new(
                                start,
                                rp::Vector::ZERO,
                                delta,
                                rp::Vector::ZERO,
                            )
                        };
                        let bounds = motion_bounds(collider.shape(), &motion);
                        self.backend
                            .query_pipeline()
                            .intersect_aabb_conservative(bounds)
                            .any(|(other_id, other)| {
                                if !other.is_enabled()
                                    || other.is_sensor()
                                    || members.clone().any(|member| other.parent() == Some(member))
                                    || handle == native_id(id)
                                        && other.parent().is_some_and(|actor| {
                                            let (slot, generation) = actor.into_raw_parts();
                                            self.characters
                                                .contains_key(&BodyId { slot, generation })
                                        })
                                    || !collider.collision_groups().test(other.collision_groups())
                                    || !self
                                        .contact_policies
                                        .pair_allows(Some(handle), other.parent())
                                    || !self.contact_policies.one_way_allows(
                                        other_id,
                                        other,
                                        collider.shape(),
                                        collider.position(),
                                    )
                                {
                                    return false;
                                }
                                let other_body =
                                    other.parent().and_then(|id| self.backend.bodies.get(id));
                                if other_body.is_some_and(|body| !body.is_enabled()) {
                                    return false;
                                }
                                let other_motion = other_body.map_or_else(
                                    || NonlinearRigidMotion::constant_position(*other.position()),
                                    |body| {
                                        if !body.is_dynamic() {
                                            return accepted_collider_motion(
                                                body, other, dt, &schedule,
                                            );
                                        }
                                        let predicted = super::super::dynamics::predicted_pose(
                                            body,
                                            self.backend.gravity,
                                            dt,
                                        );
                                        let local = other
                                            .position_wrt_parent()
                                            .copied()
                                            .unwrap_or_default();
                                        NonlinearRigidMotion::new(
                                            *other.position(),
                                            local.inverse() * body.local_center_of_mass(),
                                            predicted * body.local_center_of_mass()
                                                - *body.position() * body.local_center_of_mass(),
                                            (predicted.rotation * body.rotation().inverse())
                                                .to_scaled_axis(),
                                        )
                                    },
                                );
                                if let Some(body) = other_body.filter(|body| body.is_dynamic()) {
                                    // Discrete contacts cover poses that arrive together. Hold a
                                    // fast authored path that would cross a non-CCD body's whole shape.
                                    if handle != native_id(id)
                                        || prescribed.is_none()
                                        || body.is_ccd_enabled() && self.config.solver.continuous
                                        || !motion_bounds(other.shape(), &other_motion)
                                            .intersects(&bounds)
                                        || collider
                                            .shape()
                                            .compute_aabb(&motion.position_at_time(1.))
                                            .intersects(
                                                &other.shape().compute_aabb(
                                                    &other_motion.position_at_time(1.),
                                                ),
                                            )
                                    {
                                        return false;
                                    }
                                }
                                if motion.angvel == rp::Vector::ZERO
                                    && other_motion.angvel == rp::Vector::ZERO
                                    && motion.linvel == other_motion.linvel
                                {
                                    return false;
                                }
                                casts = casts.saturating_add(1);
                                let hit = if motion.angvel == rp::Vector::ZERO
                                    && other_motion.angvel == rp::Vector::ZERO
                                {
                                    cast_shapes(
                                        &motion.start,
                                        motion.linvel,
                                        collider.shape(),
                                        &other_motion.start,
                                        other_motion.linvel,
                                        other.shape(),
                                        ShapeCastOptions {
                                            max_time_of_impact: 1.,
                                            stop_at_penetration: false,
                                            target_distance: if sweep_sensors {
                                                0.0001 * self.config.length_unit
                                            } else {
                                                0.
                                            },
                                            ..Default::default()
                                        },
                                    )
                                } else {
                                    cast_shapes_nonlinear(
                                        &motion,
                                        collider.shape(),
                                        &other_motion,
                                        other.shape(),
                                        0.,
                                        1.,
                                        false,
                                    )
                                };
                                let time = match hit {
                                    Ok(hit) => hit.map(|hit| hit.time_of_impact),
                                    Err(_) => {
                                        failures = failures.saturating_add(1);
                                        Some(0.)
                                    }
                                };
                                let Some(time) = time.filter(|&time| time < 1.) else {
                                    return false;
                                };
                                let hit_blocker = if other_body.is_some_and(is_moving_kinematic) {
                                    other.parent().map(|body| {
                                        let (slot, generation) = body.into_raw_parts();
                                        BodyId { slot, generation }
                                    })
                                } else {
                                    None
                                };
                                if sweep_sensors && riders.is_empty() {
                                    if dash_stop.is_none_or(|(old, _)| time < old) {
                                        dash_stop = Some((
                                            time,
                                            hit_blocker
                                                .filter(|b| !paths.iter().any(|p| p.body == *b)),
                                        ));
                                    }
                                    return false;
                                }
                                blocker = hit_blocker;
                                true
                            })
                    })
            });
            if blocked_group {
                blocked.insert(id);
                // The rider and the incoming carrier share the same obstructed gap.
                blocked.extend(blocker);
            }
            if let Some((time, incoming)) = dash_stop {
                for body in std::iter::once(id).chain(incoming) {
                    clipped
                        .entry(body)
                        .and_modify(|old| *old = old.min(time))
                        .or_insert(time);
                }
            }
        }
        self.record_path_queries(casts, failures);
        for &id in &blocked {
            self.stop_prescribed_body(id);
        }
        for (id, fraction) in clipped {
            if !blocked.insert(id) {
                continue;
            }
            // A dash uses the cast's safe prefix so contact can consume its
            // remaining travel. A blocked carrier above stops as a whole.
            let body = &mut self.backend.bodies[native_id(id)];
            if body.body_type() == rp::RigidBodyType::KinematicPositionBased {
                body.set_next_kinematic_position(
                    super::super::kinematic_paths::interpolate_kinematic_pose(
                        *body.position(),
                        *body.next_position(),
                        f64::from(fraction),
                    ),
                );
            } else {
                body.set_linvel(body.linvel() * fraction, true);
                body.set_angvel(body.angvel() * fraction, true);
                velocity_stops.push(id);
            }
        }
        blocked.into_iter().collect()
    }

    fn refresh_path_motion_queries(&mut self) {
        let schedule = self.backend_pass_schedule();
        for (_, body) in self
            .backend
            .bodies
            .iter()
            .filter(|(_, b)| b.is_enabled() && b.is_kinematic())
        {
            for &id in body.colliders() {
                if let Some(collider) = self.backend.colliders.get(id).filter(|c| c.is_enabled()) {
                    let motion = accepted_collider_motion(
                        body,
                        collider,
                        self.backend.integration_parameters.dt,
                        &schedule,
                    );
                    self.backend.broad_phase.set_aabb(
                        &self.backend.integration_parameters,
                        id,
                        motion_bounds(collider.shape(), &motion),
                    );
                }
            }
        }
    }
}
