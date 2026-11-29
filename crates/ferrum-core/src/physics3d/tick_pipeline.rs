//! One fixed tick, in order. Every tick entry runs through `run_tick`:
//!
//! 1. Admission: path validation (`step_with_kinematic_paths`) and the tick
//!    begin checks. Nothing is consumed before both pass.
//! 2. Tick begin: staged inputs, statistics, events and joint state.
//! 3. Slices: a tick without paths is one slice. Prescribed paths cut the tick
//!    at their knots (`tick_slice_cuts`), and each slice runs platform
//!    obstruction, character moves, the Rapier step and character ground.
//! 4. Tick finish: interpolated motion, query updates and statistics.
use super::kinematic_paths::{KinematicPath, PathScratch};
use super::motion_time::Time;
use super::{BodyId, PhysicsError, PhysicsWorld3d};

impl PhysicsWorld3d {
    /// Advances exactly one configured timestep.
    pub fn step(&mut self) {
        let _ = self.step_checked();
    }

    /// Check tick admission before consuming any staged inputs.
    pub(crate) fn step_checked(&mut self) -> Result<(), PhysicsError> {
        self.run_tick(&[])
    }

    /// Runs one tick with prescribed paths. The paths are validated before
    /// anything is consumed; execution runs exactly the validated slices.
    pub(crate) fn step_with_kinematic_paths(
        &mut self,
        paths: &[KinematicPath],
    ) -> Result<(), PhysicsError> {
        if !paths.is_empty() {
            self.validate_kinematic_paths(paths)?;
        }
        self.run_tick(paths)
    }

    fn run_tick(&mut self, paths: &[KinematicPath]) -> Result<(), PhysicsError> {
        if paths.is_empty() {
            self.begin_fixed_step()?;
            if self.characters.is_empty() {
                self.step_with_joints();
            } else {
                self.step_slice(&[], &mut Vec::new());
            }
            self.finish_fixed_step();
            return Ok(());
        }
        let mut scratch = std::mem::take(&mut self.path_work);
        self.prepare_path_scratch(paths, &mut scratch);
        if let Err(error) = self.begin_fixed_step() {
            self.path_work = scratch;
            return Err(error);
        }
        self.step_path_slices(paths, &mut scratch);
        self.finish_fixed_step();
        std::mem::swap(&mut self.path_scratch, &mut scratch);
        self.path_work = scratch;
        Ok(())
    }

    fn begin_fixed_step(&mut self) -> Result<(), PhysicsError> {
        self.validate_rapier_step_seconds(self.backend.integration_parameters.dt)?;
        self.prepare_rapier_ratio_tick()?;
        self.apply_staged_tick_inputs();
        if !self.characters.is_empty() {
            for (_, body) in self
                .backend
                .bodies
                .iter_mut()
                .filter(|(_, body)| body.is_dynamic())
            {
                body.recompute_mass_properties_from_colliders(&self.backend.colliders);
            }
        }
        self.begin_step_motion();
        self.begin_statistics();
        self.events
            .1
            .get_mut()
            .unwrap_or_else(|p| p.into_inner())
            .clear();
        for runtime in self.joints.values_mut() {
            runtime.state = super::JointState::default();
        }
        Ok(())
    }

    fn finish_fixed_step(&mut self) {
        self.record_interpolated_step_motion();
        self.finish_interpolated_step_motion();
        self.query_updates.clear();
        self.finish_statistics();
    }

    fn step_path_slices(&mut self, paths: &[KinematicPath], scratch: &mut PathScratch) {
        let native_dt = self.backend.integration_parameters.dt;
        let mut stopped = Vec::new();
        let mut start = 0.;
        for index in 0..scratch.cuts.len() {
            let end = scratch.cuts[index];
            // Checked before tick begin by validate_kinematic_paths.
            self.backend.integration_parameters.dt = (Time::from(native_dt) * (end - start)) as f32;
            self.set_path_targets(paths, scratch, end);
            self.step_slice(paths, &mut stopped);
            self.accumulate_character_slice(scratch);
            // The stop applies to this slice. Earlier poses and contact results
            // are already committed, and the path continues from this boundary.
            scratch.record_slice_stops(&mut stopped, start);
            start = end;
        }
        self.backend.integration_parameters.dt = native_dt;
        self.publish_character_slices(scratch, native_dt);
    }

    /// One slice of a tick with characters or paths. `stopped` collects the
    /// prescribed bodies stopped in this slice.
    fn step_slice(&mut self, paths: &[KinematicPath], stopped: &mut Vec<BodyId>) {
        self.refresh_queries();
        let dt = self.backend.integration_parameters.dt;
        let mut velocity_stops = Vec::new();
        let blocked = self.stop_blocked_platform_groups(paths, dt, &mut velocity_stops);
        for &body in &blocked {
            self.record_path_stop();
            stopped.push(body);
        }
        let moves = self.begin_character_moves(dt, stopped);
        self.step_with_joints();
        for id in velocity_stops {
            self.stop_prescribed_body(id);
        }
        self.finish_character_moves(moves, dt);
    }
}
