use super::*;

#[test]
fn post_step_failures_stay_diagnostics_and_never_fail_the_frame() {
    // The frame loop retries or rolls back a tick only for `frame_step_failure`.
    // A failure after the native step committed must not set it, or the tick
    // would run twice.
    let mut after = PendingPhysicsError::default();
    after.record_after_step(UnifiedPhysicsError::StaleEntity);
    assert_eq!(after.frame_step_failure, None);
    assert_eq!(after.get(), Some(UnifiedPhysicsError::StaleEntity));

    let mut skipped = PendingPhysicsError::default();
    skipped.record_step(UnifiedPhysicsError::ClockMismatch);
    assert_eq!(
        skipped.frame_step_failure,
        Some(UnifiedPhysicsError::ClockMismatch)
    );
    assert_eq!(skipped.saved, Some(UnifiedPhysicsError::ClockMismatch));

    let mut rejected = PendingPhysicsError::default();
    rejected.reject_preflight(UnifiedPhysicsError::ClockMismatch);
    assert_eq!(
        rejected.frame_step_failure,
        Some(UnifiedPhysicsError::ClockMismatch)
    );
    assert_eq!(
        rejected.saved, None,
        "a rejected attempt is not checkpointed"
    );
}
