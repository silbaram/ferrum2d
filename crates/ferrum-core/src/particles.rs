use std::f32::consts::TAU;

use crate::camera::Camera2D;
use crate::collision::AabbBounds;
use crate::components::{SpriteFrame, Transform2D};
use crate::damping::damping_factor;
use crate::render_command::{
    SpriteRenderCommand, SpriteRenderItem, SpriteRenderSortKey, SPRITE_EFFECT_NONE,
};

const DEFAULT_PARTICLE_CAPACITY: usize = 512;
const DEFAULT_PARTICLE_SEED: u32 = 0xA341_316C;
const PARTICLE_EPSILON: f32 = 0.0001;

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct ParticleRange {
    pub min: f32,
    pub max: f32,
}

impl ParticleRange {
    pub const fn new(min: f32, max: f32) -> Self {
        Self { min, max }
    }

    pub const fn constant(value: f32) -> Self {
        Self {
            min: value,
            max: value,
        }
    }

    fn normalized(self, fallback: Self) -> Self {
        if !self.min.is_finite() || !self.max.is_finite() {
            return fallback;
        }
        if self.min <= self.max {
            self
        } else {
            Self {
                min: self.max,
                max: self.min,
            }
        }
    }

    fn sample(self, random: f32) -> f32 {
        self.min + (self.max - self.min) * random.clamp(0.0, 1.0)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct ParticlePreset {
    pub texture_id: u32,
    pub frame: SpriteFrame,
    pub burst_count: u32,
    pub lifetime_seconds: ParticleRange,
    pub speed: ParticleRange,
    pub start_size: ParticleRange,
    pub end_size: ParticleRange,
    #[serde(with = "crate::checkpoint_codec::array")]
    pub start_color: [f32; 4],
    #[serde(with = "crate::checkpoint_codec::array")]
    pub end_color: [f32; 4],
    pub acceleration_x: f32,
    pub acceleration_y: f32,
    pub damping: f32,
}

impl ParticlePreset {
    pub fn new(texture_id: u32) -> Self {
        Self {
            texture_id,
            frame: SpriteFrame::FULL,
            burst_count: 8,
            lifetime_seconds: ParticleRange::new(0.18, 0.38),
            speed: ParticleRange::new(60.0, 180.0),
            start_size: ParticleRange::constant(8.0),
            end_size: ParticleRange::constant(2.0),
            start_color: [1.0, 1.0, 1.0, 1.0],
            end_color: [1.0, 1.0, 1.0, 0.0],
            acceleration_x: 0.0,
            acceleration_y: 0.0,
            damping: 0.0,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Particle {
    pub x: f32,
    pub y: f32,
    pub velocity_x: f32,
    pub velocity_y: f32,
    pub age_seconds: f32,
    pub lifetime_seconds: f32,
    pub start_size: f32,
    pub end_size: f32,
    #[serde(with = "crate::checkpoint_codec::array")]
    pub start_color: [f32; 4],
    #[serde(with = "crate::checkpoint_codec::array")]
    pub end_color: [f32; 4],
    pub texture_id: u32,
    pub frame: SpriteFrame,
    acceleration_x: f32,
    acceleration_y: f32,
    damping: f32,
    // Native-only space metadata; neither render-command nor Wasm ABI changes.
    spatial: Option<(f32, f32)>,
}

impl Particle {
    pub fn normalized_age(self) -> f32 {
        if self.lifetime_seconds <= PARTICLE_EPSILON {
            1.0
        } else {
            (self.age_seconds / self.lifetime_seconds).clamp(0.0, 1.0)
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct ParticleSystem {
    particles: Vec<Particle>,
    capacity: usize,
    rng: ParticleRng,
}

impl Default for ParticleSystem {
    fn default() -> Self {
        Self::new()
    }
}

impl ParticleSystem {
    pub fn new() -> Self {
        Self::with_capacity(DEFAULT_PARTICLE_CAPACITY)
    }

    pub fn with_capacity(capacity: usize) -> Self {
        Self {
            particles: Vec::with_capacity(capacity),
            capacity,
            rng: ParticleRng::new(DEFAULT_PARTICLE_SEED),
        }
    }

    pub fn set_seed(&mut self, seed: u32) {
        self.rng = ParticleRng::new(seed);
    }

    pub fn particle_count(&self) -> usize {
        self.particles.len()
    }

    pub fn capacity(&self) -> usize {
        self.capacity
    }

    pub fn particles(&self) -> &[Particle] {
        &self.particles
    }

    pub fn clear(&mut self) {
        self.particles.clear();
    }

    pub fn spawn_burst(&mut self, preset: ParticlePreset, x: f32, y: f32) -> usize {
        if !x.is_finite() || !y.is_finite() || preset.burst_count == 0 {
            return 0;
        }

        let lifetime = preset
            .lifetime_seconds
            .normalized(ParticleRange::constant(0.0));
        let start_size = preset.start_size.normalized(ParticleRange::constant(0.0));
        let end_size = preset.end_size.normalized(ParticleRange::constant(0.0));
        let speed = preset.speed.normalized(ParticleRange::constant(0.0));
        let acceleration_x = finite_or_default(preset.acceleration_x, 0.0);
        let acceleration_y = finite_or_default(preset.acceleration_y, 0.0);
        let damping = non_negative_or_default(preset.damping, 0.0);
        let start_color = finite_color_or_default(preset.start_color, [1.0, 1.0, 1.0, 1.0]);
        let end_color = finite_color_or_default(preset.end_color, [1.0, 1.0, 1.0, 0.0]);
        let mut spawned = 0;

        for _ in 0..preset.burst_count {
            if self.particles.len() >= self.capacity {
                break;
            }

            let lifetime_seconds = lifetime.sample(self.rng.next_f32());
            if lifetime_seconds <= PARTICLE_EPSILON {
                continue;
            }

            let angle = self.rng.next_f32() * TAU;
            let velocity = speed.sample(self.rng.next_f32());
            let start_size = non_negative_or_default(start_size.sample(self.rng.next_f32()), 0.0);
            let end_size = non_negative_or_default(end_size.sample(self.rng.next_f32()), 0.0);
            self.particles.push(Particle {
                x,
                y,
                velocity_x: angle.cos() * velocity,
                velocity_y: angle.sin() * velocity,
                age_seconds: 0.0,
                lifetime_seconds,
                start_size,
                end_size,
                start_color,
                end_color,
                texture_id: preset.texture_id,
                frame: preset.frame,
                acceleration_x,
                acceleration_y,
                damping,
                spatial: None,
            });
            spawned += 1;
        }

        spawned
    }

    pub(crate) fn spawn_spatial_burst(
        &mut self,
        preset: ParticlePreset,
        x: f32,
        y: f32,
        elevation: f32,
        units_per_pixel: f32,
    ) -> usize {
        if !elevation.is_finite() || !units_per_pixel.is_finite() || units_per_pixel <= 0.0 {
            return 0;
        }
        let first = self.particles.len();
        let count = self.spawn_burst(preset, x, y);
        for particle in &mut self.particles[first..] {
            particle.spatial = Some((elevation, units_per_pixel));
        }
        count
    }

    pub(crate) fn append_spatial(&self, scene: &mut crate::spatial_scene::SpatialScene) {
        let Some(camera) = scene.camera else {
            return;
        };
        for particle in &self.particles {
            let Some((height, units)) = particle.spatial else {
                continue;
            };
            let age = particle.normalized_age();
            let size = lerp(particle.start_size, particle.end_size, age);
            let color = lerp_color(particle.start_color, particle.end_color, age);
            if size <= PARTICLE_EPSILON || color[3] <= 0.0 {
                continue;
            }
            let (u0, v0, u1, v1) = particle.frame.uv();
            let sprite = crate::components::Sprite {
                texture_id: particle.texture_id,
                width: size,
                height: size,
                u0,
                v0,
                u1,
                v1,
                r: color[0],
                g: color[1],
                b: color[2],
                a: color[3],
                rotation_radians: 0.0,
                render_layer: 0,
                origin_x: 0.5,
                origin_y: 0.5,
                sort_order: 0.0,
                depth_sort: true,
                project_ground: false,
                visible: true,
            };
            let style = crate::spatial_scene::Billboard {
                receiver_masks: Default::default(),
                material: crate::spatial_scene::SpatialMaterial {
                    normal_texture: 16_777_215,
                    flags: 0,
                },
                units_per_pixel: units,
                cutoff: 0.01,
                elevation: 0.0,
            };
            let first = scene.billboards.len();
            crate::spatial_scene::append_billboard(
                &mut scene.billboards,
                &camera,
                Transform2D {
                    x: particle.x,
                    y: particle.y,
                },
                sprite,
                height,
                style,
            );
            if scene.billboards.len() > first {
                scene.push_billboard_material(style.material, style.receiver_masks);
            }
        }
    }

    pub fn update(&mut self, delta_seconds: f32) {
        if !delta_seconds.is_finite() || delta_seconds <= 0.0 {
            return;
        }

        for particle in &mut self.particles {
            particle.age_seconds += delta_seconds;
            particle.velocity_x += particle.acceleration_x * delta_seconds;
            particle.velocity_y += particle.acceleration_y * delta_seconds;

            let factor = damping_factor(particle.damping, delta_seconds);
            particle.velocity_x *= factor;
            particle.velocity_y *= factor;
            particle.x += particle.velocity_x * delta_seconds;
            particle.y += particle.velocity_y * delta_seconds;
        }

        self.particles
            .retain(|particle| particle.age_seconds < particle.lifetime_seconds);
    }

    pub fn append_render_commands(
        &self,
        camera: &Camera2D,
        render_commands: &mut Vec<SpriteRenderCommand>,
    ) {
        let visible_bounds = camera.visible_bounds();
        for particle in &self.particles {
            if particle.spatial.is_some() {
                continue;
            }
            let t = particle.normalized_age();
            let size = lerp(particle.start_size, particle.end_size, t);
            let color = lerp_color(particle.start_color, particle.end_color, t);
            if size <= PARTICLE_EPSILON || color[3] <= 0.0 {
                continue;
            }

            let center = Transform2D {
                x: particle.x,
                y: particle.y,
            };
            if !particle_intersects_viewport(center, size, visible_bounds, camera.ground_y_scale) {
                continue;
            }

            let screen = camera.world_to_screen(center);
            let (u0, v0, u1, v1) = particle.frame.uv();
            render_commands.push(SpriteRenderCommand {
                x: screen.x - size * 0.5,
                y: screen.y - size * 0.5,
                width: size,
                height: size,
                u0,
                v0,
                u1,
                v1,
                r: color[0],
                g: color[1],
                b: color[2],
                a: color[3],
                texture_id: particle.texture_id as f32,
                effect_flags: SPRITE_EFFECT_NONE,
                rotation_radians: 0.0,
            });
        }
    }

    pub(crate) fn append_render_items(
        &self,
        camera: &Camera2D,
        render_items: &mut Vec<SpriteRenderItem>,
    ) {
        let visible_bounds = camera.visible_bounds();
        for (index, particle) in self.particles.iter().enumerate() {
            if particle.spatial.is_some() {
                continue;
            }
            let t = particle.normalized_age();
            let size = lerp(particle.start_size, particle.end_size, t);
            let color = lerp_color(particle.start_color, particle.end_color, t);
            if size <= PARTICLE_EPSILON || color[3] <= 0.0 {
                continue;
            }

            let center = Transform2D {
                x: particle.x,
                y: particle.y,
            };
            if !particle_intersects_viewport(center, size, visible_bounds, camera.ground_y_scale) {
                continue;
            }

            let screen = camera.world_to_screen(center);
            let (u0, v0, u1, v1) = particle.frame.uv();
            render_items.push(SpriteRenderItem {
                normal_material: Default::default(),
                lighting_material: Default::default(),
                surface_material: Default::default(),
                light_masks: Default::default(),
                command: SpriteRenderCommand {
                    x: screen.x - size * 0.5,
                    y: screen.y - size * 0.5,
                    width: size,
                    height: size,
                    u0,
                    v0,
                    u1,
                    v1,
                    r: color[0],
                    g: color[1],
                    b: color[2],
                    a: color[3],
                    texture_id: particle.texture_id as f32,
                    effect_flags: SPRITE_EFFECT_NONE,
                    rotation_radians: 0.0,
                },
                sort_key: SpriteRenderSortKey {
                    floor_id: 0,
                    elevation: 0.0,
                    foot_y: particle.y + size * 0.5,
                    render_layer: i32::MAX - 1,
                    sort_order: 0.0,
                    stable_id: index as u32,
                },
            });
        }
    }
}

fn particle_intersects_viewport(
    center: Transform2D,
    size: f32,
    visible_bounds: AabbBounds,
    ground_y_scale: f32,
) -> bool {
    AabbBounds::from_center(center, size * 0.5, size * 0.5 / ground_y_scale)
        .is_some_and(|bounds| bounds.overlaps(visible_bounds))
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
struct ParticleRng {
    state: u32,
}

impl ParticleRng {
    fn new(seed: u32) -> Self {
        Self {
            state: if seed == 0 {
                DEFAULT_PARTICLE_SEED
            } else {
                seed
            },
        }
    }

    fn next_f32(&mut self) -> f32 {
        self.state = self
            .state
            .wrapping_mul(1_664_525)
            .wrapping_add(1_013_904_223);
        ((self.state >> 8) as f32) / ((u32::MAX >> 8) as f32)
    }
}

fn finite_or_default(value: f32, default: f32) -> f32 {
    if value.is_finite() {
        value
    } else {
        default
    }
}

fn non_negative_or_default(value: f32, default: f32) -> f32 {
    if value.is_finite() && value >= 0.0 {
        value
    } else {
        default
    }
}

fn finite_color_or_default(value: [f32; 4], default: [f32; 4]) -> [f32; 4] {
    if value.iter().all(|channel| channel.is_finite()) {
        value
    } else {
        default
    }
}

fn lerp(start: f32, end: f32, t: f32) -> f32 {
    start + (end - start) * t.clamp(0.0, 1.0)
}

fn lerp_color(start: [f32; 4], end: [f32; 4], t: f32) -> [f32; 4] {
    [
        lerp(start[0], end[0], t),
        lerp(start[1], end[1], t),
        lerp(start[2], end[2], t),
        lerp(start[3], end[3], t),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spawn_burst_respects_capacity_and_seeded_randomness() {
        let mut preset = ParticlePreset::new(7);
        preset.burst_count = 4;
        preset.lifetime_seconds = ParticleRange::constant(1.0);
        preset.speed = ParticleRange::constant(100.0);
        preset.start_size = ParticleRange::constant(6.0);
        preset.end_size = ParticleRange::constant(2.0);

        let mut first = ParticleSystem::with_capacity(2);
        first.set_seed(123);
        let mut second = ParticleSystem::with_capacity(2);
        second.set_seed(123);

        assert_eq!(first.spawn_burst(preset, 10.0, 20.0), 2);
        assert_eq!(second.spawn_burst(preset, 10.0, 20.0), 2);
        assert_eq!(first.particle_count(), 2);
        assert_eq!(first.particles(), second.particles());
    }

    #[test]
    fn update_advances_particles_and_removes_expired_particles() {
        let mut preset = ParticlePreset::new(3);
        preset.burst_count = 1;
        preset.lifetime_seconds = ParticleRange::constant(0.5);
        preset.speed = ParticleRange::constant(0.0);
        preset.start_size = ParticleRange::constant(4.0);
        preset.end_size = ParticleRange::constant(4.0);
        preset.acceleration_y = 8.0;

        let mut particles = ParticleSystem::with_capacity(8);
        assert_eq!(particles.spawn_burst(preset, 0.0, 0.0), 1);

        particles.update(0.25);
        assert_eq!(particles.particle_count(), 1);
        let particle = particles.particles()[0];
        assert!((particle.age_seconds - 0.25).abs() < 0.001);
        assert!((particle.velocity_y - 2.0).abs() < 0.001);
        assert!((particle.y - 0.5).abs() < 0.001);

        particles.update(0.25);
        assert_eq!(particles.particle_count(), 0);
    }

    #[test]
    fn update_damping_uses_time_stable_exponential_decay() {
        let mut preset = ParticlePreset::new(3);
        preset.burst_count = 1;
        preset.lifetime_seconds = ParticleRange::constant(2.0);
        preset.speed = ParticleRange::constant(10.0);
        preset.damping = 2.0;

        let mut particles = ParticleSystem::with_capacity(8);
        particles.set_seed(7);
        assert_eq!(particles.spawn_burst(preset, 0.0, 0.0), 1);
        let initial = particles.particles()[0];
        let initial_speed = (initial.velocity_x * initial.velocity_x
            + initial.velocity_y * initial.velocity_y)
            .sqrt();

        particles.update(1.0);

        let particle = particles.particles()[0];
        let damped_speed = (particle.velocity_x * particle.velocity_x
            + particle.velocity_y * particle.velocity_y)
            .sqrt();
        assert!((damped_speed - initial_speed * (-2.0_f32).exp()).abs() < 0.001);
        assert!(damped_speed > 1.0);
    }

    #[test]
    fn append_render_commands_interpolates_size_color_and_camera_offset() {
        let mut preset = ParticlePreset::new(5);
        preset.frame = SpriteFrame::from_values(0.25, 0.5, 0.75, 1.0).unwrap();
        preset.burst_count = 1;
        preset.lifetime_seconds = ParticleRange::constant(1.0);
        preset.speed = ParticleRange::constant(0.0);
        preset.start_size = ParticleRange::constant(10.0);
        preset.end_size = ParticleRange::constant(2.0);
        preset.start_color = [1.0, 0.0, 0.0, 1.0];
        preset.end_color = [0.0, 0.0, 1.0, 0.0];

        let mut particles = ParticleSystem::with_capacity(4);
        particles.spawn_burst(preset, 20.0, 30.0);
        particles.update(0.5);

        let mut commands = Vec::new();
        particles.append_render_commands(&Camera2D::new(100.0, 100.0), &mut commands);

        assert_eq!(commands.len(), 1);
        let command = commands[0];
        assert!((command.x - 17.0).abs() < 0.001);
        assert!((command.y - 27.0).abs() < 0.001);
        assert!((command.width - 6.0).abs() < 0.001);
        assert!((command.height - 6.0).abs() < 0.001);
        assert_eq!(command.u0, 0.25);
        assert_eq!(command.v0, 0.5);
        assert_eq!(command.u1, 0.75);
        assert_eq!(command.v1, 1.0);
        assert!((command.r - 0.5).abs() < 0.001);
        assert_eq!(command.g, 0.0);
        assert!((command.b - 0.5).abs() < 0.001);
        assert!((command.a - 0.5).abs() < 0.001);
        assert_eq!(command.texture_id, 5.0);
    }

    #[test]
    fn invalid_spawn_values_are_ignored_without_panicking() {
        let mut preset = ParticlePreset::new(1);
        preset.burst_count = 3;
        preset.lifetime_seconds = ParticleRange::constant(f32::NAN);

        let mut particles = ParticleSystem::with_capacity(4);
        assert_eq!(particles.spawn_burst(preset, f32::NAN, 0.0), 0);
        assert_eq!(particles.spawn_burst(preset, 0.0, 0.0), 0);
        assert_eq!(particles.particle_count(), 0);
    }
}

/// Private storage schema; live public storage does not implement Deserialize.
pub(crate) mod checkpoint_state {
    use super::*;
    #[derive(serde::Serialize, serde::Deserialize)]
    #[serde(remote = "ParticleSystem")]
    pub(crate) struct State {
        #[serde(with = "crate::checkpoint_codec::vector")]
        particles: Vec<Particle>,
        capacity: usize,
        rng: ParticleRng,
    }
}

mod file_admission;
