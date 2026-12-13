pub const DEFAULT_SPRITE_RENDER_LAYER: i32 = 1_000;

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Sprite {
    pub texture_id: u32,
    pub width: f32,
    pub height: f32,
    pub u0: f32,
    pub v0: f32,
    pub u1: f32,
    pub v1: f32,
    pub r: f32,
    pub g: f32,
    pub b: f32,
    pub a: f32,
    pub rotation_radians: f32,
    pub render_layer: i32,
    /// Normalized visual pivot; the entity transform remains the collider anchor.
    pub origin_x: f32,
    pub origin_y: f32,
    /// Ordering within the same render layer.
    pub sort_order: f32,
    /// Data Scene opt-in: floor/elevation/foot depth inside the render layer.
    pub depth_sort: bool,
    /// Ground geometry is compressed with the view; upright images retain their dimensions.
    pub project_ground: bool,
    /// Hidden sprites keep their entity, physics and playback; only drawing (and its ground shadow) stops.
    pub visible: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct SpriteFrame {
    pub u0: f32,
    pub v0: f32,
    pub u1: f32,
    pub v1: f32,
}

impl SpriteFrame {
    pub const FULL: Self = Self {
        u0: 0.0,
        v0: 0.0,
        u1: 1.0,
        v1: 1.0,
    };

    pub fn from_values(u0: f32, v0: f32, u1: f32, v1: f32) -> Option<Self> {
        if u0.is_finite()
            && v0.is_finite()
            && u1.is_finite()
            && v1.is_finite()
            && (0.0..=1.0).contains(&u0)
            && (0.0..=1.0).contains(&v0)
            && (0.0..=1.0).contains(&u1)
            && (0.0..=1.0).contains(&v1)
            && u1 > u0
            && v1 > v0
        {
            Some(Self { u0, v0, u1, v1 })
        } else {
            None
        }
    }

    pub fn uv(self) -> (f32, f32, f32, f32) {
        (self.u0, self.v0, self.u1, self.v1)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct SpriteAnimation {
    pub columns: u32,
    pub rows: u32,
    pub idle: SpriteAnimationState,
    pub moving: SpriteAnimationState,
    pub idle_frames: Option<SpriteAnimationFrameSequence>,
    pub moving_frames: Option<SpriteAnimationFrameSequence>,
    pub current_state: SpriteAnimationKind,
    pub current_frame: u32,
    pub elapsed_seconds: f32,
}

pub const MAX_SPRITE_ANIMATION_FRAMES: usize = 32;

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize)]
pub struct SpriteAnimationFrameSequence {
    #[serde(with = "crate::checkpoint_codec::array")]
    frames: [SpriteFrame; MAX_SPRITE_ANIMATION_FRAMES],
    frame_count: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct SpriteAnimationState {
    pub row: u32,
    pub frame_count: u32,
    pub frames_per_second: f32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum SpriteAnimationKind {
    Idle,
    Moving,
}

impl SpriteAnimation {
    pub fn new(
        columns: u32,
        rows: u32,
        idle: SpriteAnimationState,
        moving: SpriteAnimationState,
    ) -> Option<Self> {
        if columns <= 1 || rows == 0 || !idle.is_valid(columns, rows) {
            return None;
        }

        Some(Self {
            columns,
            rows,
            idle,
            moving: if moving.is_valid(columns, rows) {
                moving
            } else {
                idle
            },
            idle_frames: None,
            moving_frames: None,
            current_state: SpriteAnimationKind::Idle,
            current_frame: 0,
            elapsed_seconds: 0.0,
        })
    }

    pub fn horizontal(frame_count: u32, frames_per_second: f32) -> Option<Self> {
        let state = SpriteAnimationState {
            row: 0,
            frame_count,
            frames_per_second,
        };
        Self::new(frame_count, 1, state, state)
    }

    pub fn atlas(
        idle_frames: &[SpriteFrame],
        idle_frames_per_second: f32,
        moving_frames: &[SpriteFrame],
        moving_frames_per_second: f32,
    ) -> Option<Self> {
        let idle_sequence = SpriteAnimationFrameSequence::from_frames(idle_frames)?;
        let moving_sequence =
            SpriteAnimationFrameSequence::from_frames(moving_frames).unwrap_or(idle_sequence);
        let idle = SpriteAnimationState {
            row: 0,
            frame_count: idle_sequence.frame_count,
            frames_per_second: idle_frames_per_second,
        };
        let moving = SpriteAnimationState {
            row: 0,
            frame_count: moving_sequence.frame_count,
            frames_per_second: moving_frames_per_second,
        };
        if !idle.is_timed() {
            return None;
        }

        Some(Self {
            columns: idle_sequence.frame_count.max(moving_sequence.frame_count),
            rows: 1,
            idle,
            moving: if moving.is_timed() { moving } else { idle },
            idle_frames: Some(idle_sequence),
            moving_frames: Some(if moving.is_timed() {
                moving_sequence
            } else {
                idle_sequence
            }),
            current_state: SpriteAnimationKind::Idle,
            current_frame: 0,
            elapsed_seconds: 0.0,
        })
    }

    pub fn advance(&mut self, delta: f32, is_moving: bool) {
        let next_state = if is_moving {
            SpriteAnimationKind::Moving
        } else {
            SpriteAnimationKind::Idle
        };
        if self.current_state != next_state {
            self.current_state = next_state;
            self.current_frame = 0;
            self.elapsed_seconds = 0.0;
        }

        if delta <= 0.0 || !delta.is_finite() {
            return;
        }

        let state = self.active_state();
        let previous_elapsed = self.elapsed_seconds;
        self.elapsed_seconds += delta;
        let frame_duration = 1.0 / state.frames_per_second;
        if self.elapsed_seconds < frame_duration {
            return;
        }
        const MAX_FRAME_ADVANCES: u32 = 4096;
        // Keep the original f32 operations for ordinary progress. The generous
        // preflight margin also preserves <=4096-step cases whose iterative f32
        // subtraction does not exactly match a mathematical quotient.
        if self.elapsed_seconds == f32::INFINITY
            || f64::from(self.elapsed_seconds)
                > f64::from(frame_duration) * f64::from(MAX_FRAME_ADVANCES * 2)
        {
            let elapsed = if self.elapsed_seconds.is_finite() {
                f64::from(self.elapsed_seconds)
            } else {
                f64::from(previous_elapsed) + f64::from(delta)
            };
            self.skip_frames(state, frame_duration, elapsed);
            return;
        }
        let mut advances = 0;
        while self.elapsed_seconds >= frame_duration {
            if advances == MAX_FRAME_ADVANCES {
                self.skip_frames(state, frame_duration, f64::from(self.elapsed_seconds));
                return;
            }
            let remaining = self.elapsed_seconds - frame_duration;
            if remaining == self.elapsed_seconds {
                self.skip_frames(state, frame_duration, f64::from(self.elapsed_seconds));
                return;
            }
            self.elapsed_seconds = remaining;
            self.current_frame = (self.current_frame + 1) % state.frame_count;
            advances += 1;
        }
    }

    /// Bounded phase policy for excessive progress, f32 overflow or subtraction
    /// stagnation. Valid constructor states have positive finite FPS/count and
    /// finite nonnegative elapsed; no loop or allocation depends on the quotient.
    #[cold]
    fn skip_frames(&mut self, state: SpriteAnimationState, frame_duration: f32, elapsed: f64) {
        // Preserve the original rounded f32 period whenever it is representable.
        // Tiny positive FPS may make that reciprocal infinite; only then use the
        // finite wider reciprocal to decide whether any whole frame has elapsed.
        let period = if frame_duration.is_finite() {
            f64::from(frame_duration)
        } else {
            1.0 / f64::from(state.frames_per_second)
        };
        let count = u64::from(state.frame_count);
        let phase = elapsed % (period * f64::from(state.frame_count));
        let advanced = (phase / period).floor() as u64;
        self.current_frame = ((u64::from(self.current_frame) + advanced) % count) as u32;
        let remaining = (phase % period) as f32;
        if frame_duration.is_finite() && remaining >= frame_duration {
            // A wide remainder just below the period can round up when stored.
            self.current_frame = ((u64::from(self.current_frame) + 1) % count) as u32;
            self.elapsed_seconds = 0.0;
        } else {
            // When even the period exceeds f32::MAX, a finite overflow remainder
            // may not fit this unchanged f32 field. Saturate only that fallback.
            self.elapsed_seconds = remaining.min(f32::MAX);
        }
    }

    pub fn uv(&self) -> (f32, f32, f32, f32) {
        let state = self.active_state();
        if let Some(sequence) = self.active_frame_sequence() {
            return sequence.frame(self.current_frame).uv();
        }

        let frame_width = 1.0 / self.columns as f32;
        let frame_height = 1.0 / self.rows as f32;
        let u0 = self.current_frame as f32 * frame_width;
        let v0 = state.row as f32 * frame_height;
        (u0, v0, u0 + frame_width, v0 + frame_height)
    }

    fn active_state(&self) -> SpriteAnimationState {
        match self.current_state {
            SpriteAnimationKind::Idle => self.idle,
            SpriteAnimationKind::Moving => self.moving,
        }
    }

    fn active_frame_sequence(&self) -> Option<&SpriteAnimationFrameSequence> {
        match self.current_state {
            SpriteAnimationKind::Idle => self.idle_frames.as_ref(),
            SpriteAnimationKind::Moving => self.moving_frames.as_ref(),
        }
    }
}

impl SpriteAnimationFrameSequence {
    pub fn from_frames(frames: &[SpriteFrame]) -> Option<Self> {
        if frames.is_empty() || frames.len() > MAX_SPRITE_ANIMATION_FRAMES {
            return None;
        }

        let mut sequence = Self {
            frames: [SpriteFrame::FULL; MAX_SPRITE_ANIMATION_FRAMES],
            frame_count: frames.len() as u32,
        };
        for (index, frame) in frames.iter().copied().enumerate() {
            sequence.frames[index] = frame;
        }
        Some(sequence)
    }

    pub fn frame_count(&self) -> u32 {
        self.frame_count
    }

    pub fn first_frame(&self) -> SpriteFrame {
        self.frames[0]
    }

    fn frame(&self, index: u32) -> SpriteFrame {
        let resolved = (index % self.frame_count) as usize;
        self.frames[resolved]
    }
}

impl SpriteAnimationState {
    pub fn is_valid(&self, columns: u32, rows: u32) -> bool {
        self.row < rows && self.frame_count > 0 && self.frame_count <= columns && self.is_timed()
    }

    pub fn is_timed(&self) -> bool {
        self.frames_per_second.is_finite() && self.frames_per_second > 0.0
    }
}

// Keep the private nonempty, bounded frame-count invariant for public Serde users.
impl<'de> serde::Deserialize<'de> for SpriteAnimationFrameSequence {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        #[derive(serde::Deserialize)]
        struct Saved {
            #[serde(with = "crate::checkpoint_codec::array")]
            frames: [SpriteFrame; MAX_SPRITE_ANIMATION_FRAMES],
            frame_count: u32,
        }
        let saved = Saved::deserialize(deserializer)?;
        if saved.frame_count == 0 || saved.frame_count as usize > MAX_SPRITE_ANIMATION_FRAMES {
            return Err(serde::de::Error::custom("invalid sprite frame count"));
        }
        Ok(Self {
            frames: saved.frames,
            frame_count: saved.frame_count,
        })
    }
}

// Cold external-file guard. This does not change public Serde or tick behavior.
impl SpriteAnimationFrameSequence {
    pub(crate) fn saved_payload_valid(&self) -> bool {
        self.frame_count > 0
            && self.frame_count as usize <= MAX_SPRITE_ANIMATION_FRAMES
            && self
                .frames
                .iter()
                .all(|f| [f.u0, f.v0, f.u1, f.v1].iter().all(|x| x.is_finite()))
    }
}

#[cfg(test)]
mod advance_tests;
