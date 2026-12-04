use crate::components::gameplay::{
    ActionBindingSet, BehaviorStateEnterActionSet, BehaviorStateMachine, CollisionReactionSet,
    FactionRelationTable, GameplayFaction, GameplayLifetime, GameplayTags, GameplayTimerTrigger,
    Interaction, MovementPattern, Pickup, ProjectileCollisionTarget, ProjectilePolicy,
    ProjectileTileImpact, GAMEPLAY_FACTION_MAX_ID, GAMEPLAY_TAG_MAX_ID,
};
use crate::components::{
    AabbCollider, AngularVelocity, CapsuleCollider, ChainCollider, CircleCollider, CollisionFilter,
    CompoundCollider, ConvexPolygonCollider, DistanceJoint, EdgeCollider, GearJoint, HeightSpan,
    OrientedBoxCollider, PhysicsMaterial, PrismaticJoint, ProjectileArc, PulleyJoint,
    RevoluteJoint, RigidBody, RigidBodyCcdDebugHit, RigidContactImpulse, RopeJoint, Rotation2D,
    SpringJoint, Sprite, SpriteAnimation, Transform2D, Velocity, WeldJoint,
};
use crate::entity::Entity;
use crate::gameplay_variables::{GameplayVariableMutationTriggerSet, GameplayVariableSlab};
use crate::physics::PhysicsSystem;

pub const BULLET_LIFETIME: f32 = 1.8;
const DEAD_ALIVE_POSITION: usize = usize::MAX;
const GAMEPLAY_FACTION_INDEX_BUCKETS: usize = GAMEPLAY_FACTION_MAX_ID as usize + 1;
const GAMEPLAY_TAG_INDEX_BUCKETS: usize = GAMEPLAY_TAG_MAX_ID as usize + 1;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
struct JointIncidentCount {
    generation: u32,
    count: u32,
}

pub(crate) mod actor_prototype;
mod colliders;
mod component_access;
mod component_storage;
mod entity_lifecycle;
mod gameplay_query_indices;
mod gameplay_variables;
pub(crate) mod ground_shadow;
mod hd2d;
mod joint_dispatch;
mod joints;
mod projectiles;
mod render_interpolation;
mod rigid_bodies;
mod snapshot;
mod spawning;
mod sprite_animation;
mod sprite_clip;
pub(crate) mod sprite_playback;
mod templates;
#[cfg(test)]
mod tests;

pub(crate) use joint_dispatch::JointKind;
pub use snapshot::WorldSnapshot;
pub(crate) use snapshot::WorldTransactionSnapshot;
pub(crate) use spawning::{PrefabEntitySpawnRequest, PrefabSpriteTint, ProjectileSpawnRequest};
pub use templates::{
    EntityTemplate, EntityTemplateCollider, EntityTemplateColliderShape, DEFAULT_BULLET_TEMPLATE,
    DEFAULT_ENEMY_TEMPLATE, DEFAULT_PLAYER_TEMPLATE,
};

#[cfg(test)]
#[path = "world/checkpoint_tests.rs"]
mod checkpoint;
pub(crate) mod persistence;
// Pending external-file admission building block; deliberately not wired into
// opaque checkpoints or public deserialization before full payload validation.
#[allow(dead_code)]
pub(crate) mod persistence_admission;
// Pending native-file candidate assembly; cold and crate-private only.
#[allow(dead_code)]
pub(crate) mod payload_admission;
mod physics_diagnostics;

#[derive(Default)]
pub struct World {
    pub(crate) unified_physics_entities: std::collections::BTreeSet<(u32, u32)>,
    pub(crate) impact_feedback_enabled: bool,
    pub(crate) impact_feedback_dropped: u32,
    pub(crate) impact_feedback_impacts: Vec<RigidContactImpulse>,
    pub(crate) physics_diagnostics: physics_diagnostics::PhysicsDiagnostics,
    pub(crate) contact_impact_min_speed: Option<f32>,
    pub(crate) contact_impacts: Vec<RigidContactImpulse>,
    pub(crate) contact_impacts_dropped: u32,
    render_history: render_interpolation::RenderHistory,
    generations: Vec<u32>,
    free_list: Vec<u32>,
    alive: Vec<bool>,
    alive_indices: Vec<usize>,
    alive_positions: Vec<usize>,
    pub(crate) transforms: Vec<Option<Transform2D>>,
    pub(crate) sprites: Vec<Option<Sprite>>,
    pub(crate) sprite_nine_slices: Vec<Option<crate::components::SpriteNineSlice>>,
    pub(crate) sprite_normal_materials: Vec<Option<crate::render_command::SpriteNormalMaterial>>,
    pub(crate) sprite_lighting_materials:
        Vec<Option<crate::render_command::SpriteLightingMaterial>>,
    pub(crate) sprite_surface_materials: Vec<Option<crate::render_command::SpriteSurfaceMaterial>>,
    pub(crate) sprite_light_masks: Vec<Option<crate::render_command::SpriteLightMasks>>,
    pub(crate) sprite_animations: Vec<Option<SpriteAnimation>>,
    pub(crate) ground_shadows: Vec<Option<ground_shadow::GroundShadowCaster>>,
    pub(crate) sprite_playbacks: Vec<Option<sprite_playback::SpritePlayback>>,
    pub(crate) velocities: Vec<Option<Velocity>>,
    pub(crate) rotations: Vec<Option<Rotation2D>>,
    pub(crate) angular_velocities: Vec<Option<AngularVelocity>>,
    height_spans: Vec<Option<HeightSpan>>,
    projectile_arcs: Vec<Option<ProjectileArc>>,
    pub(crate) rigid_bodies: Vec<Option<RigidBody>>,
    rigid_contact_impulses: Vec<RigidContactImpulse>,
    rigid_body_ccd_debug_hits: Vec<RigidBodyCcdDebugHit>,
    pub(crate) distance_joints: Vec<Option<DistanceJoint>>,
    pub(crate) distance_joint_generations: Vec<u32>,
    distance_joint_free_list: Vec<u32>,
    pub(crate) rope_joints: Vec<Option<RopeJoint>>,
    pub(crate) rope_joint_generations: Vec<u32>,
    rope_joint_free_list: Vec<u32>,
    pub(crate) spring_joints: Vec<Option<SpringJoint>>,
    pub(crate) spring_joint_generations: Vec<u32>,
    spring_joint_free_list: Vec<u32>,
    pub(crate) pulley_joints: Vec<Option<PulleyJoint>>,
    pub(crate) pulley_joint_generations: Vec<u32>,
    pulley_joint_free_list: Vec<u32>,
    pub(crate) revolute_joints: Vec<Option<RevoluteJoint>>,
    pub(crate) revolute_joint_generations: Vec<u32>,
    revolute_joint_free_list: Vec<u32>,
    pub(crate) prismatic_joints: Vec<Option<PrismaticJoint>>,
    pub(crate) prismatic_joint_generations: Vec<u32>,
    prismatic_joint_free_list: Vec<u32>,
    pub(crate) weld_joints: Vec<Option<WeldJoint>>,
    pub(crate) weld_joint_generations: Vec<u32>,
    weld_joint_free_list: Vec<u32>,
    pub(crate) gear_joints: Vec<Option<GearJoint>>,
    pub(crate) gear_joint_generations: Vec<u32>,
    gear_joint_free_list: Vec<u32>,
    joint_incident_counts: Vec<JointIncidentCount>,
    pub(crate) colliders: Vec<Option<AabbCollider>>,
    pub(crate) circle_colliders: Vec<Option<CircleCollider>>,
    pub(crate) oriented_box_colliders: Vec<Option<OrientedBoxCollider>>,
    pub(crate) capsule_colliders: Vec<Option<CapsuleCollider>>,
    pub(crate) edge_colliders: Vec<Option<EdgeCollider>>,
    pub(crate) chain_colliders: Vec<Option<ChainCollider>>,
    pub(crate) convex_polygon_colliders: Vec<Option<ConvexPolygonCollider>>,
    pub(crate) compound_colliders: Vec<Vec<CompoundCollider>>,
    pub(crate) collider_materials: Vec<Option<PhysicsMaterial>>,
    pub(crate) collision_filters: Vec<Option<CollisionFilter>>,
    lifetimes: Vec<Option<GameplayLifetime>>,
    projectile_policies: Vec<Option<ProjectilePolicy>>,
    bullet_lifetimes: Vec<Option<f32>>,
    projectile_collision_targets: Vec<Option<ProjectileCollisionTarget>>,
    projectile_tile_impacts: Vec<Option<ProjectileTileImpact>>,
    healths: Vec<Option<f32>>,
    damages: Vec<Option<f32>>,
    score_rewards: Vec<Option<u32>>,
    gameplay_factions: Vec<Option<GameplayFaction>>,
    gameplay_faction_relations: FactionRelationTable,
    gameplay_tags: Vec<Option<GameplayTags>>,
    gameplay_faction_indices: [Vec<usize>; GAMEPLAY_FACTION_INDEX_BUCKETS],
    gameplay_tag_indices: [Vec<usize>; GAMEPLAY_TAG_INDEX_BUCKETS],
    action_bindings: Vec<Option<ActionBindingSet>>,
    pickups: Vec<Option<Pickup>>,
    interactions: Vec<Option<Interaction>>,
    movement_patterns: Vec<Option<MovementPattern>>,
    collision_reactions: Vec<Option<CollisionReactionSet>>,
    behavior_state_machines: Vec<Option<BehaviorStateMachine>>,
    behavior_state_enter_actions: Vec<Option<BehaviorStateEnterActionSet>>,
    gameplay_timer_triggers: Vec<Option<GameplayTimerTrigger>>,
    gameplay_variable_mutation_triggers: Vec<Option<GameplayVariableMutationTriggerSet>>,
    retired_gameplay_variable_mutation_triggers: Vec<(Entity, GameplayVariableMutationTriggerSet)>,
    gameplay_variables: GameplayVariableSlab,
    primary_actor: Option<Entity>,
}

impl World {
    /// Validates this candidate's storage first, then all component/joint payloads.
    #[allow(dead_code)]
    pub(crate) fn validate_payload_admission(
        &self,
        limits: payload_admission::WorldPayloadAdmissionLimits,
    ) -> Result<
        payload_admission::WorldPayloadAdmissionStats,
        payload_admission::WorldPayloadAdmissionError,
    > {
        payload_admission::validate(self, limits)
    }

    /// Cold structural admission only. Component values, deferred observations,
    /// gameplay/render caches and cross-Engine ownership require other guards.
    #[allow(dead_code)]
    pub(crate) fn validate_storage_admission(
        &self,
        limits: persistence_admission::WorldStorageAdmissionLimits,
    ) -> Result<
        persistence_admission::WorldStorageAdmissionStats,
        persistence_admission::WorldStorageAdmissionError,
    > {
        persistence_admission::validate(self, limits)
    }

    pub(crate) fn is_unified_physics_index(&self, index: usize) -> bool {
        self.generation_at_index(index).is_some_and(|generation| {
            self.unified_physics_entities
                .contains(&(index as u32, generation))
        })
    }

    pub fn update(&mut self, delta: f32) {
        PhysicsSystem::integrate(self, delta);
        self.update_sprite_animations(delta, None);
    }

    pub(crate) fn update_with_rigid_body_step(
        &mut self,
        delta: f32,
        rigid_body_step_enabled: bool,
        native_import_enabled: bool,
        events: &mut Vec<crate::gameplay_event::GameplayEvent>,
        overflow: &mut Option<usize>,
    ) {
        PhysicsSystem::integrate_legacy_velocities(
            self,
            delta,
            rigid_body_step_enabled,
            native_import_enabled,
        );
        self.update_sprite_animations(delta, Some((events, overflow)));
    }
}
