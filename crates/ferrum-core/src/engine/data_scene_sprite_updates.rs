//! Cold, handle-based edits to one Data Scene sprite: position, visibility, transform and color.
//! The engine keeps owning the sprite; the host never mirrors its state.
use super::{Engine, SceneMode};
use crate::components::Transform2D;
use crate::entity::Entity;
use std::collections::HashSet;
use wasm_bindgen::prelude::*;

const HANDLE_STRIDE: usize = 3;
const VALUE_STRIDE: usize = 11;
const MAX_UPDATES: usize = 16_384;

pub(super) const SPRITE_POSITION: u32 = 1;
pub(super) const SPRITE_VISIBLE: u32 = 2;
pub(super) const SPRITE_VISIBLE_VALUE: u32 = 4;
pub(super) const SPRITE_ROTATION: u32 = 8;
pub(super) const SPRITE_SIZE: u32 = 16;
pub(super) const SPRITE_ORIGIN: u32 = 32;
pub(super) const SPRITE_TINT: u32 = 64;
pub(super) const SPRITE_OPACITY: u32 = 128;
const SPRITE_FIELDS: u32 = 255;

#[wasm_bindgen]
impl Engine {
    /// Atomic batch. `handles` holds [id, generation, mask] and `values` eleven f32 per update:
    /// x, y, rotation radians, width, height, originX, originY, r, g, b, opacity. Mask bits:
    /// 1 position (entities without a physics body), 2 visible with bit 4 its value, 8 rotation,
    /// 16 size, 32 origin, 64 tint, 128 opacity. A stale or repeated handle, a missing sprite or
    /// an out-of-range value rejects the whole batch before any change.
    pub fn update_data_scene_sprites(&mut self, handles: &[u32], values: &[f32]) -> bool {
        let count = handles.len() / HANDLE_STRIDE;
        if self.scene_mode != SceneMode::Data
            || !handles.len().is_multiple_of(HANDLE_STRIDE)
            || count > MAX_UPDATES
            || values.len() != count * VALUE_STRIDE
        {
            return false;
        }
        let mut seen = HashSet::with_capacity(count);
        let mut moved = false;
        for (handle, value) in handles
            .chunks_exact(HANDLE_STRIDE)
            .zip(values.chunks_exact(VALUE_STRIDE))
        {
            let Some(entity) = self.entity_from_handle(handle[0], handle[1]) else {
                return false;
            };
            let mask = handle[2];
            if mask & !SPRITE_FIELDS != 0
                || (mask & SPRITE_VISIBLE_VALUE != 0 && mask & SPRITE_VISIBLE == 0)
                || !seen.insert(entity.id)
                || self.world.sprites[entity.id as usize].is_none()
                || !sprite_values_valid(mask, value)
                || (mask & SPRITE_POSITION != 0 && self.has_physics_body(entity))
            {
                return false;
            }
            moved |= mask & SPRITE_POSITION != 0;
        }
        for (handle, value) in handles
            .chunks_exact(HANDLE_STRIDE)
            .zip(values.chunks_exact(VALUE_STRIDE))
        {
            let entity = Entity {
                id: handle[0],
                generation: handle[1],
            };
            let mask = handle[2];
            if mask & SPRITE_POSITION != 0 {
                self.world.set_transform(
                    entity,
                    Transform2D {
                        x: value[0],
                        y: value[1],
                    },
                );
            }
            let Some(sprite) = self.world.sprites[entity.id as usize].as_mut() else {
                continue;
            };
            if mask & SPRITE_VISIBLE != 0 {
                sprite.visible = mask & SPRITE_VISIBLE_VALUE != 0;
            }
            if mask & SPRITE_ROTATION != 0 {
                sprite.rotation_radians = value[2];
            }
            if mask & SPRITE_SIZE != 0 {
                (sprite.width, sprite.height) = (value[3], value[4]);
            }
            if mask & SPRITE_ORIGIN != 0 {
                (sprite.origin_x, sprite.origin_y) = (value[5], value[6]);
            }
            if mask & SPRITE_TINT != 0 {
                (sprite.r, sprite.g, sprite.b) = (value[7], value[8], value[9]);
            }
            if mask & SPRITE_OPACITY != 0 {
                sprite.a = value[10];
            }
        }
        if moved {
            // An entity marked as a navigation obstacle blocks cells where it now stands.
            self.synchronize_data_scene_navigation();
        }
        true
    }

    /// Diagnostic read of [visible, rotation, width, height, originX, originY, r, g, b, a];
    /// empty for a stale handle or an entity without a sprite. Not a per-frame API.
    pub fn data_scene_sprite_state(&self, entity_id: u32, generation: u32) -> Vec<f32> {
        if self.scene_mode != SceneMode::Data {
            return Vec::new();
        }
        let Some(sprite) = self
            .entity_from_handle(entity_id, generation)
            .and_then(|entity| self.world.sprites[entity.id as usize])
        else {
            return Vec::new();
        };
        vec![
            f32::from(u8::from(sprite.visible)),
            sprite.rotation_radians,
            sprite.width,
            sprite.height,
            sprite.origin_x,
            sprite.origin_y,
            sprite.r,
            sprite.g,
            sprite.b,
            sprite.a,
        ]
    }
}

impl Engine {
    fn has_physics_body(&self, entity: Entity) -> bool {
        self.world.rigid_body(entity).is_some()
            || self
                .world
                .unified_physics_entities
                .contains(&(entity.id, entity.generation))
    }
}

fn sprite_values_valid(mask: u32, value: &[f32]) -> bool {
    let finite = |range: std::ops::Range<usize>| value[range].iter().all(|v| v.is_finite());
    (mask & SPRITE_POSITION == 0 || finite(0..2))
        && (mask & SPRITE_ROTATION == 0 || finite(2..3))
        && (mask & SPRITE_SIZE == 0 || (finite(3..5) && value[3] > 0.0 && value[4] > 0.0))
        && (mask & SPRITE_ORIGIN == 0 || finite(5..7))
        && (mask & SPRITE_TINT == 0 || value[7..10].iter().all(|v| (0.0..=1.0).contains(v)))
        && (mask & SPRITE_OPACITY == 0 || (0.0..=1.0).contains(&value[10]))
}
