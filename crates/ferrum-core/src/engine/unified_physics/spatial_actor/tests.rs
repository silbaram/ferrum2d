use crate::engine::Engine;
use crate::entity::Entity;
use crate::input::InputState;
use crate::physics3d::{
    BodyDesc, BodyKind, CharacterConfig, CharacterInput, ColliderDesc, Pose, Shape, WorldConfig,
};

fn tick(e: &mut Engine, count: usize) {
    for _ in 0..count {
        e.update(f64::from(e.fixed_timestep.config().step_seconds));
        assert_eq!(e.unified_physics_error(), None);
    }
}
fn capsule(e: &mut Engine, x: f32) -> Entity {
    let actor = e
        .create_unified_body(
            BodyDesc {
                kind: BodyKind::KinematicPosition,
                pose: Pose {
                    position: [x, 2., 0.],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Capsule {
                half_height: 0.5,
                radius: 0.25,
            }),
            [0., -0.75, 0.],
        )
        .unwrap();
    e.enable_unified_character(actor, CharacterConfig::default())
        .unwrap();
    actor
}
fn spatial_engine(config: WorldConfig) -> Engine {
    let mut e = Engine::new();
    e.activate_data_scene();
    e.spatial_scene.camera = crate::spatial_scene::SpatialCamera::new(&[
        0., 0., 8., 10., 0., 0., 0., 20., 0.1, 100., 100., 100.,
    ]);
    e.configure_unified_physics(config).unwrap();
    e
}

fn setup() -> (Engine, Entity) {
    let mut e = spatial_engine(WorldConfig::default());
    assert!(e.spatial_scene.configure_surfaces(
        &[-10., -10., 20., 20., -1., 0., 0., 1., 1., 1., 1.],
        &[7, 0, 0, 1]
    ));
    let actor = capsule(&mut e, 0.);
    assert!(e.configure_spatial_actor(actor.id, actor.generation, 2., 0.3, 0.2));
    tick(&mut e, 120);
    assert!(e.unified_character_state(actor).unwrap().grounded);
    (e, actor)
}
fn at(e: &Engine, actor: Entity) -> [f32; 3] {
    e.unified_body_state(actor).unwrap().pose.position
}
fn navigate(e: &mut Engine, x: f32, y: f32) -> bool {
    e.move_data_scene_spatial_actor_to(x, y, 0, 2., 0.5, 0.02, true)
}

#[test]
fn native_actor_uses_fixed_ticks_normalizes_input_and_preserves_jump() {
    let (mut e, actor) = setup();
    assert!(e.world.rigid_body(actor).is_none());
    e.input = InputState {
        d: 1,
        w: 1,
        ..InputState::default()
    };
    tick(&mut e, 60);
    let p = at(&e, actor);
    assert!(
        (p[0] - 2_f32.sqrt()).abs() < 0.02 && (p[2] - p[0]).abs() < 0.001,
        "{p:?}"
    );
    let visual = e.world.transform(actor).unwrap();
    assert_eq!(visual.x, p[0]);
    assert_eq!(visual.y, -p[2]);
    e.set_unified_character_input(
        actor,
        CharacterInput {
            velocity: [9., 0., 9.],
            jump_speed: 4.,
        },
    )
    .unwrap();
    e.fixed_timestep.pause();
    tick(&mut e, 10);
    assert_eq!(at(&e, actor), p);
    e.fixed_timestep.resume();
    e.input = InputState::default();
    tick(&mut e, 1);
    assert!(at(&e, actor)[1] > p[1]);
    assert!(e.unified_character_state(actor).unwrap().vertical_speed > 3.);
    tick(&mut e, 120);
    assert!(e.unified_character_state(actor).unwrap().grounded);
    assert!((at(&e, actor)[0] - p[0]).abs() < 0.001);
}

#[test]
fn native_actor_route_reaches_destination_and_rejection_preserves_route() {
    let (mut e, actor) = setup();
    let before = at(&e, actor);
    assert!(
        navigate(&mut e, 3., 2.),
        "{:?}",
        e.data_scene_spatial_move_diagnostics()
    );
    assert_eq!(at(&e, actor), before);
    let counters = e.data_scene_spatial_move_stats();
    assert!(!navigate(&mut e, f32::NAN, 2.));
    assert_eq!(e.data_scene_spatial_move_stats(), counters);
    assert_eq!(e.data_scene_spatial_move_diagnostics()[1], 2);
    assert_eq!(e.data_scene_spatial_move_status(), 1);
    tick(&mut e, 180);
    let p = at(&e, actor);
    assert_eq!(e.data_scene_spatial_move_status(), 2, "{p:?}");
    assert!((p[0] - 3.).hypot(p[2] + 2.) < 0.03, "{p:?}");
}

#[test]
fn replacing_or_clearing_native_actor_releases_previous_movement() {
    let (mut e, first) = setup();
    let second = capsule(&mut e, -4.);
    e.input = InputState {
        d: 1,
        ..InputState::default()
    };
    tick(&mut e, 10);
    assert!(e.configure_spatial_actor(second.id, second.generation, 2., 0.3, 0.2));
    let stopped = at(&e, first);
    tick(&mut e, 10);
    assert!((at(&e, first)[0] - stopped[0]).abs() < 0.001);
    e.clear_spatial_scene();
    let stopped = at(&e, second);
    tick(&mut e, 10);
    assert!((at(&e, second)[0] - stopped[0]).abs() < 0.001);
}

#[test]
fn native_navigation_detours_around_actual_3d_obstacle() {
    let (mut e, actor) = setup();
    e.create_unified_body(
        BodyDesc {
            kind: BodyKind::Fixed,
            pose: Pose {
                position: [1.5, 1., 0.],
                ..Pose::default()
            },
            ..BodyDesc::default()
        },
        ColliderDesc::new(Shape::Box {
            half_extents: [0.3, 1., 0.6],
        }),
        [0.; 3],
    )
    .unwrap();
    assert!(
        navigate(&mut e, 3., 0.),
        "{:?}",
        e.data_scene_spatial_move_diagnostics()
    );
    let mut detour: f32 = 0.;
    for _ in 0..240 {
        tick(&mut e, 1);
        let p = at(&e, actor);
        detour = detour.max(p[2].abs());
        assert!(p[0] < 0.95 || p[0] > 2.05 || p[2].abs() > 0.85, "{p:?}");
    }
    assert!(detour > 0.85);
    assert_eq!(e.data_scene_spatial_move_status(), 2, "{:?}", at(&e, actor));
    assert!((at(&e, actor)[0] - 3.).hypot(at(&e, actor)[2]) < 0.03);
}

#[test]
fn native_navigation_reaches_raised_floor_through_ramp() {
    let (mut e, actor) = setup();
    assert!(e.spatial_scene.configure_surfaces(
        &[
            -10., -10., 11., 20., -1., 0., 0., 1., 1., 1., 1., 1., -10., 2., 20., -1., 0., 1., 1.,
            1., 1., 1., 3., -10., 7., 20., -1., 1., 1., 1., 1., 1., 1.,
        ],
        &[7, 0, 0, 1, 8, 1, 0, 5 | 32, 9, 2, 0, 1]
    ));
    tick(&mut e, 30);
    assert!(
        e.move_data_scene_spatial_actor_to(4., 0., 2, 2., 0.5, 0.02, true),
        "{:?}",
        e.data_scene_spatial_move_diagnostics()
    );
    // KCC projects horizontal input onto the incline. Check that traversal
    // keeps progressing and reaching the intended floor at the new speed.
    let mut arrived = None;
    let mut previous = at(&e, actor);
    let mut incline = (0, 0.0, 0.0);
    let mut flat = (0, 0.0);
    for frame in 1..=300 {
        tick(&mut e, 1);
        let p = at(&e, actor);
        let horizontal = (p[0] - previous[0]).hypot(p[2] - previous[2]);
        if (0.9..3.1).contains(&previous[0]) {
            assert!(horizontal > 0.001, "ramp stalled at tick {frame}: {p:?}");
            assert!(p[1] - previous[1] >= -0.005, "ramp jitter at {frame}");
        }
        if (1.25..2.75).contains(&previous[0]) {
            incline.0 += 1;
            incline.1 += horizontal;
            incline.2 += p[1] - previous[1];
        } else if (0.2..0.8).contains(&previous[0]) {
            flat.0 += 1;
            flat.1 += horizontal;
        }
        previous = p;
        if e.data_scene_spatial_move_status() == 2 {
            arrived = Some(frame);
            break;
        }
    }
    println!("arrived={arrived:?}, incline={incline:?}, flat={flat:?}");
    let p = at(&e, actor);
    assert_eq!(e.data_scene_spatial_move_status(), 2, "{p:?}");
    assert!(
        (p[0] - 4.).abs() < 0.03 && (p[1] - 1.76).abs() < 0.02,
        "{p:?}"
    );
    assert_eq!(e.world.height_span(actor).unwrap().floor.0, 2);
}

pub(super) fn ramp_course(gravity: f32) -> (Engine, Entity) {
    ramp_course_with(gravity, 2., 2., 0.1, [44., 44.], 144.)
}

fn ramp_course_with(
    gravity: f32,
    step_min_width: f32,
    snap_distance: f32,
    skin_width: f32,
    [crest, upper]: [f32; 2],
    width: f32,
) -> (Engine, Entity) {
    let mut e = spatial_engine(WorldConfig {
        gravity: [0., gravity, 0.],
        length_unit: 100.,
        ..WorldConfig::default()
    });
    let surface = |y, base, start, end| {
        [
            -width * 0.5,
            y,
            width,
            64.,
            base,
            start,
            end,
            1.,
            1.,
            1.,
            1.,
        ]
    };
    assert!(e.spatial_scene.configure_surfaces(
        &[
            surface(-96., -12., 0., 0.),
            surface(-32., -12., 0., crest),
            surface(32., crest - 16., upper, upper)
        ]
        .concat(),
        &[1, 0, 0, 1, 2, 0, 0, 5, 3, 1, 0, 9]
    ));
    let actor = e
        .create_unified_body(
            BodyDesc {
                kind: BodyKind::KinematicPosition,
                pose: Pose {
                    position: [0., 12., 64.],
                    ..Pose::default()
                },
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Capsule {
                half_height: 8.,
                radius: 4.,
            }),
            [0., -12., 0.],
        )
        .unwrap();
    e.enable_unified_character(
        actor,
        CharacterConfig {
            skin_width,
            snap_distance,
            step_height: 10.,
            step_min_width,
            max_vertical_speed: 800.,
            ..CharacterConfig::default()
        },
    )
    .unwrap();
    assert!(e.configure_spatial_actor(actor.id, actor.generation, 80., 10., 48.));
    tick(&mut e, 10);
    (e, actor)
}

#[test]
fn native_navigation_returns_to_lower_floor_after_manual_ramp_climb() {
    let (mut e, actor) = ramp_course(-980.);
    let route = |e: &mut Engine, y, floor| {
        e.move_data_scene_spatial_actor_to(0., y, floor, 80., 1., 0., true)
    };
    let arrived = crate::spatial_scene::SpatialMoveStatus::Arrived as u32;
    assert!(route(&mut e, 68., 1));
    tick(&mut e, 220);
    assert_eq!(e.data_scene_spatial_move_status(), arrived);
    assert_eq!(e.world.height_span(actor).unwrap().floor.0, 1);
    assert!(route(&mut e, -64., 0));
    tick(&mut e, 240);
    assert_eq!(e.data_scene_spatial_move_status(), arrived);
    assert_eq!(e.world.height_span(actor).unwrap().floor.0, 0);
    assert!((at(&e, actor)[2] - 64.).abs() < 0.01);

    // Retrace the example's short sideways walk before climbing. This approach
    // leaves the grounded capsule slightly higher on the same upper surface.
    e.input.a = 1;
    tick(&mut e, 12);
    e.input.a = 0;
    e.input.d = 1;
    tick(&mut e, 12);
    e.input.d = 0;
    e.input.s = 1;
    tick(&mut e, 110);
    e.input.s = 0;
    tick(&mut e, 30);
    let support = e
        .query_unified_physics_character_support(&[actor.id, actor.generation])
        .unwrap();
    assert!((-at(&e, actor)[2] - 52.77).abs() < 0.1);
    assert_eq!(&support[1..], &[2., 1., 44.]);
    assert!(route(&mut e, -64., 0));
    tick(&mut e, 240);
    assert_eq!(e.data_scene_spatial_move_status(), arrived);
    let support = e
        .query_unified_physics_character_support(&[actor.id, actor.generation])
        .unwrap();
    assert_eq!(&support[1..], &[2., 0., 0.]);
    let [x, _, z] = at(&e, actor);
    assert!(x.hypot(z - 64.) < 0.01);
}

#[test]
fn native_navigation_reaches_upper_floor_from_spawn_on_both_grids() {
    for cell in [1., 8.] {
        let (mut e, actor) = ramp_course(-980.);
        let support = e
            .query_unified_physics_character_support(&[actor.id, actor.generation])
            .unwrap();
        assert!(support[0].abs() < 0.01);
        assert_eq!(&support[1..], &[2., 0., 0.]);
        assert!(
            e.move_data_scene_spatial_actor_to(0., 52.77, 1, 80., cell, 0., true),
            "grid {cell}"
        );
        tick(&mut e, 240);
        let [x, _, z] = at(&e, actor);
        assert_eq!(
            e.data_scene_spatial_move_status(),
            2,
            "grid {cell}, pose {:?}",
            at(&e, actor)
        );
        assert_eq!(e.world.height_span(actor).unwrap().floor.0, 1);
        assert!(x.hypot(z + 52.77) < 0.01);
    }
}

fn climb_ramp(e: &mut Engine, actor: Entity, y: f32, floor: u32, cell: f32) -> Vec<u32> {
    let start = at(e, actor);
    assert!(
        e.move_data_scene_spatial_actor_to(0., y, floor, 80., cell, 0., true),
        "Y={y}, grid={cell}, diagnostics={:?}",
        e.data_scene_spatial_move_diagnostics()
    );
    assert_eq!(at(e, actor), start);
    let stats = e.data_scene_spatial_move_stats();
    tick(e, 240);
    assert_eq!(
        e.data_scene_spatial_move_status(),
        crate::spatial_scene::SpatialMoveStatus::Arrived as u32
    );
    assert_eq!(e.world.height_span(actor).unwrap().floor.0, floor);
    let [x, _, z] = at(e, actor);
    assert!(
        x.hypot(z + y) < 0.01,
        "Y={y}, grid={cell}, pose={:?}",
        at(e, actor)
    );
    stats
}

#[test]
fn native_navigation_climbs_the_ramp_crest_on_every_grid() {
    for cell in [8., 4., 2., 1.] {
        let (mut e, actor) = ramp_course(-980.);
        for round in 0..2 {
            if round == 1 {
                climb_ramp(&mut e, actor, -64., 0, 1.);
            }
            let stats = climb_ramp(&mut e, actor, 68., 1, cell);
            if cell == 8. {
                // The direct route takes about 200 probes; allow headroom but catch renewed A* expansion.
                assert!(stats[1] <= 300, "round={round}, stats={stats:?}");
            }
        }
    }
}

#[test]
fn native_navigation_climbs_the_crest_with_wide_steps_and_short_snap() {
    for snap in [2., CharacterConfig::default().snap_distance] {
        let (mut e, actor) = ramp_course_with(-980., 10., snap, 0.1, [44., 44.], 144.);
        climb_ramp(&mut e, actor, 68., 1, 8.);
    }
}

#[test]
fn native_navigation_follows_its_route_with_a_thin_contact_skin() {
    // Settling any uphill probe by its full rise approves routes here that the live
    // controller cannot follow, so these routes must still arrive.
    for (crest, step_min_width, goal) in [(24., 2., 68.), (44., 10., 52.77)] {
        let (mut e, actor) =
            ramp_course_with(-980., step_min_width, 2., 0.01, [crest, crest], 144.);
        climb_ramp(&mut e, actor, goal, 1, 8.);
    }
}

#[test]
fn native_navigation_takes_the_direct_route_over_a_thin_skin_crest() {
    for (crest, skin) in [(44., 0.025), (48., 0.05)] {
        let (mut e, actor) = ramp_course_with(-980., 2., 2., skin, [crest, crest], 144.);
        let stats = climb_ramp(&mut e, actor, 68., 1, 8.);
        assert_eq!(stats[0], 1, "stats={stats:?}");
        assert!(stats[1] <= 300, "stats={stats:?}");
    }
}

#[test]
fn native_navigation_rejects_a_crest_landing_below_the_segment_start() {
    for (start_near_crest, target) in [(false, 68.), (true, 35.5)] {
        let (mut e, actor) = ramp_course_with(-980., 10., 0.2, 0.1, [44., 43.5], 10.);
        if start_near_crest {
            // Isolate the final cast from earlier contact losses on the narrow ramp.
            let y = 30.25;
            let slope = 44_f32 / 64.;
            let mut pose = e.unified_body_state(actor).unwrap().pose;
            pose.position = [0., 8. + 4. * slope.hypot(1.) + (y + 32.) * slope + 0.15, -y];
            e.set_unified_body_pose(actor, pose).unwrap();
            tick(&mut e, 10);
        }
        let start = at(&e, actor);
        // A grid larger than the course isolates the crest edge from alternative approaches.
        assert!(!e.move_data_scene_spatial_actor_to(0., target, 1, 80., 256., 0., true));
        assert_eq!(e.data_scene_spatial_move_diagnostics()[1], 4);
        assert_eq!(at(&e, actor), start);
    }
}

#[test]
fn native_navigation_accepts_low_middle_and_high_grounded_capsules() {
    for height in [0.01, 0.10, 0.19] {
        // Weak gravity keeps the first post-teleport tick inside each requested band.
        let (mut e, actor) = ramp_course(-1.);
        let mut pose = e.unified_body_state(actor).unwrap().pose;
        pose.position = [0., 12. + height, 64.];
        e.set_unified_body_pose(actor, pose).unwrap();
        tick(&mut e, 1);
        let row = e
            .query_unified_physics_character_support(&[actor.id, actor.generation])
            .unwrap();
        assert!((row[0] - height).abs() < 0.003, "{height}: {row:?}");
        assert_eq!(&row[1..], &[2., 0., 0.]);
        assert!(
            e.move_data_scene_spatial_actor_to(0., 52.77, 1, 80., 1., 0., true),
            "height {height}"
        );
        tick(&mut e, 240);
        assert_eq!(e.data_scene_spatial_move_status(), 2, "height {height}");
        assert_eq!(e.world.height_span(actor).unwrap().floor.0, 1);
    }
}

#[test]
fn native_navigation_distinguishes_overlapping_floors_at_the_same_xy() {
    use super::navigation::{ActorNavigation, Point};
    let (mut e, actor) = setup();
    assert!(e.spatial_scene.configure_surfaces(
        &[
            -2., -2., 4., 4., -1., 0., 0., 1., 1., 1., 1., -2., -2., 4., 4., 4., 5., 5., 1., 1.,
            1., 1.
        ],
        &[7, 0, 0, 1, 8, 1, 0, 9]
    ));
    tick(&mut e, 5);
    for x in [0., 1.] {
        assert!(!e.move_data_scene_spatial_actor_to(x, 0., 1, 2., 0.5, 0., true));
        assert_eq!(e.data_scene_spatial_move_diagnostics()[1], 4);
    }
    assert!(navigate(&mut e, 0., 0.));
    tick(&mut e, 1);
    assert_eq!(e.data_scene_spatial_move_status(), 2);

    // Test the follower independently: a stale waypoint may have the right
    // height on the wrong surface, or the right surface at its former height.
    let pose = e.unified_body_state(actor).unwrap().pose;
    for (surface, dy) in [(8, 0.), (7, 5.)] {
        let mut waypoint = Point { pose, surface };
        waypoint.pose.position[1] += dy;
        e.unified_physics.as_mut().unwrap().actor_navigation =
            ActorNavigation::from_route(actor, [waypoint].into(), 2., 0.02, 0.001, pose);
        tick(&mut e, 1);
        assert_eq!(e.data_scene_spatial_move_status(), 3);
    }
}

#[test]
fn cold_native_displacement_sweeps_wall_and_preserves_ground_and_jump() {
    let (mut e, actor) = setup();
    e.create_unified_body(
        BodyDesc {
            kind: BodyKind::Fixed,
            pose: Pose {
                position: [2., 2., 0.],
                ..Pose::default()
            },
            ..BodyDesc::default()
        },
        ColliderDesc::new(Shape::Box {
            half_extents: [0.1, 2., 5.],
        }),
        [0.; 3],
    )
    .unwrap();
    e.set_unified_character_input(
        actor,
        CharacterInput {
            jump_speed: 4.,
            ..CharacterInput::default()
        },
    )
    .unwrap();
    assert!(e.move_spatial_body(actor.id, actor.generation, 10., 0., 0.3, 0.2));
    let p = at(&e, actor);
    assert!(p[0] > 1.5 && p[0] < 1.66, "{p:?}");
    assert_eq!(e.world.transform(actor).unwrap().x, p[0]);
    assert!(e.unified_character_state(actor).unwrap().grounded);
    assert!(!e.move_spatial_body(actor.id, actor.generation, f32::NAN, 0., 0.3, 0.2));
    assert_eq!(at(&e, actor), p);
    assert_eq!(
        e.take_unified_physics_error(),
        Some(crate::engine::UnifiedPhysicsError::Physics(
            crate::physics3d::PhysicsError::InvalidQuery
        ))
    );
    tick(&mut e, 1);
    assert!(e.unified_character_state(actor).unwrap().vertical_speed > 3.);
    assert!(at(&e, actor)[1] > p[1]);
}

#[test]
fn cold_native_displacement_does_not_reground_a_small_rising_jump() {
    let (mut e, actor) = setup();
    let grounded_height = at(&e, actor)[1];
    e.set_unified_character_input(
        actor,
        CharacterInput {
            jump_speed: 0.5,
            ..CharacterInput::default()
        },
    )
    .unwrap();
    tick(&mut e, 1);
    let speed = e.unified_character_state(actor).unwrap().vertical_speed;
    assert!(speed > 0.);
    assert!(!e.unified_character_state(actor).unwrap().grounded);
    assert!(at(&e, actor)[1] - grounded_height < 0.02);
    assert!(e.move_spatial_body(actor.id, actor.generation, 0.1, 0., 0.3, 0.2));
    assert!(!e.unified_character_state(actor).unwrap().grounded);
    assert!(e.unified_character_state(actor).unwrap().ground.is_none());
    assert_eq!(
        e.unified_character_state(actor).unwrap().vertical_speed,
        speed
    );
    let before = at(&e, actor)[1];
    tick(&mut e, 1);
    assert!(at(&e, actor)[1] > before);
}

#[test]
fn native_navigation_cancels_for_input_teleport_and_explicit_stop() {
    let (mut e, actor) = setup();
    assert!(navigate(&mut e, 4., 0.));
    tick(&mut e, 10);
    assert!(e.cancel_data_scene_spatial_move());
    let stopped = at(&e, actor);
    tick(&mut e, 10);
    assert_eq!(e.data_scene_spatial_move_status(), 4);
    assert!((at(&e, actor)[0] - stopped[0]).abs() < 0.001);
    assert!(navigate(&mut e, 4., 0.));
    e.input = InputState {
        a: 1,
        ..InputState::default()
    };
    tick(&mut e, 1);
    assert_eq!(e.data_scene_spatial_move_status(), 4);
    assert!(at(&e, actor)[0] < stopped[0]);
    e.input = InputState::default();
    assert!(navigate(&mut e, 4., 0.));
    let mut pose = e.unified_body_state(actor).unwrap().pose;
    pose.position[0] = -1.;
    e.set_unified_body_pose(actor, pose).unwrap();
    tick(&mut e, 1);
    assert_eq!(e.data_scene_spatial_move_status(), 4);
    assert!((at(&e, actor)[0] + 1.).abs() < 0.001);
}

#[test]
fn native_navigation_stops_at_new_obstacle_and_keeps_very_slow_progress() {
    let (mut e, actor) = setup();
    assert!(e.move_data_scene_spatial_actor_to(0.01, 0., 0, 0.0003, 0.5, 0., true));
    tick(&mut e, 10);
    assert_eq!(e.data_scene_spatial_move_status(), 1);
    assert!(at(&e, actor)[0] > 0.00004);
    assert!(navigate(&mut e, 4., 0.));
    e.create_unified_body(
        BodyDesc {
            kind: BodyKind::Fixed,
            pose: Pose {
                position: [2., 2., 0.],
                ..Pose::default()
            },
            ..BodyDesc::default()
        },
        ColliderDesc::new(Shape::Box {
            half_extents: [0.1, 2., 5.],
        }),
        [0.; 3],
    )
    .unwrap();
    tick(&mut e, 180);
    assert_eq!(e.data_scene_spatial_move_status(), 3);
    assert!(at(&e, actor)[0] < 1.66);
}
