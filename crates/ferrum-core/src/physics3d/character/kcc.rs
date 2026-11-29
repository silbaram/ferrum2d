//! Rapier KCC movement, platform transport and capsule separation.
use super::*;
use crate::physics3d::kinematic_motion::{
    accepted_collider_motion, is_moving_kinematic, motion_bounds,
};
use crate::physics3d::query_policy::{solid_target, ContactSource};
use rapier3d::control::EffectiveCharacterMovement;
use rapier3d::parry::{
    bounding_volume::BoundingVolume,
    query::{cast_shapes, cast_shapes_nonlinear, contact, NonlinearRigidMotion},
};
use std::collections::{BTreeMap, BTreeSet};
mod kinematic_push;
#[cfg(test)]
mod plan_tests;

pub(in crate::physics3d) struct MovePlan {
    id: BodyId,
    body_pose: rp::Pose,
    shape_pose: rp::Pose,
    shape: rp::SharedShape,
    groups: rp::InteractionGroups,
    controller: KinematicCharacterController,
    translation: rp::Vector,
    drive_velocity: rp::Vector,
}

impl MovePlan {
    /// This plan's capsule asking a contact query from `pose`.
    fn source<'a>(&'a self, pose: &'a rp::Pose) -> ContactSource<'a> {
        ContactSource {
            body: Some(native_id(self.id)),
            groups: self.groups,
            shape: self.shape.as_ref(),
            pose,
        }
    }
}

/// The slice's character move plans, held across the Rapier step.
pub(in crate::physics3d) struct CharacterMoves(Vec<MovePlan>);

/// Vertical speed for this slice after jump, external input and gravity.
#[derive(Clone, Copy)]
struct VerticalSpeed {
    /// The jump speed consumed this slice, or zero.
    jump: f32,
    grounded: bool,
    speed: f32,
    /// The vertical part of the move; zero while grounded and falling.
    walking: f32,
}

/// One character's move for this slice, from its input and state.
struct MoveIntent {
    vertical: VerticalSpeed,
    /// No autostep or snapping: depenetration and support carry.
    simple: KinematicCharacterController,
    /// The locomotion controller; snaps only while it keeps resting ground.
    controller: KinematicCharacterController,
    desired: rp::Vector,
    /// A grounded lateral walk uses the shared low-clearance move.
    use_clearance: bool,
    /// The support whose contact the move ignores.
    ignored: Option<rp::RigidBodyHandle>,
}

/// What the locomotion move accepted and touched.
struct Locomotion {
    translation: rp::Vector,
    sliding: bool,
    dropped_contacts: usize,
    blocked_by_character: bool,
    dynamic_ceiling: bool,
    solid_ceiling: bool,
}

/// The character state this slice publishes. A ceiling stops the rise
/// unless only a dynamic body was above.
fn record_kcc_state(
    runtime: &mut CharacterRuntime,
    up: rp::Vector,
    intent: &MoveIntent,
    locomotion: &Locomotion,
    carried_by: Option<BodyId>,
    carry: rp::Vector,
) {
    let speed = intent.vertical.speed;
    let hit_ceiling =
        speed > 0. && (intent.desired - locomotion.translation).dot(up) > runtime.config.skin_width;
    runtime.state = CharacterState {
        vertical_speed: if hit_ceiling && (!locomotion.dynamic_ceiling || locomotion.solid_ceiling)
        {
            0.
        } else {
            speed
        },
        sliding: locomotion.sliding,
        hit_ceiling,
        dropped_contacts: locomotion.dropped_contacts,
        blocked_by_character: locomotion.blocked_by_character,
        carried_by,
        carry_translation: carry.to_array(),
        ..CharacterState::default()
    };
}

#[derive(Clone, Copy)]
enum KccQuery {
    Terrain,
    StaticTerrain,
    Locomotion,
}

impl PhysicsWorld3d {
    /// Plans and applies every character's move for this slice before the
    /// Rapier step. `stopped` collects kinematic bodies stopped by a character
    /// they could not push.
    pub(in crate::physics3d) fn begin_character_moves(
        &mut self,
        dt: f32,
        stopped: &mut Vec<BodyId>,
    ) -> CharacterMoves {
        let mut characters = std::mem::take(&mut self.characters);
        self.character_order.clear();
        self.character_order.extend(characters.keys().copied());
        let mut plans = Vec::with_capacity(characters.len());
        for (&id, runtime) in &mut characters {
            runtime.support_motion = None;
            if let Some(plan) = self.kcc_plan(id, runtime, dt) {
                plans.push(plan);
            }
        }
        self.separate_kcc_crowd(&mut plans, &mut characters);
        self.push_characters_with_kinematics(&mut plans, &mut characters, stopped);
        for plan in &plans {
            let translation = plan.translation;
            let runtime = characters.get_mut(&plan.id).unwrap();
            runtime.state.translation = translation.to_array();
            runtime.state.velocity = (translation / dt).to_array();
            if runtime.config.push_mass > 0. {
                self.kcc_push_dynamic(plan, runtime, dt);
            }
            self.backend.bodies[native_id(plan.id)].set_next_kinematic_position(
                rp::Pose::from_translation(translation) * plan.body_pose,
            );
        }
        self.characters = characters;
        CharacterMoves(plans)
    }

    /// Reads the moves Rapier accepted and updates each character's ground.
    pub(in crate::physics3d) fn finish_character_moves(&mut self, moves: CharacterMoves, dt: f32) {
        let CharacterMoves(mut plans) = moves;
        self.reconcile_dynamic_character_support();
        let mut characters = std::mem::take(&mut self.characters);
        for plan in &mut plans {
            let runtime = characters.get_mut(&plan.id).unwrap();
            let position = self.backend.bodies[native_id(plan.id)].translation();
            let translation = position - plan.body_pose.translation;
            runtime.state.translation = translation.to_array();
            runtime.state.velocity = (translation / dt).to_array();
            plan.shape_pose = *self.backend.colliders[native_collider(runtime.collider)].position();
            let moved_up = rp::Vector::from(runtime.tick_velocity).dot(plan.controller.up) > 0.
                && (rp::Vector::from(runtime.state.translation)
                    - rp::Vector::from(runtime.state.carry_translation))
                .dot(plan.controller.up)
                    > 0.;
            let support = if runtime.state.vertical_speed <= 0. && !moved_up {
                super::character_ground(&self.backend, &self.contact_policies, plan.id, runtime)
                    .or_else(|| self.kcc_ground(plan, runtime.config.skin_width * 2.))
            } else {
                None
            };
            runtime.state.ground = support;
            runtime.state.grounded = support.is_some();
            if support.is_some() {
                runtime.state.vertical_speed = 0.;
                runtime.state.sliding = false;
            }
        }
        self.characters = characters;
    }

    fn kcc_ground(&self, plan: &MovePlan, distance: f32) -> Option<ColliderRef> {
        let up = plan.controller.up;
        let walkable = |normal_up: f32| {
            crate::physics3d::character_geometry::walkable_slope(
                normal_up,
                plan.controller.max_slope_climb_angle,
            )
        };
        let options = ShapeCastOptions {
            max_time_of_impact: distance,
            target_distance: 0.,
            stop_at_penetration: true,
            compute_impact_geometry_on_penetration: true,
        };
        let shape = plan.shape.as_ref();
        let handle = self.kcc_query(
            plan,
            plan.shape_pose,
            None,
            rp::QueryFilterFlags::empty(),
            KccQuery::Terrain,
            |queries| {
                let (first, hit) = queries.cast_shape(&plan.shape_pose, -up, shape, options)?;
                if walkable(hit.normal1.dot(up)) {
                    return Some(first);
                }
                // A wall can win the down cast at time zero. Filter by slope before
                // ranking the remaining hits, including parts of that collider.
                let bounds = shape.compute_aabb(&plan.shape_pose);
                let sweep = bounds.merged(&bounds.translated(-up * distance));
                let cast = |pose: &rp::Pose, target: &dyn rp::Shape| {
                    cast_shapes(
                        pose,
                        rp::Vector::ZERO,
                        target,
                        &plan.shape_pose,
                        -up,
                        shape,
                        options,
                    )
                    .ok()
                    .flatten()
                    .filter(|hit| walkable((pose.rotation * hit.normal1).dot(up)))
                    .map(|hit| hit.time_of_impact)
                };
                queries
                    .intersect_aabb_conservative(sweep)
                    .filter_map(|(id, collider)| {
                        let pose = collider.position();
                        let target = collider.shape();
                        let time = if let Some(composite) = target.as_composite_shape() {
                            let bounds = shape.compute_aabb(&pose.inv_mul(&plan.shape_pose));
                            let local_travel = pose.rotation.inverse() * (-up * distance);
                            let bounds = bounds.merged(&bounds.translated(local_travel));
                            let mut best = None;
                            for id in composite.bvh().intersect_aabb(&bounds) {
                                composite.map_part_at(id, &mut |offset, part, _| {
                                    let part_pose = offset.map_or(*pose, |p| pose * p);
                                    if let Some(time) = cast(&part_pose, part) {
                                        best = Some(best.map_or(time, |old| f32::min(old, time)));
                                    }
                                });
                            }
                            best
                        } else {
                            cast(pose, target)
                        }?;
                        Some((time, id))
                    })
                    .min_by(|(a, a_id), (b, b_id)| {
                        a.total_cmp(b)
                            .then_with(|| collider_id(*a_id).cmp(&collider_id(*b_id)))
                    })
                    .map(|(_, id)| id)
            },
        )?;
        collider_ref(handle, &self.backend.colliders[handle])
    }

    /// Plans one character's move for this slice: vertical speed, move
    /// intent, locomotion, support carry, then the recorded state.
    fn kcc_plan(&self, id: BodyId, runtime: &mut CharacterRuntime, dt: f32) -> Option<MovePlan> {
        let body = &self.backend.bodies[native_id(id)];
        let collider = &self.backend.colliders[native_collider(runtime.collider)];
        if !body.is_enabled() || !collider.is_enabled() {
            runtime.state = CharacterState::default();
            return None;
        }
        let mut plan = MovePlan {
            id,
            body_pose: *body.position(),
            shape_pose: *collider.position(),
            shape: collider.shared_shape().clone(),
            groups: collider.collision_groups(),
            controller: runtime.config.controller(),
            translation: rp::Vector::ZERO,
            drive_velocity: rp::Vector::ZERO,
        };
        let vertical = self.kcc_vertical_speed(body, runtime, plan.controller.up, dt);
        let intent = self.kcc_intent(&mut plan, runtime, vertical, dt);
        let locomotion = self.kcc_locomotion(&mut plan, &intent, runtime);
        let (mut carried_by, mut carry) = self.kcc_carry(&mut plan, &intent, runtime, dt);
        if self.config.space == Space::PlanarXy {
            plan.translation.z = 0.;
            carry.z = 0.;
        }
        if carry == rp::Vector::ZERO {
            carried_by = None;
        }
        record_kcc_state(
            runtime,
            plan.controller.up,
            &intent,
            &locomotion,
            carried_by,
            carry,
        );
        Some(plan)
    }

    /// Consumes the jump and external inputs and integrates gravity.
    fn kcc_vertical_speed(
        &self,
        body: &rp::RigidBody,
        runtime: &mut CharacterRuntime,
        up: rp::Vector,
        dt: f32,
    ) -> VerticalSpeed {
        let jump = std::mem::take(&mut runtime.input.jump_speed);
        let grounded = runtime.state.grounded;
        let max_speed = runtime.config.max_vertical_speed;
        let mut speed = if grounded && jump > 0. {
            jump
        } else {
            runtime.state.vertical_speed
        };
        if runtime.config.push_mass > 0. {
            let impulse = rp::Vector::from(std::mem::take(&mut runtime.pending_impulse));
            let external = rp::Vector::from(runtime.external_velocity)
                + (rp::Vector::from(runtime.external_force) * dt + impulse)
                    / runtime.config.push_mass;
            let vertical = external.dot(up);
            speed += vertical;
            runtime.external_velocity = (external - up * vertical).to_array();
        }
        speed = (speed + self.backend.gravity.dot(up) * body.gravity_scale() * dt)
            .clamp(-max_speed, max_speed);
        // A grounded character does not walk downward into its support.
        let walking = if grounded && jump == 0. && speed < 0. {
            0.
        } else {
            speed
        };
        VerticalSpeed {
            jump,
            grounded,
            speed,
            walking,
        }
    }

    /// Chooses the controllers, the moving support and this slice's move.
    fn kcc_intent(
        &self,
        plan: &mut MovePlan,
        runtime: &CharacterRuntime,
        vertical: VerticalSpeed,
        dt: f32,
    ) -> MoveIntent {
        let up = plan.controller.up;
        let VerticalSpeed {
            jump,
            grounded,
            speed,
            walking,
        } = vertical;
        let simple = KinematicCharacterController {
            autostep: None,
            snap_to_ground: None,
            ..plan.controller
        };
        let moving_support = runtime
            .state
            .ground
            .filter(|_| grounded && jump == 0.)
            .map(|ground| native_id(ground.body))
            .filter(|&handle| {
                let support = &self.backend.bodies[handle];
                match support.body_type() {
                    rp::RigidBodyType::KinematicPositionBased => {
                        support.position() != support.next_position()
                    }
                    rp::RigidBodyType::KinematicVelocityBased | rp::RigidBodyType::Dynamic => {
                        support.linvel() != rp::Vector::ZERO || support.angvel() != rp::Vector::ZERO
                    }
                    _ => false,
                }
            });
        let mut controller = plan.controller;
        if !grounded || jump > 0. || speed > 0. || moving_support.is_some() {
            controller.snap_to_ground = None;
        }
        plan.drive_velocity = rp::Vector::from(runtime.input.velocity)
            + rp::Vector::from(runtime.tick_velocity)
            + rp::Vector::from(runtime.external_velocity)
            + up * walking;
        let desired = plan.drive_velocity * dt;
        let lateral = desired - up * desired.dot(up);
        let use_clearance = moving_support.is_none()
            && jump == 0.
            && walking <= 0.
            && lateral.length_squared() > 0.;
        // Preserve the exact resting pose on an already accepted support.
        // Other static overlaps still go through KCC depenetration.
        let ignored = if grounded && desired == rp::Vector::ZERO {
            runtime.state.ground.map(|support| native_id(support.body))
        } else {
            moving_support
        };
        MoveIntent {
            vertical,
            simple,
            controller,
            desired,
            use_clearance,
            ignored,
        }
    }

    /// Depenetrates, runs the locomotion move and sorts its contacts.
    fn kcc_locomotion(
        &self,
        plan: &mut MovePlan,
        intent: &MoveIntent,
        runtime: &mut CharacterRuntime,
    ) -> Locomotion {
        let desired = intent.desired;
        let grounded = intent.vertical.grounded;
        let walking = intent.vertical.walking;
        if !intent.use_clearance {
            // A zero move depenetrates static geometry before a normal KCC move.
            plan.translation = self
                .kcc_move(plan, intent.simple, rp::Vector::ZERO, intent.ignored)
                .translation;
        }
        runtime.collisions.clear();
        let mut external = rp::Vector::from(runtime.external_velocity);
        let mut dropped_contacts = 0;
        let mut blocked_by_character = false;
        let pose = rp::Pose::from_translation(plan.translation) * plan.shape_pose;
        let movement = self.kcc_query(
            plan,
            pose,
            intent.ignored,
            if desired == rp::Vector::ZERO {
                rp::QueryFilterFlags::EXCLUDE_DYNAMIC
            } else {
                rp::QueryFilterFlags::empty()
            },
            if desired == rp::Vector::ZERO {
                KccQuery::StaticTerrain
            } else {
                KccQuery::Locomotion
            },
            |query| {
                if intent.use_clearance {
                    // Share the stationary clearance handling with traversal
                    // probes, particularly when a capsule fits a low ceiling.
                    return super::super::character_query::move_with_clearance(
                        &self.backend,
                        &query,
                        &intent.controller,
                        &runtime.config,
                        self.config.length_unit,
                        plan.shape.as_ref(),
                        &pose,
                        desired,
                        grounded && walking == 0.,
                        &mut runtime.collisions,
                        &mut dropped_contacts,
                    )
                    .0;
                }
                intent.controller.move_shape(
                    0.,
                    &query,
                    plan.shape.as_ref(),
                    &pose,
                    desired,
                    |hit| {
                        blocked_by_character |= self.kcc_peer(&self.backend.colliders[hit.handle]);
                        if runtime.config.push_mass == 0. {
                            return;
                        }
                        if runtime.collisions.len() < 32 {
                            runtime.collisions.push(hit);
                        } else {
                            dropped_contacts += 1;
                        }
                    },
                )
            },
        );
        let mut locomotion = Locomotion {
            translation: movement.translation,
            sliding: movement.is_sliding_down_slope,
            dropped_contacts,
            blocked_by_character,
            dynamic_ceiling: false,
            solid_ceiling: false,
        };
        self.sort_kcc_contacts(plan, runtime, &mut external, &mut locomotion);
        runtime.external_velocity = external.to_array();
        plan.translation += movement.translation;
        locomotion
    }

    /// Keeps the dynamic contacts for pushing and drops the rest. A wall
    /// contact cancels the external velocity into it; contacts above mark a
    /// dynamic or solid ceiling.
    fn sort_kcc_contacts(
        &self,
        plan: &MovePlan,
        runtime: &mut CharacterRuntime,
        external: &mut rp::Vector,
        locomotion: &mut Locomotion,
    ) {
        let up = plan.controller.up;
        let push_mass = runtime.config.push_mass;
        runtime.collisions.retain(|hit| {
            let target = &self.backend.colliders[hit.handle];
            locomotion.blocked_by_character |= self.kcc_peer(target);
            if push_mass == 0. {
                return false;
            }
            let normal = super::super::character_geometry::collision_normal(
                target,
                plan.shape.as_ref(),
                hit,
            );
            let dynamic = target
                .parent()
                .is_some_and(|id| self.backend.bodies[id].is_dynamic());
            if normal.dot(up) < -1.0e-4 {
                locomotion.dynamic_ceiling |= dynamic;
                locomotion.solid_ceiling |= !dynamic;
            }
            if dynamic {
                return true;
            }
            let horizontal = normal - up * normal.dot(up);
            if let Some(direction) = horizontal.try_normalize() {
                *external -= direction * external.dot(direction).min(0.);
            }
            false
        });
    }

    /// Walks against the current support pose, then transports the resulting
    /// anchor with the support. Returns the carrying body and the carry.
    fn kcc_carry(
        &self,
        plan: &mut MovePlan,
        intent: &MoveIntent,
        runtime: &mut CharacterRuntime,
        dt: f32,
    ) -> (Option<BodyId>, rp::Vector) {
        let up = plan.controller.up;
        let mut carried_by = None;
        let mut carry = rp::Vector::ZERO;
        let Some((support, platform)) = runtime
            .state
            .ground
            .filter(|_| intent.vertical.grounded && intent.vertical.jump == 0.)
            .and_then(|support| {
                self.backend
                    .bodies
                    .get(native_id(support.body))
                    .map(|platform| (support, platform))
            })
        else {
            return (carried_by, carry);
        };
        let handle = native_id(support.body);
        let next = match platform.body_type() {
            rp::RigidBodyType::KinematicPositionBased => Some(*platform.next_position()),
            rp::RigidBodyType::KinematicVelocityBased => {
                Some(platform.predict_position_using_velocity(dt))
            }
            _ => None,
        };
        if next.is_none() && !platform.is_dynamic() {
            return (carried_by, carry);
        }
        let pose = rp::Pose::from_translation(plan.translation) * plan.shape_pose;
        let shape = plan.shape.as_ref();
        let fixture = &self.backend.colliders[native_collider(support.collider)];
        let local = rotating_face_anchor(fixture, shape, &pose, up, platform.angvel())
            .or_else(|| {
                contact(
                    fixture.position(),
                    fixture.shape(),
                    &pose,
                    shape,
                    runtime.config.skin_width * 2.05,
                )
                .ok()
                .flatten()
                .map(|hit| platform.position().inverse_transform_point(hit.point1))
            })
            .unwrap_or_else(|| {
                platform
                    .position()
                    .inverse_transform_point(pose.translation)
            });
        let anchor = *platform.position() * local;
        runtime.support_motion = Some((support.body, local, anchor));
        let next = next.unwrap_or(*platform.position());
        let delta = next * local - anchor;
        if delta.length_squared() > 1.0e-12 {
            carry = self
                .kcc_move(plan, intent.simple, delta, Some(handle))
                .translation;
            plan.translation += carry;
            if carry != rp::Vector::ZERO {
                carried_by = Some(support.body);
            }
        }
        (carried_by, carry)
    }

    fn kcc_peer(&self, collider: &rp::Collider) -> bool {
        collider.parent().is_some_and(|parent| {
            let (slot, generation) = parent.into_raw_parts();
            self.character_order
                .binary_search(&BodyId { slot, generation })
                .is_ok()
        })
    }

    fn kcc_query<T>(
        &self,
        plan: &MovePlan,
        pose: rp::Pose,
        ignore: Option<rp::RigidBodyHandle>,
        excluded: rp::QueryFilterFlags,
        kind: KccQuery,
        query: impl FnOnce(rp::QueryPipeline<'_>) -> T,
    ) -> T {
        let source = plan.source(&pose);
        let allowed = |handle, c: &rp::Collider| {
            solid_target(source.groups, c)
                && c.parent().is_none_or(|parent| {
                    Some(parent) != ignore
                        && if self.kcc_peer(c) {
                            matches!(kind, KccQuery::Locomotion)
                        } else {
                            matches!(kind, KccQuery::Terrain)
                                || !is_moving_kinematic(&self.backend.bodies[parent])
                        }
                })
                && self.contact_policies.allows(&source, handle, c)
        };
        query(
            self.backend
                .query_pipeline_with_filter(source.query_filter(excluded, &allowed)),
        )
    }

    fn kcc_move(
        &self,
        plan: &MovePlan,
        controller: KinematicCharacterController,
        desired: rp::Vector,
        ignore: Option<rp::RigidBodyHandle>,
    ) -> EffectiveCharacterMovement {
        let pose = rp::Pose::from_translation(plan.translation) * plan.shape_pose;
        // Platform transport is applied explicitly. A zero query dt disables KCC surface friction.
        let excluded = if desired == rp::Vector::ZERO {
            // Rapier separates incoming dynamic bodies from the kinematic actor.
            rp::QueryFilterFlags::EXCLUDE_DYNAMIC
        } else {
            rp::QueryFilterFlags::empty()
        };
        self.kcc_query(
            plan,
            pose,
            ignore,
            excluded,
            if desired == rp::Vector::ZERO {
                KccQuery::StaticTerrain
            } else {
                KccQuery::Terrain
            },
            |q| controller.move_shape(0., &q, plan.shape.as_ref(), &pose, desired, |_| {}),
        )
    }

    fn kcc_push_dynamic(&mut self, plan: &MovePlan, runtime: &mut CharacterRuntime, dt: f32) {
        let mut before = BTreeMap::new();
        for hit in &runtime.collisions {
            let Some(id) = self.backend.colliders[hit.handle].parent() else {
                continue;
            };
            if let Some(body) = self.backend.bodies.get(id).filter(|b| b.is_dynamic()) {
                before
                    .entry(id.into_raw_parts())
                    .or_insert((id, body.linvel(), body.angvel()));
            }
        }
        if before.is_empty() {
            return;
        }
        let source = plan.source(&plan.shape_pose);
        // Only the dynamic bodies this move touched; the actor itself is
        // kinematic, so ONLY_DYNAMIC already leaves it out.
        let filter = rp::QueryFilter {
            flags: rp::QueryFilterFlags::ONLY_DYNAMIC | rp::QueryFilterFlags::EXCLUDE_SENSORS,
            groups: Some(plan.groups),
            predicate: Some(&|handle, collider| {
                collider
                    .parent()
                    .is_some_and(|id| before.contains_key(&id.into_raw_parts()))
                    && self.contact_policies.allows(&source, handle, collider)
            }),
            ..rp::QueryFilter::default()
        };
        let mut queries = self.backend.broad_phase.as_query_pipeline_mut(
            self.backend.narrow_phase.query_dispatcher(),
            &mut self.backend.bodies,
            &mut self.backend.colliders,
            filter,
        );
        plan.controller.solve_character_collision_impulses(
            dt,
            &mut queries,
            plan.shape.as_ref(),
            runtime.config.push_mass,
            &runtime.collisions,
        );
        // Rapier applies an impulse at each manifold point. Bound the net
        // reaction by the available drive. An upward hit uses the reduced
        // mass once so additional ceiling points cannot spend the jump twice.
        let mass = runtime.config.push_mass;
        let mut drive = plan.drive_velocity;
        let mut reaction = rp::Vector::ZERO;
        for &(id, linear, angular) in before.values() {
            let body = &mut queries.bodies[id];
            let impulse = (body.linvel() - linear) * body.mass();
            let Some(direction) = impulse.try_normalize() else {
                continue;
            };
            let available_speed = drive.dot(direction).max(0.);
            let mut accepted = available_speed * mass;
            if runtime.state.hit_ceiling && direction.dot(plan.controller.up) > 0. {
                let reduced_mass = body.mass() * mass / (body.mass() + mass);
                let upward_limit = (available_speed - linear.dot(direction)).max(0.) * reduced_mass;
                accepted = accepted.min(upward_limit);
            }
            let scale = (accepted / impulse.length()).min(1.);
            if scale < 1. {
                body.set_linvel(linear.lerp(body.linvel(), scale), true);
                body.set_angvel(angular.lerp(body.angvel(), scale), true);
            }
            let applied = (body.linvel() - linear) * (body.mass() / mass);
            drive -= applied;
            reaction += applied;
        }
        let vertical = reaction.dot(plan.controller.up);
        let limit = runtime.config.max_vertical_speed;
        runtime.state.vertical_speed =
            (runtime.state.vertical_speed - vertical).clamp(-limit, limit);
        runtime.external_velocity = (rp::Vector::from(runtime.external_velocity)
            - (reaction - plan.controller.up * vertical))
            .to_array();
    }

    fn separate_kcc_crowd(
        &self,
        plans: &mut [MovePlan],
        characters: &mut std::collections::BTreeMap<BodyId, CharacterRuntime>,
    ) {
        if plans.len() < 2 {
            return;
        }
        let mut cut = vec![1_f32; plans.len()];
        let mut groups: Vec<_> = (0..plans.len()).collect();
        let swept_bounds: Vec<_> = plans
            .iter()
            .map(|plan| {
                let initial = plan.shape.compute_aabb(&plan.shape_pose);
                initial.merged(&initial.translated(plan.translation))
            })
            .collect();
        let options = ShapeCastOptions {
            max_time_of_impact: 1.,
            stop_at_penetration: false,
            ..ShapeCastOptions::default()
        };
        for (i, a) in plans.iter().enumerate() {
            for (j, b) in plans.iter().enumerate().skip(i + 1) {
                if !swept_bounds[i].intersects(&swept_bounds[j])
                    || !a.groups.test(b.groups)
                    || !self
                        .contact_policies
                        .pair_allows(Some(native_id(a.id)), Some(native_id(b.id)))
                {
                    continue;
                }
                // One common fraction prevents an earlier stop from allowing a
                // following rider to finish a different part of the same motion.
                let left = crowd_group(&mut groups, i);
                let right = crowd_group(&mut groups, j);
                let group = left.min(right);
                groups[left.max(right)] = group;
                cut[group] = cut[left].min(cut[right]);
                if a.translation == b.translation {
                    continue;
                }
                characters
                    .get_mut(&a.id)
                    .unwrap()
                    .state
                    .character_pair_casts += 1;
                characters
                    .get_mut(&b.id)
                    .unwrap()
                    .state
                    .character_pair_casts += 1;
                if contact(
                    &a.shape_pose,
                    a.shape.as_ref(),
                    &b.shape_pose,
                    b.shape.as_ref(),
                    0.,
                )
                .is_ok_and(|hit| {
                    hit.is_some_and(|hit| (b.translation - a.translation).dot(hit.normal1) < 0.)
                }) {
                    cut[group] = 0.;
                    continue;
                }
                if let Ok(Some(hit)) = cast_shapes(
                    &a.shape_pose,
                    a.translation,
                    a.shape.as_ref(),
                    &b.shape_pose,
                    b.translation,
                    b.shape.as_ref(),
                    options,
                ) {
                    cut[group] = cut[group].min(hit.time_of_impact);
                }
            }
        }
        for (index, plan) in plans.iter_mut().enumerate() {
            let fraction = cut[crowd_group(&mut groups, index)];
            if fraction < 1. {
                plan.translation *= fraction;
                let runtime = characters.get_mut(&plan.id).unwrap();
                runtime.state.blocked_by_character = true;
                runtime.state.carry_translation =
                    (rp::Vector::from(runtime.state.carry_translation) * fraction).to_array();
                let end = plan.shape_pose.translation + plan.translation;
                // A peer can stop us before a proposed hit on a dynamic body.
                runtime.collisions.retain(|hit| {
                    (end - hit.character_pos.translation).dot(hit.hit.normal1)
                        <= runtime.config.skin_width * 0.01
                });
            }
        }
        let mut corrections = vec![rp::Vector::ZERO; plans.len()];
        let mut poses = Vec::with_capacity(plans.len());
        // Resolve endpoint capsule overlaps in stable body order and clip corrections against scenery.
        for _ in 0..4 {
            corrections.fill(rp::Vector::ZERO);
            poses.clear();
            poses.extend(plans.iter().map(|p| {
                let pose = rp::Pose::from_translation(p.translation) * p.shape_pose;
                (pose, p.shape.compute_aabb(&pose))
            }));
            for (i, a) in plans.iter().enumerate() {
                for (j, b) in plans.iter().enumerate().skip(i + 1) {
                    if !poses[i].1.intersects(&poses[j].1)
                        || !a.groups.test(b.groups)
                        || !self
                            .contact_policies
                            .pair_allows(Some(native_id(a.id)), Some(native_id(b.id)))
                    {
                        continue;
                    }
                    characters
                        .get_mut(&a.id)
                        .unwrap()
                        .state
                        .character_pair_contact_checks += 1;
                    characters
                        .get_mut(&b.id)
                        .unwrap()
                        .state
                        .character_pair_contact_checks += 1;
                    let Some(hit) = contact(
                        &poses[i].0,
                        a.shape.as_ref(),
                        &poses[j].0,
                        b.shape.as_ref(),
                        0.,
                    )
                    .expect("character capsules support contact queries")
                    .filter(|hit| hit.dist < 0.) else {
                        continue;
                    };
                    let up = a.controller.up;
                    let normal = (hit.normal1 - up * hit.normal1.dot(up))
                        .try_normalize()
                        .unwrap_or(rp::Vector::X);
                    let correction = normal * (-0.5 * hit.dist);
                    corrections[i] -= correction;
                    corrections[j] += correction;
                    characters
                        .get_mut(&a.id)
                        .unwrap()
                        .state
                        .blocked_by_character = true;
                    characters
                        .get_mut(&b.id)
                        .unwrap()
                        .state
                        .blocked_by_character = true;
                }
            }
            if corrections.iter().all(|c| *c == rp::Vector::ZERO) {
                break;
            }
            for (plan, delta) in plans.iter_mut().zip(&corrections) {
                if *delta == rp::Vector::ZERO {
                    continue;
                }
                let controller = KinematicCharacterController {
                    autostep: None,
                    snap_to_ground: None,
                    ..plan.controller
                };
                plan.translation += self.kcc_move(plan, controller, *delta, None).translation;
                if self.config.space == Space::PlanarXy {
                    plan.translation.z = 0.;
                }
            }
        }
    }
}

fn crowd_group(parents: &mut [usize], mut index: usize) -> usize {
    while index != parents[index] {
        parents[index] = parents[parents[index]];
        index = parents[index];
    }
    index
}

#[cfg(test)]
#[test]
fn p1b_kcc_chooses_the_nearest_walkable_part_of_a_compound() {
    use crate::physics3d::{BodyDesc, BodyKind, ShapePart, WorldConfig};

    let mut world = PhysicsWorld3d::new(WorldConfig::default()).unwrap();
    let part = |position, half_extents| ShapePart {
        pose: Pose {
            position,
            ..Pose::default()
        },
        shape: Shape::Box { half_extents },
    };
    let support = world
        .create_body(
            BodyDesc {
                kind: BodyKind::Fixed,
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Compound {
                parts: vec![
                    part([0.49, 1., 0.], [0.25, 2., 2.]),
                    part([0., -0.1, 0.], [4., 0.1, 4.]),
                ],
            }),
        )
        .unwrap();
    world
        .create_body(
            BodyDesc {
                kind: BodyKind::Fixed,
                pose: Pose {
                    position: [0., -0.105, 0.],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Box {
                half_extents: [4., 0.1, 4.],
            }),
        )
        .unwrap();
    let id = world
        .create_body(
            BodyDesc {
                kind: BodyKind::KinematicPosition,
                pose: Pose {
                    position: [0., 0.759, 0.],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Capsule {
                half_height: 0.5,
                radius: 0.25,
            }),
        )
        .unwrap();
    world
        .enable_character(id, CharacterConfig::default())
        .unwrap();
    world.refresh_queries();
    let runtime = &world.characters[&id];
    let collider = &world.backend.colliders[native_collider(runtime.collider)];
    let plan = MovePlan {
        id,
        body_pose: *world.backend.bodies[native_id(id)].position(),
        shape_pose: *collider.position(),
        shape: collider.shared_shape().clone(),
        groups: collider.collision_groups(),
        controller: runtime.config.controller(),
        translation: rp::Vector::ZERO,
        drive_velocity: rp::Vector::ZERO,
    };
    assert_eq!(world.kcc_ground(&plan, 0.02).unwrap().body, support);
}
