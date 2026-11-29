//! Boundary cases of the KCC plan stages.
use super::*;
use crate::physics3d::{BodyDesc, BodyKind, WorldConfig};

const DT: f32 = 0.1;

/// A world with one character and its runtime taken out for a stage call.
fn character(config: CharacterConfig) -> (PhysicsWorld3d, BodyId, CharacterRuntime) {
    let mut w = PhysicsWorld3d::new(WorldConfig {
        gravity: [0., -10., 0.],
        step_seconds: DT,
        ..WorldConfig::default()
    })
    .unwrap();
    let id = w
        .create_body(
            BodyDesc {
                kind: BodyKind::KinematicPosition,
                ..BodyDesc::default()
            },
            ColliderDesc::new(Shape::Capsule {
                half_height: 0.25,
                radius: 0.25,
            }),
        )
        .unwrap();
    w.enable_character(id, config).unwrap();
    let runtime = w.characters.remove(&id).unwrap();
    (w, id, runtime)
}

fn vertical(
    w: &PhysicsWorld3d,
    id: BodyId,
    runtime: &mut CharacterRuntime,
    grounded: bool,
    state_speed: f32,
    jump: f32,
) -> VerticalSpeed {
    runtime.state.grounded = grounded;
    runtime.state.vertical_speed = state_speed;
    runtime.input.jump_speed = jump;
    w.kcc_vertical_speed(&w.backend.bodies[native_id(id)], runtime, rp::Vector::Y, DT)
}

#[test]
fn vertical_speed_jumps_only_from_ground_and_always_consumes_the_jump() {
    let (w, id, mut runtime) = character(CharacterConfig::default());
    let grounded = vertical(&w, id, &mut runtime, true, 0., 5.);
    assert_eq!((grounded.jump, grounded.speed), (5., 4.));
    assert_eq!(grounded.walking, grounded.speed);
    assert_eq!(runtime.input.jump_speed, 0.);
    // In the air the jump is dropped, not kept for landing.
    let airborne = vertical(&w, id, &mut runtime, false, 2., 5.);
    assert_eq!((airborne.jump, airborne.speed), (5., 1.));
    assert_eq!(runtime.input.jump_speed, 0.);
}

#[test]
fn vertical_speed_grounded_fall_does_not_walk_down_and_speed_is_clamped() {
    let (w, id, mut runtime) = character(CharacterConfig {
        max_vertical_speed: 3.,
        ..CharacterConfig::default()
    });
    let resting = vertical(&w, id, &mut runtime, true, 0., 0.);
    assert_eq!((resting.speed, resting.walking), (-1., 0.));
    let falling = vertical(&w, id, &mut runtime, false, -2.5, 0.);
    assert_eq!((falling.speed, falling.walking), (-3., -3.));
    let rising = vertical(&w, id, &mut runtime, false, 10., 0.);
    assert_eq!(rising.speed, 3.);
}

#[test]
fn vertical_speed_takes_the_vertical_part_of_external_input_with_push_mass() {
    let (w, id, mut runtime) = character(CharacterConfig {
        push_mass: 2.,
        ..CharacterConfig::default()
    });
    runtime.external_velocity = [1., 0., 0.];
    runtime.external_force = [0., 20., 0.];
    runtime.pending_impulse = [4., 2., 0.];
    let result = vertical(&w, id, &mut runtime, false, 0., 0.);
    // Force 20 * 0.1 / 2 + impulse 2 / 2 = 2 up, then gravity -1.
    assert_eq!(result.speed, 1.);
    assert_eq!(runtime.external_velocity, [3., 0., 0.]);
    assert_eq!(runtime.pending_impulse, [0.; 3]);
    // Without push mass, external input never reaches the vertical speed.
    let (w, id, mut runtime) = character(CharacterConfig::default());
    runtime.external_force = [0., 20., 0.];
    runtime.pending_impulse = [0., 2., 0.];
    assert_eq!(vertical(&w, id, &mut runtime, false, 0., 0.).speed, -1.);
    assert_eq!(runtime.pending_impulse, [0., 2., 0.]);
}

fn record(
    speed: f32,
    accepted_up: f32,
    dynamic_ceiling: bool,
    solid_ceiling: bool,
) -> CharacterState {
    let (_, _, mut runtime) = character(CharacterConfig::default());
    let controller = runtime.config.controller();
    let intent = MoveIntent {
        vertical: VerticalSpeed {
            jump: 0.,
            grounded: false,
            speed,
            walking: speed,
        },
        simple: controller,
        controller,
        desired: rp::Vector::Y * speed * DT,
        use_clearance: false,
        ignored: None,
    };
    let locomotion = Locomotion {
        translation: rp::Vector::Y * accepted_up,
        sliding: false,
        dropped_contacts: 0,
        blocked_by_character: false,
        dynamic_ceiling,
        solid_ceiling,
    };
    record_kcc_state(
        &mut runtime,
        rp::Vector::Y,
        &intent,
        &locomotion,
        None,
        rp::Vector::ZERO,
    );
    runtime.state
}

#[test]
fn recorded_state_stops_the_rise_at_a_solid_ceiling_only() {
    let skin = CharacterConfig::default().skin_width;
    // Blocked by more than the skin while rising: a ceiling.
    let solid = record(5., 0., false, true);
    assert!(solid.hit_ceiling);
    assert_eq!(solid.vertical_speed, 0.);
    // Only a dynamic body above keeps the rise; it is pushed instead.
    let dynamic = record(5., 0., true, false);
    assert!(dynamic.hit_ceiling);
    assert_eq!(dynamic.vertical_speed, 5.);
    // Without push mass no contact is classified; the rise still stops.
    assert_eq!(record(5., 0., false, false).vertical_speed, 0.);
    // Within the skin, or while falling, there is no ceiling.
    let near = record(5., 0.5 - skin * 0.5, false, true);
    assert!(!near.hit_ceiling);
    assert_eq!(near.vertical_speed, 5.);
    assert!(!record(-5., 0., false, true).hit_ceiling);
}
