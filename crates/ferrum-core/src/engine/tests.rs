use super::*;
use crate::collision_event::{
    COLLISION_EVENT_ENTER, COLLISION_EVENT_EXIT, COLLISION_EVENT_HIT, COLLISION_EVENT_STAY,
    COLLISION_EVENT_TRIGGER_ENTER, COLLISION_EVENT_TRIGGER_EXIT, COLLISION_EVENT_TRIGGER_STAY,
};
use crate::components::gameplay::{
    ActionBinding, ActionPattern, BehaviorStateEnterAction, BehaviorStateEnterActionPhase,
    BehaviorStateMachine, BehaviorStateTransition, CollisionReaction, CollisionReactionTrigger,
    CollisionTarget, Cooldown, FactionRelation, GameplayFaction, GameplayTags,
    GameplayTimerTrigger, Interaction, MovementPattern, MovementTarget, Pickup,
    ProjectileTileImpact, SpawnAnchor, SpawnPhase, GAMEPLAY_FACTION_ENEMY, GAMEPLAY_FACTION_MAX_ID,
    GAMEPLAY_FACTION_PLAYER, GAMEPLAY_PICKUP_ITEM_SCORE, GAMEPLAY_TAG_MAX_ID,
    MAX_BEHAVIOR_STATE_ENTER_ACTIONS_PER_ENTITY, MAX_COLLISION_REACTIONS_PER_ENTITY,
};
use crate::components::{
    AabbCollider, CollisionFilter, CollisionLayer, CollisionMask, HeightSpan, PhysicsFloorId,
    RigidBody, Transform2D, Velocity,
};
use crate::gameplay_event::GAMEPLAY_PRESENTATION_EFFECT_TYPE_CUSTOM;
use crate::physics::PhysicsSystem;
use crate::shooter_scene::{EnemyBehavior, EnemySpawnPattern, DEFAULT_TEXTURE_ID};
use crate::{
    GAMEPLAY_EVENT_COLLISION_DAMAGE, GAMEPLAY_EVENT_FLAG_CONSUMED_THIS_FRAME,
    GAMEPLAY_EVENT_FLAG_ONCE, GAMEPLAY_EVENT_FLAG_TARGET_REMOVED, GAMEPLAY_EVENT_INTERACTION,
    GAMEPLAY_EVENT_PICKUP_COLLECTED, GAMEPLAY_EVENT_PREFAB_SPAWNED, GAMEPLAY_EVENT_TILE_IMPACT,
    GAMEPLAY_EVENT_TIMER,
};

mod collision_events;
mod data_scene_alpha_shadows;
mod data_scene_animation;
mod data_scene_animation_extended;
mod data_scene_combat;
mod data_scene_combat_actions;
mod data_scene_combat_crowd;
mod data_scene_combat_movement;
mod data_scene_combat_navigation;
mod data_scene_combat_progress;
mod data_scene_dynamic_bodies;
mod data_scene_gameplay;
mod data_scene_input_projectiles;
mod data_scene_movement;
mod data_scene_movement_animation;
mod data_scene_obstacles;
mod data_scene_projection_sun;
mod data_scene_runtime_updates;
mod data_scene_spawn_prefabs;
mod data_scene_visuals;
mod data_scene_volume_shadows;
mod fixed_timestep;
mod mass_objects;
mod particles;
mod physics_body_queries;
mod physics_body_snapshots;
mod physics_debug_abi;
mod physics_joint_controls;
mod physics_quality;
mod physics_queries;
mod physics_rigid_steps;
mod rendering;
mod runtime_outputs;
mod scene_switching;
mod shooter_authoring;
mod shooter_snapshots;
mod sprite_light_masks;
mod sprite_lighting_materials;
mod sprite_nine_slices;
mod sprite_normal_materials;
mod sprite_surface_materials;

fn count_layer(engine: &Engine, layer: CollisionLayer) -> usize {
    engine
        .world
        .alive_indices()
        .iter()
        .filter(|&&idx| engine.world.collider_layer_at(idx) == Some(layer))
        .count()
}

fn find_layer(engine: &Engine, layer: CollisionLayer) -> crate::entity::Entity {
    engine
        .world
        .alive_indices()
        .iter()
        .find_map(|&idx| {
            if engine.world.collider_layer_at(idx) == Some(layer) {
                engine.world.entity_at_index(idx)
            } else {
                None
            }
        })
        .expect("scene should contain requested collision layer")
}

fn find_lowest_layer(engine: &Engine, layer: CollisionLayer) -> crate::entity::Entity {
    engine
        .world
        .alive_indices()
        .iter()
        .filter_map(|&idx| {
            let transform = engine.world.transform_at_index(idx)?;
            if engine.world.collider_layer_at(idx) == Some(layer) {
                Some((transform.y, engine.world.entity_at_index(idx)?))
            } else {
                None
            }
        })
        .max_by(|(left_y, _), (right_y, _)| left_y.total_cmp(right_y))
        .map(|(_, entity)| entity)
        .expect("scene should contain requested collision layer")
}

fn set_test_particle_preset(
    engine: &mut Engine,
    preset_id: u32,
    texture_id: u32,
    burst_count: u32,
    lifetime_seconds: f32,
) {
    engine.set_particle_preset(
        preset_id,
        texture_id,
        0.0,
        0.0,
        1.0,
        1.0,
        burst_count,
        lifetime_seconds,
        lifetime_seconds,
        0.0,
        0.0,
        6.0,
        6.0,
        6.0,
        6.0,
        1.0,
        0.8,
        0.2,
        1.0,
        1.0,
        0.2,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
    );
}

fn spawn_test_body(
    world: &mut World,
    x: f32,
    y: f32,
    layer: CollisionLayer,
) -> crate::entity::Entity {
    spawn_test_body_with_trigger(world, x, y, layer, false)
}

fn spawn_test_body_with_trigger(
    world: &mut World,
    x: f32,
    y: f32,
    layer: CollisionLayer,
    is_trigger: bool,
) -> crate::entity::Entity {
    let entity = world.spawn_entity();
    world.set_transform(entity, Transform2D { x, y });
    world.set_aabb_collider(
        entity,
        AabbCollider {
            half_width: 5.0,
            half_height: 5.0,
            offset_x: 0.0,
            offset_y: 0.0,
            enabled: true,
            is_trigger,
            layer,
        },
    );
    world.set_collision_filter(
        entity,
        CollisionFilter::new(layer.mask(), CollisionMask::ALL),
    );
    entity
}

mod data_scene_authoring_continuity;
mod spatial_connections;
mod spatial_debug;
mod spatial_environment;
mod spatial_light_channels;
mod spatial_light_selection;
mod spatial_navigation;
mod spatial_physics_obstacles;
mod spatial_progress;
mod spatial_receiver_masks;
mod spatial_scene;
mod spatial_shadow_only;
mod spatial_sun_stability;
mod spatial_terrain_chunks;

mod physics_expansion;
