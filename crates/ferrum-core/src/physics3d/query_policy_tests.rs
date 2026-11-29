//! Result table for the shared contact query rules.
use super::colliders::native_collider;
use super::query_policy::{body_enabled, solid_target, ContactSource};
use super::world::native_id;
use super::*;
use rapier3d::parry::bounding_volume::BoundingVolume;
use rapier3d::prelude as rp;

fn world(space: Space) -> PhysicsWorld3d {
    PhysicsWorld3d::new(WorldConfig {
        space,
        gravity: [0.; 3],
        ..WorldConfig::default()
    })
    .unwrap()
}

fn body(w: &mut PhysicsWorld3d, kind: BodyKind, x: f32, category: u32, mask: u32) -> BodyId {
    let mut collider = ColliderDesc::new(Shape::Box {
        half_extents: [0.25; 3],
    });
    collider.category = category;
    collider.mask = mask;
    w.create_body(
        BodyDesc {
            kind,
            pose: Pose {
                position: [x, 0., 0.],
                ..Pose::default()
            },
            ..BodyDesc::default()
        },
        collider,
    )
    .unwrap()
}

fn handle(w: &PhysicsWorld3d, id: BodyId) -> rp::ColliderHandle {
    native_collider(w.collider_ids(id).unwrap().next().unwrap())
}

#[test]
fn solid_target_and_body_rules_match_the_table() {
    let mut w = world(Space::Spatial);
    let source = body(&mut w, BodyKind::KinematicPosition, 0., 1, 1 | 2);
    let groups = w.backend.colliders[handle(&w, source)].collision_groups();
    let fixed = body(&mut w, BodyKind::Fixed, 1., 2, 1);
    let dynamic = body(&mut w, BodyKind::Dynamic, 2., 2, 1);
    let disabled_collider = body(&mut w, BodyKind::Fixed, 3., 2, 1);
    let sensor = body(&mut w, BodyKind::Fixed, 4., 2, 1);
    let outside_source_mask = body(&mut w, BodyKind::Fixed, 5., 4, 1);
    let source_outside_target_mask = body(&mut w, BodyKind::Fixed, 6., 2, 4);
    let disabled_body = body(&mut w, BodyKind::Fixed, 7., 2, 1);
    let h = handle(&w, disabled_collider);
    w.backend.colliders[h].set_enabled(false);
    let h = handle(&w, sensor);
    w.backend.colliders[h].set_sensor(true);
    let mut options = BodyOptions::from(&BodyDesc {
        kind: BodyKind::Fixed,
        ..BodyDesc::default()
    });
    options.enabled = false;
    w.set_body_options(disabled_body, &options).unwrap();

    // (target, solid_target, body_enabled, body_enabled with fixed_only)
    let table = [
        (fixed, true, true, true),
        (dynamic, true, true, false),
        (disabled_collider, false, true, true),
        (sensor, false, true, true),
        (outside_source_mask, false, true, true),
        (source_outside_target_mask, false, true, true),
        // Disabling a body through set_body_options also disables its
        // colliders at once, so both rules reject it.
        (disabled_body, false, false, false),
    ];
    for (target, solid, enabled, fixed_enabled) in table {
        let collider = &w.backend.colliders[handle(&w, target)];
        assert_eq!(solid_target(groups, collider), solid, "{target:?}");
        assert_eq!(
            body_enabled(&w.backend.bodies, collider, false),
            enabled,
            "{target:?}"
        );
        assert_eq!(
            body_enabled(&w.backend.bodies, collider, true),
            fixed_enabled,
            "{target:?}"
        );
    }
}

#[test]
fn one_way_and_pair_policy_rules_match_the_table() {
    let mut w = world(Space::PlanarXy);
    let source = body(&mut w, BodyKind::KinematicPosition, 0., 1, 1);
    let one_way = body(&mut w, BodyKind::Fixed, 1., 1, 1);
    let other_floor = body(&mut w, BodyKind::Fixed, 2., 1, 1);
    let same_floor = body(&mut w, BodyKind::Fixed, 3., 1, 1);
    let plain = body(&mut w, BodyKind::Fixed, 4., 1, 1);
    let one_way_id = w.collider_ids(one_way).unwrap().next().unwrap();
    w.set_terrain_one_way(
        one_way_id,
        Some(TerrainOneWay {
            point: [1., 0.25, 0.],
            normal: [0., 1., 0.],
        }),
    )
    .unwrap();
    let span = |floor| {
        Some(PlanarCollisionSpan {
            floor,
            elevation: 0.,
            height: 1.,
        })
    };
    w.set_planar_collision_span(source, span(0)).unwrap();
    w.set_planar_collision_span(other_floor, span(1)).unwrap();
    w.set_planar_collision_span(same_floor, span(0)).unwrap();

    let shape = rp::SharedShape::cuboid(0.25, 0.25, 0.25);
    let above = rp::Pose::from_translation(rp::Vector::new(1., 1., 0.));
    let below = rp::Pose::from_translation(rp::Vector::new(1., -1., 0.));
    // (target, source pose, allowed)
    let table = [
        (plain, above, true),
        (one_way, above, true),
        (one_way, below, false),
        (other_floor, above, false),
        (same_floor, above, true),
    ];
    for (target, pose, allowed) in table {
        let source = ContactSource {
            body: Some(native_id(source)),
            groups: rp::InteractionGroups::all(),
            shape: shape.as_ref(),
            pose: &pose,
        };
        let h = handle(&w, target);
        assert_eq!(
            w.contact_policies
                .allows(&source, h, &w.backend.colliders[h]),
            allowed,
            "{target:?}"
        );
    }
}

#[test]
fn source_query_filter_excludes_own_body_sensors_groups_and_rejected_targets() {
    let mut w = world(Space::Spatial);
    let source = body(&mut w, BodyKind::KinematicPosition, 0., 1, 1);
    let solid = body(&mut w, BodyKind::Fixed, 0.3, 1, 1);
    let sensor = body(&mut w, BodyKind::Fixed, 0.3, 1, 1);
    // Overlaps the source but shares no collision group with it.
    let _other_group = body(&mut w, BodyKind::Fixed, 0.3, 2, 2);
    let rejected = body(&mut w, BodyKind::Fixed, 0.3, 1, 1);
    let h = handle(&w, sensor);
    w.backend.colliders[h].set_sensor(true);
    w.refresh_queries();
    let rejected = handle(&w, rejected);
    let collider = &w.backend.colliders[handle(&w, source)];
    let source = ContactSource::of_collider(collider);
    let allows = |h: rp::ColliderHandle, _: &rp::Collider| h != rejected;
    let queries = w
        .backend
        .query_pipeline_with_filter(source.query_filter(rp::QueryFilterFlags::empty(), &allows));
    let found: Vec<_> = queries
        .intersect_aabb_conservative(collider.compute_aabb().loosened(1.))
        .map(|(h, _)| h)
        .collect();
    assert_eq!(found, [handle(&w, solid)]);
}
