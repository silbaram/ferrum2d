//! Character crowd separation: a shared stop for each group of touching
//! moves, then end-pose overlap correction.
//!
//! Only pairs with intersecting bounds can interact. A sort-and-sweep finds
//! them, and they run in the same (i, j) order as a full pair loop, so stops
//! and accumulated corrections are bit-identical to checking every pair.
use super::*;
use rapier3d::parry::bounding_volume::Aabb;
use std::cmp::Ordering;

/// Buffers reused by every slice's crowd separation; empty between ticks
/// in meaning, never stored in a checkpoint.
#[derive(Default)]
pub(in crate::physics3d) struct CrowdScratch {
    cut: Vec<f32>,
    groups: Vec<usize>,
    bounds: Vec<Aabb>,
    sweep: Sweep,
    pairs: Vec<(usize, usize)>,
    corrections: Vec<rp::Vector>,
    poses: Vec<rp::Pose>,
}

#[derive(Default)]
struct Sweep {
    order: Vec<usize>,
    active: Vec<usize>,
}

impl Sweep {
    /// Every pair (i, j), i < j, whose bounds intersect, sorted as a full
    /// pair loop would visit them.
    fn intersecting_pairs(&mut self, bounds: &[Aabb], pairs: &mut Vec<(usize, usize)>) {
        pairs.clear();
        let axis = spread_axis(bounds);
        self.order.clear();
        self.order.extend(0..bounds.len());
        self.order.sort_unstable_by(|&a, &b| {
            bounds[a].mins[axis]
                .total_cmp(&bounds[b].mins[axis])
                .then(a.cmp(&b))
        });
        self.active.clear();
        for &index in &self.order {
            let current = &bounds[index];
            // Starts are sorted, so a box ending before this start ends before
            // every later one. NaN bounds stay and fail the full test.
            self.active.retain(|&other| {
                bounds[other].maxs[axis].partial_cmp(&current.mins[axis]) != Some(Ordering::Less)
            });
            for &other in &self.active {
                if bounds[other].intersects(current) {
                    pairs.push((other.min(index), other.max(index)));
                }
            }
            self.active.push(index);
        }
        pairs.sort_unstable();
    }
}

/// The axis along which the box centers spread most.
fn spread_axis(bounds: &[Aabb]) -> usize {
    let mut low = [f32::INFINITY; 3];
    let mut high = [f32::NEG_INFINITY; 3];
    for aabb in bounds {
        let center = aabb.center();
        for axis in 0..3 {
            low[axis] = low[axis].min(center[axis]);
            high[axis] = high[axis].max(center[axis]);
        }
    }
    (0..3)
        .max_by(|&a, &b| {
            (high[a] - low[a])
                .total_cmp(&(high[b] - low[b]))
                .then(b.cmp(&a))
        })
        .unwrap_or(0)
}

impl PhysicsWorld3d {
    /// Stops crowd groups at their earliest character contact, then pushes
    /// apart overlapping end poses (at most four passes).
    pub(super) fn separate_kcc_crowd(
        &self,
        plans: &mut [MovePlan],
        characters: &mut BTreeMap<BodyId, CharacterRuntime>,
        scratch: &mut CrowdScratch,
    ) {
        if plans.len() < 2 {
            return;
        }
        let CrowdScratch {
            cut,
            groups,
            bounds,
            sweep,
            pairs,
            corrections,
            poses,
        } = scratch;
        cut.clear();
        cut.resize(plans.len(), 1.);
        groups.clear();
        groups.extend(0..plans.len());
        bounds.clear();
        bounds.extend(plans.iter().map(|plan| {
            let initial = plan.shape.compute_aabb(&plan.shape_pose);
            initial.merged(&initial.translated(plan.translation))
        }));
        sweep.intersecting_pairs(bounds, pairs);
        let options = ShapeCastOptions {
            max_time_of_impact: 1.,
            stop_at_penetration: false,
            ..ShapeCastOptions::default()
        };
        for &(i, j) in pairs.iter() {
            let (a, b) = (&plans[i], &plans[j]);
            {
                if !a.groups.test(b.groups)
                    || !self
                        .contact_policies
                        .pair_allows(Some(native_id(a.id)), Some(native_id(b.id)))
                {
                    continue;
                }
                // One common fraction prevents an earlier stop from allowing a
                // following rider to finish a different part of the same motion.
                let left = crowd_group(groups, i);
                let right = crowd_group(groups, j);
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
            let fraction = cut[crowd_group(groups, index)];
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
        corrections.clear();
        corrections.resize(plans.len(), rp::Vector::ZERO);
        // Resolve endpoint capsule overlaps in stable body order and clip corrections against scenery.
        for _ in 0..4 {
            corrections.fill(rp::Vector::ZERO);
            poses.clear();
            poses.extend(
                plans
                    .iter()
                    .map(|p| rp::Pose::from_translation(p.translation) * p.shape_pose),
            );
            bounds.clear();
            bounds.extend(
                plans
                    .iter()
                    .zip(poses.iter())
                    .map(|(p, pose)| p.shape.compute_aabb(pose)),
            );
            sweep.intersecting_pairs(bounds, pairs);
            for &(i, j) in pairs.iter() {
                let (a, b) = (&plans[i], &plans[j]);
                {
                    if !a.groups.test(b.groups)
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
                    let Some(hit) =
                        contact(&poses[i], a.shape.as_ref(), &poses[j], b.shape.as_ref(), 0.)
                            .expect("character capsules support contact queries")
                            .filter(|hit| hit.dist < 0.)
                    else {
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
            for (plan, delta) in plans.iter_mut().zip(corrections.iter()) {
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
mod tests {
    use super::*;

    fn aabb(min: [f32; 3], max: [f32; 3]) -> Aabb {
        Aabb::new(rp::Vector::from(min), rp::Vector::from(max))
    }

    fn every_pair(bounds: &[Aabb]) -> Vec<(usize, usize)> {
        let mut pairs = Vec::new();
        for i in 0..bounds.len() {
            for j in i + 1..bounds.len() {
                if bounds[i].intersects(&bounds[j]) {
                    pairs.push((i, j));
                }
            }
        }
        pairs
    }

    fn sweep(bounds: &[Aabb]) -> Vec<(usize, usize)> {
        let mut pairs = Vec::new();
        Sweep::default().intersecting_pairs(bounds, &mut pairs);
        pairs
    }

    #[test]
    fn sweep_finds_exactly_the_intersecting_pairs_in_pair_loop_order() {
        // Deterministic scatter with many overlaps, plus exact edge contact,
        // shared starts, zero-size boxes and a column along one axis.
        let mut seed = 0x2545_f491_u32;
        let mut next = || {
            seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            (seed >> 8) as f32 / (1 << 24) as f32
        };
        let mut bounds: Vec<_> = (0..300)
            .map(|_| {
                let min = [next() * 10., next() * 2., next() * 10.];
                let size = [next(), next(), next()];
                aabb(min, std::array::from_fn(|i| min[i] + size[i]))
            })
            .collect();
        bounds.push(aabb([1., 0., 0.], [2., 1., 1.]));
        bounds.push(aabb([2., 0., 0.], [3., 1., 1.]));
        bounds.push(aabb([1., 0., 0.], [1., 1., 1.]));
        bounds.push(aabb([1., 0., 0.], [1., 1., 1.]));
        for z in 0..20 {
            bounds.push(aabb(
                [5., 0., z as f32 * 0.4],
                [5.5, 1., z as f32 * 0.4 + 0.5],
            ));
        }
        let expected = every_pair(&bounds);
        assert!(expected.len() > 100, "{}", expected.len());
        assert_eq!(sweep(&bounds), expected);
        // The same boxes in a line along each axis pick that axis.
        for axis in 0..3 {
            let line: Vec<_> = (0..50)
                .map(|i| {
                    let mut min = [0.; 3];
                    min[axis] = i as f32 * 0.3;
                    aabb(min, min.map(|v| v + 0.5))
                })
                .collect();
            assert_eq!(spread_axis(&line), axis);
            assert_eq!(sweep(&line), every_pair(&line));
        }
    }

    #[test]
    fn sweep_drops_non_finite_boxes_like_the_full_test() {
        let bounds = [
            aabb([0.; 3], [1.; 3]),
            aabb([f32::NAN, 0., 0.], [1., 1., 1.]),
            aabb([0.5; 3], [1.5; 3]),
            aabb([0., 0., 0.], [f32::NAN, 1., 1.]),
        ];
        assert_eq!(sweep(&bounds), every_pair(&bounds));
        assert_eq!(sweep(&[]), []);
        assert_eq!(sweep(&bounds[..1]), []);
    }
}
