//! Shared rules for which colliders a contact query may touch.
//!
//! A query site combines these named rules instead of spelling out the
//! conditions itself:
//!
//! - [`solid_target`]: the target collider is enabled, not a sensor and in a
//!   group the source collides with.
//! - [`ContactPolicies::allows`]: the body pair policy (planar collision spans)
//!   and the one-way rule permit the source shape at its pose.
//! - [`body_enabled`]: the target's parent body, if any, is enabled (and fixed
//!   when only fixed bodies count).
//! - [`ContactSource::query_filter`]: the Rapier filter for a solid query from
//!   the source (sensors excluded, its groups, its own body excluded).
//!
//! The pair and one-way rules themselves stay in `contact_policy.rs` and
//! `one_way.rs`. Sites differ on purpose, e.g. some read colliders whose body
//! state Rapier has not refreshed yet and so also require [`body_enabled`].
use super::contact_policy::ContactPolicies;
use super::queries::QueryFilter;
use super::BodyId;
use rapier3d::prelude as rp;

/// The shape that asks a contact query: its body, groups and pose.
#[derive(Clone, Copy)]
pub(super) struct ContactSource<'a> {
    pub body: Option<rp::RigidBodyHandle>,
    pub groups: rp::InteractionGroups,
    pub shape: &'a dyn rp::Shape,
    pub pose: &'a rp::Pose,
}

impl<'a> ContactSource<'a> {
    /// A collider asking from its current pose.
    pub(super) fn of_collider(collider: &'a rp::Collider) -> Self {
        Self {
            body: collider.parent(),
            groups: collider.collision_groups(),
            shape: collider.shape(),
            pose: collider.position(),
        }
    }

    /// Rapier filter for a solid query from this source: sensors excluded,
    /// the source groups, the source body excluded, plus `extra` flags and
    /// `allows` for the remaining rules.
    pub(super) fn query_filter<'f>(
        &self,
        extra: rp::QueryFilterFlags,
        allows: &'f dyn Fn(rp::ColliderHandle, &rp::Collider) -> bool,
    ) -> rp::QueryFilter<'f> {
        rp::QueryFilter {
            flags: extra | rp::QueryFilterFlags::EXCLUDE_SENSORS,
            groups: Some(self.groups),
            exclude_rigid_body: self.body,
            predicate: Some(allows),
            ..rp::QueryFilter::default()
        }
    }
}

/// The target collider is enabled, not a sensor and in a group `groups`
/// collides with.
pub(super) fn solid_target(groups: rp::InteractionGroups, target: &rp::Collider) -> bool {
    target.is_enabled() && !target.is_sensor() && groups.test(target.collision_groups())
}

/// The target's parent body, if it has one, is enabled; with `fixed_only` it
/// must also be fixed. A collider without a body passes.
pub(super) fn body_enabled(
    bodies: &rp::RigidBodySet,
    target: &rp::Collider,
    fixed_only: bool,
) -> bool {
    target.parent().is_none_or(|parent| {
        bodies
            .get(parent)
            .is_some_and(|body| body.is_enabled() && (!fixed_only || body.is_fixed()))
    })
}

impl ContactPolicies {
    /// The body pair policy and the one-way rule permit `source` to touch
    /// `target` at the target's current pose.
    pub(super) fn allows(
        &self,
        source: &ContactSource<'_>,
        handle: rp::ColliderHandle,
        target: &rp::Collider,
    ) -> bool {
        self.pair_allows(source.body, target.parent())
            && self.one_way_allows(handle, target, source.shape, source.pose)
    }
}

impl QueryFilter {
    /// Public-query filter for a solid sweep from `collider`: its category,
    /// its mask limited to `solid_mask`, and its own body excluded.
    pub(super) fn solid_from(collider: &rp::Collider, solid_mask: u32, body: BodyId) -> Self {
        let groups = collider.collision_groups();
        Self {
            category: groups.memberships.bits(),
            mask: groups.filter.bits() & solid_mask,
            exclude_body: Some(body),
            ..Self::default()
        }
    }
}
