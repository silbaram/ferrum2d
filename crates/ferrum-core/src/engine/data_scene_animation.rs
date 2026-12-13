use wasm_bindgen::prelude::*;

use super::{Engine, SceneMode};
use crate::components::SpriteFrame;
use crate::world::sprite_playback::{
    SpriteClip, SpritePlayback, ANIMATION_EVENT_LIMIT, MAX_PLAYBACK_SPEED,
};

const UPDATE_STRIDE: usize = 9;
const LEGACY_UPDATE_STRIDE: usize = 8;

#[wasm_bindgen]
impl Engine {
    /// Installs atlas clips once. Each descriptor is [id, frame_count, fps, looping].
    pub fn configure_data_scene_sprite_clips(
        &mut self,
        entity_id: u32,
        generation: u32,
        descriptors: &[f32],
        frames: &[f32],
        initial_clip: u32,
    ) -> bool {
        if self.scene_mode != SceneMode::Data
            || descriptors.is_empty()
            || !descriptors.len().is_multiple_of(4)
            || descriptors.len() > 64 * 4
        {
            return false;
        }
        let Some(entity) = self.entity_from_handle(entity_id, generation) else {
            return false;
        };
        if self.world.sprites[entity.id as usize].is_none() {
            return false;
        }
        let mut clips: Vec<SpriteClip> = Vec::with_capacity(descriptors.len() / 4);
        let mut offset = 0;
        for descriptor in descriptors.chunks_exact(4) {
            let [id, count, fps, looping] =
                [descriptor[0], descriptor[1], descriptor[2], descriptor[3]];
            if !id.is_finite()
                || !(0.0..=65535.0).contains(&id)
                || id.fract() != 0.0
                || !count.is_finite()
                || !(1.0..=32.0).contains(&count)
                || count.fract() != 0.0
                || !fps.is_finite()
                || !(0.001..=1000.0).contains(&fps)
                || (looping != 0.0 && looping != 1.0)
                || clips.iter().any(|clip| clip.id == id as u32)
            {
                return false;
            }
            let end = offset + count as usize * 4;
            let Some(values) = frames.get(offset..end) else {
                return false;
            };
            let mut clip_frames = Vec::with_capacity(count as usize);
            for uv in values.chunks_exact(4) {
                let Some(frame) = SpriteFrame::from_values(uv[0], uv[1], uv[2], uv[3]) else {
                    return false;
                };
                clip_frames.push(frame);
            }
            offset = end;
            clips.push(SpriteClip::uniform(
                id as u32,
                clip_frames,
                fps,
                looping == 1.0,
            ));
        }
        if offset != frames.len() {
            return false;
        }
        self.install_sprite_playback(entity_id, generation, clips, initial_clip)
    }

    /// V2 descriptors: [id, count, fps, loop, direction, emit_events, timed].
    /// Timed clips use fps=0 and append one millisecond duration per source frame.
    pub fn configure_data_scene_sprite_clips_v2(
        &mut self,
        entity_id: u32,
        generation: u32,
        descriptors: &[f32],
        frames: &[f32],
        durations_ms: &[f32],
        initial_clip: u32,
    ) -> bool {
        if self.scene_mode != SceneMode::Data {
            return false;
        }
        let Some(clips) =
            super::data_scene_animation_config::decode_clips(descriptors, frames, durations_ms)
        else {
            return false;
        };
        self.install_sprite_playback(entity_id, generation, clips, initial_clip)
    }

    /// Atomic batch: [id, generation, mask, clip, frame, flip_x, flip_y, paused, direction]
    /// plus one speed per update. Bits 1/2/4/8/16 select fields; bit 32 restarts the selected
    /// clip; bit 64 sets the speed and bit 128 the direction (0 forward, 1 reverse, 2 pingpong)
    /// of the clip that is active after this update, for this entity only.
    pub fn update_data_scene_sprite_playback(&mut self, updates: &[u32], speeds: &[f32]) -> bool {
        if self.scene_mode != SceneMode::Data
            || !updates.len().is_multiple_of(UPDATE_STRIDE)
            || speeds.len() * UPDATE_STRIDE != updates.len()
        {
            return false;
        }
        // A handle may appear once per batch, so all validation uses the current state.
        let mut seen = std::collections::HashSet::with_capacity(updates.len() / UPDATE_STRIDE);
        for (update, speed) in updates.chunks_exact(UPDATE_STRIDE).zip(speeds) {
            let Some(entity) = self.entity_from_handle(update[0], update[1]) else {
                return false;
            };
            let Some(playback) = self.world.sprite_playbacks[entity.id as usize].as_ref() else {
                return false;
            };
            let mask = update[2];
            if mask & !255 != 0
                || (mask & 64 != 0 && !(0.0..=MAX_PLAYBACK_SPEED).contains(speed))
                || (mask & 128 != 0 && update[8] > 2)
                || (mask & 32 != 0 && mask & 1 == 0)
                || (mask & 4 != 0 && update[5] > 1)
                || (mask & 8 != 0 && update[6] > 1)
                || (mask & 16 != 0 && update[7] > 1)
                || !seen.insert(update[0])
            {
                return false;
            }
            let clip = if mask & 1 != 0 {
                let Some(clip) = playback.clips.iter().find(|clip| clip.id == update[3]) else {
                    return false;
                };
                clip
            } else {
                &playback.clips[playback.active]
            };
            if mask & 2 != 0 && update[4] as usize >= clip.frames.len() {
                return false;
            }
        }
        for (update, speed) in updates.chunks_exact(UPDATE_STRIDE).zip(speeds) {
            let index = update[0] as usize;
            // Speed and direction leave the native movement policy attached; it only picks clips.
            if update[2] & 63 != 0 {
                self.data_scene
                    .movement_animation
                    .detach(crate::entity::Entity {
                        id: update[0],
                        generation: update[1],
                    });
            }
            let Some(playback) = self.world.sprite_playbacks[index].as_mut() else {
                continue;
            };
            let mask = update[2];
            if mask & 1 != 0 {
                if let Some(active) = playback.clips.iter().position(|clip| clip.id == update[3]) {
                    playback.active = active;
                }
                if mask & 32 != 0 {
                    playback.elapsed = 0.0;
                }
                playback.normalize_time();
            }
            if mask & 128 != 0 && playback.clips[playback.active].direction() != update[8] {
                let shown = playback.frame_index();
                if let Some(turned) = playback.clips[playback.active].with_direction(update[8]) {
                    // The clip set is shared between entities; this entity gets its own copy.
                    let mut clips = playback.clips.to_vec();
                    clips[playback.active] = turned;
                    playback.clips = clips.into();
                    // Keep the frame on screen unless this update seeks or restarts.
                    if mask & 34 == 0 {
                        playback.elapsed = playback.clips[playback.active].frame_start(shown);
                    } else if mask & 32 != 0 {
                        playback.elapsed = 0.0;
                    }
                    playback.normalize_time();
                }
            }
            if mask & 64 != 0 {
                playback.speed = *speed;
            }
            if mask & 2 != 0 {
                playback.elapsed = playback.clips[playback.active].frame_start(update[4] as usize);
            }
            if mask & 4 != 0 {
                playback.flip_x = update[5] != 0;
            }
            if mask & 8 != 0 {
                playback.flip_y = update[6] != 0;
            }
            if mask & 16 != 0 {
                playback.paused = update[7] != 0;
            }
            if let Some(sprite) = self.world.sprites[index].as_mut() {
                playback.write_sprite(sprite);
            }
        }
        true
    }

    /// Diagnostic snapshot, not a per-entity frame-loop API: [clip, frame, elapsed, paused,
    /// finished, flipX, flipY, speed, direction].
    pub fn data_scene_sprite_animation_state(&self, entity_id: u32, generation: u32) -> Vec<f64> {
        if self.scene_mode != SceneMode::Data {
            return Vec::new();
        }
        let Some(entity) = self.entity_from_handle(entity_id, generation) else {
            return Vec::new();
        };
        let Some(state) = self.world.sprite_playbacks[entity.id as usize].as_ref() else {
            return Vec::new();
        };
        vec![
            f64::from(state.clips[state.active].id),
            state.frame_index() as f64,
            state.elapsed,
            u8::from(state.paused).into(),
            u8::from(state.finished()).into(),
            u8::from(state.flip_x).into(),
            u8::from(state.flip_y).into(),
            f64::from(state.speed),
            f64::from(state.clips[state.active].direction()),
        ]
    }
}

impl Engine {
    fn install_sprite_playback(
        &mut self,
        entity_id: u32,
        generation: u32,
        clips: Vec<SpriteClip>,
        initial_clip: u32,
    ) -> bool {
        let Some(entity) = self.entity_from_handle(entity_id, generation) else {
            return false;
        };
        let index = entity.id as usize;
        if self.world.sprites[index].is_none() {
            return false;
        }
        let Some(active) = clips.iter().position(|clip| clip.id == initial_clip) else {
            return false;
        };
        if clips.iter().any(|clip| clip.emit_events) {
            self.frame_buffers
                .gameplay_events
                .reserve(ANIMATION_EVENT_LIMIT + 1);
        }
        let playback = SpritePlayback {
            clips: clips.into(),
            active,
            elapsed: 0.0,
            paused: false,
            flip_x: false,
            flip_y: false,
            speed: 1.0,
        };
        if let Some(sprite) = self.world.sprites[index].as_mut() {
            playback.write_sprite(sprite);
        }
        self.world.sprite_playbacks[index] = Some(playback);
        self.world.sprite_animations[index] = None;
        self.data_scene.movement_animation.detach(entity);
        true
    }
}

impl Engine {
    /// The 8-value form without speed or direction, kept for native callers.
    pub fn update_data_scene_sprite_animations(&mut self, updates: &[u32]) -> bool {
        if !updates.len().is_multiple_of(LEGACY_UPDATE_STRIDE) {
            return false;
        }
        let mut widened = Vec::with_capacity(updates.len() / LEGACY_UPDATE_STRIDE * UPDATE_STRIDE);
        for update in updates.chunks_exact(LEGACY_UPDATE_STRIDE) {
            if update[2] & !63 != 0 {
                return false;
            }
            widened.extend_from_slice(update);
            widened.push(0);
        }
        let speeds = vec![1.0; updates.len() / LEGACY_UPDATE_STRIDE];
        self.update_data_scene_sprite_playback(&widened, &speeds)
    }
}
