//! A sleep requested before a body's contacts are known holds through the step that finds them.
use super::*;

/// A pixel-scale planar yard: a fixed floor (top at y 320), a column of three crates on it, and a lone crate.
fn yard() -> (PhysicsWorld3d, Vec<BodyId>) {
    let mut world = PhysicsWorld3d::new(WorldConfig {
        space: Space::PlanarXy,
        gravity: [0.0, 800.0, 0.0],
        length_unit: 16.0,
        ..WorldConfig::default()
    })
    .unwrap();
    let mut floor = ColliderDesc::new(Shape::Box {
        half_extents: [300.0, 6.0, 8.0],
    });
    floor.friction = 0.8;
    world
        .create_body(
            BodyDesc {
                kind: BodyKind::Fixed,
                pose: Pose {
                    position: [232.0, 326.0, 0.0],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            floor,
        )
        .unwrap();
    let crates = [
        [232.0, 304.0],
        [232.0, 272.0],
        [232.0, 240.0],
        [400.0, 304.0],
    ]
    .into_iter()
    .map(|[x, y]| crate_at(&mut world, x, y))
    .collect();
    (world, crates)
}

fn crate_at(world: &mut PhysicsWorld3d, x: f32, y: f32) -> BodyId {
    let mut collider = ColliderDesc::new(Shape::Box {
        half_extents: [16.0, 16.0, 8.0],
    });
    collider.friction = 0.7;
    collider.density = 5.0 / 16384.0;
    world
        .create_body(
            BodyDesc {
                pose: Pose {
                    position: [x, y, 0.0],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            collider,
        )
        .unwrap()
}

fn states(world: &PhysicsWorld3d, ids: &[BodyId]) -> Vec<BodyState> {
    ids.iter()
        .map(|id| world.body_state(*id).unwrap())
        .collect()
}

/// The first step finds every resting contact as a new one. A new contact wakes its bodies unless a sleep
/// request holds them and neither side is awake, so crates put to sleep right after creation stay where they are.
#[test]
fn crates_put_to_sleep_before_their_first_step_stay_asleep_and_still() {
    let (mut world, crates) = yard();
    for id in &crates {
        world.set_sleeping(*id, true).unwrap();
    }
    let before = states(&world, &crates);
    for _ in 0..30 {
        world.step();
    }
    let after = states(&world, &crates);
    for (a, b) in before.iter().zip(&after) {
        assert!(b.sleeping, "{b:?}");
        assert_eq!(a.pose, b.pose);
        assert_eq!(b.linear_velocity, [0.0; 3]);
    }
    // The held contacts are real: the first crate that is woken wakes the column it touches, not the lone crate.
    world.set_sleeping(crates[0], false).unwrap();
    world.step();
    let woken = states(&world, &crates);
    assert!(woken[..3].iter().all(|s| !s.sleeping), "{woken:?}");
    assert!(woken[3].sleeping);
}

/// A world with joints runs each step as several backend passes; the hold lasts through all of them.
#[test]
fn the_hold_lasts_through_every_joint_pass() {
    let (mut world, crates) = yard();
    // A lamp hung from a fixed hook far from the crates: any joint splits the step into passes.
    let hook = world
        .create_body(
            BodyDesc {
                kind: BodyKind::Fixed,
                pose: Pose {
                    position: [40.0, 40.0, 0.0],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Box {
                half_extents: [4.0, 4.0, 8.0],
            }),
        )
        .unwrap();
    let lamp = crate_at(&mut world, 40.0, 80.0);
    let mut joint = JointDesc::new(hook, lamp, JointKind::Fixed);
    joint.local_frame_b.position = [0.0, -40.0, 0.0];
    world.create_joint(joint).unwrap();
    assert!(world.backend_pass_schedule().1 > 1);
    for id in &crates {
        world.set_sleeping(*id, true).unwrap();
    }
    let before = states(&world, &crates);
    let mut solved = Vec::new();
    for _ in 0..30 {
        world.step();
        world.contact_impulses(&mut solved);
        assert!(solved.is_empty(), "{solved:?}");
    }
    assert_eq!(before, states(&world, &crates));
}

/// A lamp welded beside the lone crate, clear of it. Creating the joint queues a wake of both bodies for the next step.
fn weld_lamp(world: &mut PhysicsWorld3d, crate_id: BodyId) -> BodyId {
    let lamp = crate_at(world, 450.0, 304.0);
    let mut joint = JointDesc::new(crate_id, lamp, JointKind::Fixed);
    joint.local_frame_b.position = [-50.0, 0.0, 0.0];
    world.create_joint(joint).unwrap();
    lamp
}

/// A sleep requested after a joint was made overrides the wake the joint queued, like the lanterns hung in a scene
/// file and put to sleep with their tower.
#[test]
fn a_sleep_after_a_new_joint_holds() {
    let (mut world, crates) = yard();
    let lamp = weld_lamp(&mut world, crates[3]);
    for id in crates.iter().chain([&lamp]) {
        world.set_sleeping(*id, true).unwrap();
    }
    let mut solved = Vec::new();
    for _ in 0..30 {
        world.step();
        world.contact_impulses(&mut solved);
        assert!(solved.is_empty(), "{solved:?}");
    }
    assert!(states(&world, &crates).iter().all(|s| s.sleeping));
    assert!(world.body_state(lamp).unwrap().sleeping);
    // A joint made after the request still wakes what it joins.
    let (mut world, crates) = yard();
    world.set_sleeping(crates[3], true).unwrap();
    weld_lamp(&mut world, crates[3]);
    world.step();
    assert!(!world.body_state(crates[3]).unwrap().sleeping);
}

/// An awake body touching a held one at the first step still wakes it, and its whole pile.
#[test]
fn an_awake_body_on_a_held_pile_wakes_it() {
    let (mut world, crates) = yard();
    for id in &crates {
        world.set_sleeping(*id, true).unwrap();
    }
    let top = crate_at(&mut world, 232.0, 208.0);
    world.step();
    let after = states(&world, &crates);
    assert!(after[..3].iter().all(|s| !s.sleeping), "{after:?}");
    assert!(after[3].sleeping);
    assert!(!world.body_state(top).unwrap().sleeping);
}

/// The hold lasts one step: a fixed wall added later into a sleeping crate wakes it as before.
#[test]
fn the_sleep_hold_ends_after_one_step() {
    let (mut world, crates) = yard();
    world.set_sleeping(crates[3], true).unwrap();
    world.step();
    assert!(world.body_state(crates[3]).unwrap().sleeping);
    world
        .create_body(
            BodyDesc {
                kind: BodyKind::Fixed,
                pose: Pose {
                    position: [420.0, 304.0, 0.0],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Box {
                half_extents: [8.0, 16.0, 8.0],
            }),
        )
        .unwrap();
    world.step();
    assert!(!world.body_state(crates[3]).unwrap().sleeping);
}

/// A checkpoint taken between the request and the step keeps the hold, so the restored world steps the same.
#[test]
fn a_checkpoint_keeps_a_pending_sleep_hold() {
    let (mut world, crates) = yard();
    for id in &crates {
        world.set_sleeping(*id, true).unwrap();
    }
    let snapshot = world.capture_snapshot().unwrap();
    let mut restored = PhysicsWorld3d::from_snapshot(&snapshot).unwrap();
    for _ in 0..10 {
        world.step();
        restored.step();
    }
    assert_eq!(states(&world, &crates), states(&restored, &crates));
    assert!(states(&restored, &crates).iter().all(|s| s.sleeping));
    // The world after the held step captures and restores too: the merged sleeping islands are valid.
    let later = PhysicsWorld3d::from_snapshot(&world.capture_snapshot().unwrap()).unwrap();
    assert_eq!(states(&world, &crates), states(&later, &crates));
}

/// A body that changes kind after the request stays capturable, and a removed one leaves no hold behind.
#[test]
fn a_held_body_may_change_kind_or_go_before_the_step() {
    let (mut world, crates) = yard();
    for id in &crates {
        world.set_sleeping(*id, true).unwrap();
    }
    let mut options = BodyOptions::from(&BodyDesc::default());
    options.kind = BodyKind::Fixed;
    world.set_body_options(crates[3], &options).unwrap();
    world.remove_body(crates[2]).unwrap();
    let restored = PhysicsWorld3d::from_snapshot(&world.capture_snapshot().unwrap()).unwrap();
    assert_eq!(
        restored.contact_policies.held_sleep,
        [crates[0], crates[1], crates[3]].into_iter().collect()
    );
    world.step();
    assert!(world.contact_policies.held_sleep.is_empty());
    assert!(states(&world, &crates[..2]).iter().all(|s| s.sleeping));
}
