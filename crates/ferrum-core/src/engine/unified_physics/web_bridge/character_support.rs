//! Read-only spatial capsule and authored terrain observations.
use super::{entity, validate_handles, Engine, Space, UnifiedPhysicsError};
use crate::engine::unified_physics::UnifiedTerrainSource;
use std::collections::BTreeMap;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
impl Engine {
    pub fn unified_physics_character_support_version(&self) -> u32 {
        1
    }

    /// Owned f32 rows: capsule foot Y, support kind, floor ID, surface Y under the foot.
    pub fn query_unified_physics_character_support(
        &self,
        handles: &[u32],
    ) -> Result<Vec<f32>, String> {
        validate_handles(handles)?;
        let runtime = self
            .unified_physics
            .as_ref()
            .ok_or_else(|| UnifiedPhysicsError::NotConfigured.to_string())?;
        if runtime.physics.config().space != Space::Spatial {
            return Err("Character support requires a spatial physics world".into());
        }
        let scene = &self.spatial_scene;
        let current = runtime
            .terrain
            .revision
            .is_some_and(|(_, revision)| revision == scene.revision);
        let mut surfaces = None;
        let mut output = Vec::with_capacity(handles.len() / 2 * 4);
        for handle in handles.chunks_exact(2) {
            let id = self
                .unified_body_id(entity(handle))
                .map_err(|e| e.to_string())?;
            let foot = runtime
                .physics
                .character_foot(id)
                .map_err(|e| e.to_string())?;
            let ground = runtime
                .physics
                .character_state(id)
                .map_err(|e| e.to_string())?
                .ground;
            let mut row = [foot[1], if ground.is_some() { 1. } else { 0. }, -1., 0.];
            if let Some(UnifiedTerrainSource::SpatialSurface { id }) = ground
                .and_then(|g| runtime.terrain.source(g.collider))
                .filter(|_| current)
            {
                // Index once per batch. No saved terrain registry or borrowed output is needed.
                let index = surfaces.get_or_insert_with(|| {
                    scene
                        .surfaces
                        .iter()
                        .map(|s| (s.id, s))
                        .collect::<BTreeMap<_, _>>()
                });
                if let Some(s) = index.get(&id) {
                    let [x, y, width, depth] = s.bounds;
                    let t = if s.ramp_x {
                        (foot[0] - x) / width
                    } else {
                        (-foot[2] - y) / depth
                    }
                    .clamp(0., 1.);
                    row = [
                        foot[1],
                        2.,
                        s.floor as f32,
                        s.heights[0] + t * (s.heights[1] - s.heights[0]),
                    ];
                }
            }
            output.extend_from_slice(&row);
        }
        Ok(output)
    }
}
