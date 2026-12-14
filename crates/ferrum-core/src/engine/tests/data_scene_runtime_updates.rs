use super::data_scene_visuals::sprite;
use super::*;
use crate::components::RigidBody;

const ALL: u32 = 255;

fn values(x: f32, y: f32) -> [f32; 11] {
    [x, y, 0.5, 48.0, 24.0, 0.0, 1.0, 1.0, 0.5, 0.25, 0.75]
}

fn drawn_textures(engine: &mut Engine) -> Vec<u32> {
    engine.build_render_commands();
    engine
        .frame_buffers
        .render_commands
        .iter()
        .map(|c| c.texture_id as u32)
        .collect()
}

#[test]
fn sprite_updates_move_hide_and_restyle_one_entity_atomically() {
    let mut engine = crate::engine::legacy_test_fixture::engine();
    engine.use_data_scene();
    engine.set_viewport_size(1600.0, 960.0);
    let a = sprite(&mut engine, 11, 100.0, 100.0, 0);
    let b = sprite(&mut engine, 12, 140.0, 100.0, 0);
    assert_eq!(drawn_textures(&mut engine), vec![11, 12]);

    assert!(engine.update_data_scene_sprites(&[a.id, a.generation, ALL & !4], &values(30.0, 40.0)));
    let moved = engine.world.transform(a).unwrap();
    assert_eq!((moved.x, moved.y), (30.0, 40.0));
    assert_eq!(
        drawn_textures(&mut engine),
        vec![12],
        "visible without bit 4 hides"
    );
    assert_eq!(
        engine.data_scene_sprite_state(a.id, a.generation),
        vec![0.0, 0.5, 48.0, 24.0, 0.0, 1.0, 1.0, 0.5, 0.25, 0.75]
    );
    assert!(engine.update_data_scene_sprites(&[a.id, a.generation, 2 | 4], &[0.0; 11]));
    assert_eq!(drawn_textures(&mut engine), vec![11, 12]);

    // One bad entry rejects the whole batch: duplicate, stale, bad size, bad opacity, value bit alone.
    let before = engine.data_scene_sprite_state(b.id, b.generation);
    for (handles, updates) in [
        (
            vec![b.id, b.generation, 1, b.id, b.generation, 8],
            [values(0.0, 0.0), values(0.0, 0.0)].concat(),
        ),
        (
            vec![b.id, b.generation, 1, a.id, a.generation + 1, 8],
            [values(0.0, 0.0), values(0.0, 0.0)].concat(),
        ),
        (vec![b.id, b.generation, 16], {
            let mut v = values(0.0, 0.0);
            v[3] = 0.0;
            v.to_vec()
        }),
        (vec![b.id, b.generation, 128], {
            let mut v = values(0.0, 0.0);
            v[10] = 1.5;
            v.to_vec()
        }),
        (vec![b.id, b.generation, 4], values(0.0, 0.0).to_vec()),
        (vec![b.id, b.generation, 256], values(0.0, 0.0).to_vec()),
    ] {
        assert!(!engine.update_data_scene_sprites(&handles, &updates));
        assert_eq!(engine.data_scene_sprite_state(b.id, b.generation), before);
        assert_eq!(engine.world.transform(b).unwrap().x, 140.0);
    }

    // A body owns its position; the other fields still apply.
    engine.world.set_rigid_body(b, RigidBody::static_body());
    assert!(!engine.update_data_scene_sprites(&[b.id, b.generation, 1], &values(0.0, 0.0)));
    assert!(engine.update_data_scene_sprites(&[b.id, b.generation, 64], &values(0.0, 0.0)));
}

#[test]
fn sprite_updates_survive_a_runtime_checkpoint() {
    let mut engine = crate::engine::legacy_test_fixture::engine();
    engine.use_data_scene();
    let a = sprite(&mut engine, 11, 100.0, 100.0, 0);
    let checkpoint = engine.capture_runtime_checkpoint().expect("checkpoint");
    assert!(engine.update_data_scene_sprites(&[a.id, a.generation, ALL & !4], &values(30.0, 40.0)));
    let edited = engine.capture_runtime_checkpoint().expect("checkpoint");
    assert!(engine.restore_runtime_checkpoint(&checkpoint));
    assert_eq!(engine.data_scene_sprite_state(a.id, a.generation)[0], 1.0);
    assert!(engine.restore_runtime_checkpoint(&edited));
    assert_eq!(engine.data_scene_sprite_state(a.id, a.generation)[0], 0.0);
    assert_eq!(engine.world.transform(a).unwrap().x, 30.0);
}

fn four_frame_clip(engine: &mut Engine, entity: Entity) {
    assert!(engine.configure_data_scene_sprite_clips(
        entity.id,
        entity.generation,
        &[1.0, 4.0, 10.0, 1.0],
        &[0.0, 0.0, 0.25, 1.0, 0.25, 0.0, 0.5, 1.0, 0.5, 0.0, 0.75, 1.0, 0.75, 0.0, 1.0, 1.0],
        1
    ));
}

#[test]
fn playback_speed_and_direction_change_one_entity_at_runtime() {
    let mut engine = crate::engine::legacy_test_fixture::engine();
    engine.use_data_scene();
    let a = sprite(&mut engine, 11, 100.0, 100.0, 0);
    let b = sprite(&mut engine, 12, 140.0, 100.0, 0);
    four_frame_clip(&mut engine, a);
    four_frame_clip(&mut engine, b);
    let update = |entity: Entity, mask: u32, direction: u32| {
        vec![entity.id, entity.generation, mask, 0, 0, 0, 0, 0, direction]
    };
    assert!(engine.update_data_scene_sprite_playback(&update(a, 64, 0), &[2.0]));
    engine.update(0.1);
    let state =
        |engine: &Engine, e: Entity| engine.data_scene_sprite_animation_state(e.id, e.generation);
    assert_eq!(state(&engine, a)[1], 2.0, "twice as fast");
    assert_eq!(state(&engine, b)[1], 1.0);

    // Reverse keeps frame 2 on screen, then counts down; b's shared clip is untouched.
    assert!(engine.update_data_scene_sprite_playback(&update(a, 128 | 64, 1), &[1.0]));
    assert_eq!(state(&engine, a)[1], 2.0);
    engine.update(0.1);
    assert_eq!(state(&engine, a)[1], 1.0);
    engine.update(0.1);
    assert_eq!(state(&engine, b)[1], 3.0);

    // Speed 0 holds the frame without pausing; invalid speed or direction rejects the batch.
    assert!(engine.update_data_scene_sprite_playback(&update(a, 64, 0), &[0.0]));
    engine.update(0.3);
    assert_eq!(state(&engine, a)[1], 0.0);
    assert_eq!(state(&engine, a)[3], 0.0);
    assert_eq!(
        state(&engine, a)[7..],
        [0.0, 1.0],
        "speed and direction read back"
    );
    assert_eq!(state(&engine, b)[7..], [1.0, 0.0]);
    assert!(!engine.update_data_scene_sprite_playback(&update(a, 64, 0), &[65.0]));
    assert!(!engine.update_data_scene_sprite_playback(&update(a, 128, 3), &[1.0]));
    assert!(!engine.update_data_scene_sprite_playback(&update(a, 64, 0), &[f32::NAN]));
    assert!(!engine.update_data_scene_sprite_playback(&update(a, 64, 0), &[]));
}
