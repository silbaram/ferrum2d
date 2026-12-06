#![cfg(feature = "dim3")]
use super::*;

#[test]
fn locked_rotation_axes_keep_their_component() {
    // Principal axes slightly off Z, as a numerically computed convex hull gives them.
    let axes = Rotation::from_rotation_x(1.0e-3);
    let inertia = AngVector::new(1.0, 9.0, 8.0);
    let inverse = AngVector::new(1.0, 1.0 / 9.0, 1.0 / 8.0);
    let angvel = AngVector::new(0.0, 0.0, 18.0);
    let dt = 1.0 / 240.0;
    let free =
        gyroscopic_corrected_angvel(angvel, axes, inertia, inverse, dt, LockedAxes::empty());
    assert!(free.x != 0.0 || free.y != 0.0, "the unlocked correction tips the spin: {free:?}");
    let planar = LockedAxes::ROTATION_LOCKED_X | LockedAxes::ROTATION_LOCKED_Y;
    let kept = gyroscopic_corrected_angvel(angvel, axes, inertia, inverse, dt, planar);
    assert_eq!((kept.x, kept.y, kept.z), (0.0, 0.0, free.z));
}
