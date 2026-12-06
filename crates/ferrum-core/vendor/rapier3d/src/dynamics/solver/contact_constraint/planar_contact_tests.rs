//! Ferrum2D tests for planar contacts: the friction tangents' linear coupling and the
//! scalar fallback of the two-point block solve. See FERRUM-PATCHES.md.
use super::{linear_tangent_coupling, solve_tangent_mass};
#[cfg(feature = "block-solver")]
use super::{ContactConstraintNormalPart, ContactConstraintNormalPartSlim};
#[cfg(feature = "block-solver")]
use crate::dynamics::solver::SolverVel;
#[cfg(feature = "block-solver")]
use crate::math::Vector;
use crate::math::{Real, SimdReal};
use simba::simd::SimdValue;

type V3 = na::Vector3<Real>;

fn tangents(angle: Real) -> (V3, V3) {
    let (s, c) = angle.sin_cos();
    // Both lie in XZ, turned about the Y normal.
    (V3::new(c, 0.0, s), V3::new(-s, 0.0, c))
}

fn coupling(imsum: V3, t0: V3, t1: V3) -> Real {
    let simd = |v: V3| v.map(SimdReal::splat);
    linear_tangent_coupling(simd(imsum), simd(t0), simd(t1)).extract(0)
}

#[test]
fn linear_coupling_vanishes_without_a_locked_translation() {
    for mass in [0.0, 1.0e-6, 0.37, 2.0] {
        for angle in [0.0, 0.3, 1.1, -2.4] {
            let (t0, t1) = tangents(angle);
            let tilted = (V3::new(0.2, 0.9, -0.1).normalize(), t1);
            for (a, b) in [(t0, t1), tilted] {
                assert_eq!(coupling(V3::repeat(mass), a, b).to_bits(), 0.0_f32.to_bits());
            }
        }
    }
}

#[test]
fn planar_inverse_mass_couples_turned_tangents_into_a_rank_one_mass() {
    let mass = 0.25;
    let imsum = V3::new(mass, mass, 0.0);
    for angle in [0.3, 0.9, -1.2, 2.0] {
        let (t0, t1) = tangents(angle);
        let k11 = t0.dot(&imsum.component_mul(&t0));
        let k22 = t1.dot(&imsum.component_mul(&t1));
        let k12 = coupling(imsum, t0, t1);
        assert!((k12 + mass * angle.sin() * angle.cos()).abs() < 1.0e-6);
        assert!((k11 * k22 - k12 * k12).abs() <= 1.0e-6 * (k11 + k22) * (k11 + k22));

        // A unit X slip needs an X impulse of 1/mass and nothing along the locked Z.
        let delta = solve_tangent_mass(k11, k22, k12, t0.x, t1.x);
        let impulse = t0 * delta[0] + t1 * delta[1];
        assert!((impulse.x * mass - 1.0).abs() < 1.0e-4, "{angle}: {impulse:?}");
        assert!(impulse.z.abs() < 1.0e-4, "{angle}: {impulse:?}");
    }
}

#[cfg(feature = "block-solver")]
fn velocities() -> (SolverVel<Real>, SolverVel<Real>) {
    let mut first = SolverVel::zero();
    first.linear = Vector::new(0.4, -1.3, 0.2);
    first.angular = Vector::new(0.1, -0.2, 0.7);
    let mut second = SolverVel::zero();
    second.linear = Vector::new(-0.1, 0.6, 0.05);
    second.angular = Vector::new(-0.3, 0.05, 0.2);
    (first, second)
}

#[cfg(feature = "block-solver")]
fn part(seed: Real) -> ContactConstraintNormalPart<Real> {
    let mut part = ContactConstraintNormalPart::zero();
    part.torque_dir1 = Vector::new(0.3 * seed, -0.2, 0.9 * seed);
    part.torque_dir2 = Vector::new(-0.4, 0.1 * seed, -0.6);
    part.ii_torque_dir1 = part.torque_dir1 * 0.7;
    part.ii_torque_dir2 = part.torque_dir2 * 1.3;
    part.rhs = -0.8 * seed;
    part.rhs_wo_bias = part.rhs;
    part.impulse = 0.3 * seed;
    part.r = 0.6 / seed;
    part.cfm_factor = 0.9;
    // The coupling term that the degraded upstream path would use; no block flag.
    part.r_mat_elts = [0.45, 0.0];
    part
}

/// A pair without the block flag (every spatial contact) must match two scalar solves bit for
/// bit, so enabling the block solver changes nothing for it.
#[cfg(feature = "block-solver")]
#[test]
fn unflagged_pairs_take_the_scalar_solve_bit_for_bit() {
    let dir = Vector::new(0.0, 1.0, 0.0);
    let (im1, im2) = (Vector::new(0.5, 0.5, 0.5), Vector::new(0.25, 0.25, 0.25));
    for seeds in [(1.0, 1.7), (0.4, 2.3), (2.1, 0.9)] {
        let (mut a, mut b) = (part(seeds.0), part(seeds.1));
        let (mut v1, mut v2) = velocities();
        ContactConstraintNormalPart::solve_pair(
            &mut a, &mut b, &dir, &im1, &im2, &mut v1, &mut v2,
        );

        let (mut sa, mut sb) = (part(seeds.0), part(seeds.1));
        let (mut s1, mut s2) = velocities();
        sa.solve(&dir, &im1, &im2, &mut s1, &mut s2);
        sb.solve(&dir, &im1, &im2, &mut s1, &mut s2);
        assert_eq!(
            (a.impulse.to_bits(), b.impulse.to_bits()),
            (sa.impulse.to_bits(), sb.impulse.to_bits())
        );
        assert_eq!(
            (v1.linear, v1.angular, v2.linear, v2.angular),
            (s1.linear, s1.angular, s2.linear, s2.angular)
        );

        let slim = |p: &ContactConstraintNormalPart<Real>| ContactConstraintNormalPartSlim {
            report_point: p.report_point,
            report_approach_speed: p.report_approach_speed,
            torque_dir1: p.torque_dir1,
            torque_dir2: p.torque_dir2,
            ii_torque_dir1: p.ii_torque_dir1,
            ii_torque_dir2: p.ii_torque_dir2,
            rhs: p.rhs,
            rhs_wo_bias: p.rhs_wo_bias,
            impulse: p.impulse,
            impulse_accumulator: p.impulse_accumulator,
            r: p.r,
            cfm_factor: p.cfm_factor,
            r_mat_elts: p.r_mat_elts,
        };
        let (mut a, mut b) = (slim(&part(seeds.0)), slim(&part(seeds.1)));
        let (mut v1, mut v2) = velocities();
        ContactConstraintNormalPartSlim::solve_pair(
            &mut a, &mut b, &dir, &im1, &im2, &mut v1, &mut v2,
        );
        let (mut sa, mut sb) = (slim(&part(seeds.0)), slim(&part(seeds.1)));
        let (mut s1, mut s2) = velocities();
        sa.solve(&dir, &im1, &im2, &mut s1, &mut s2);
        sb.solve(&dir, &im1, &im2, &mut s1, &mut s2);
        assert_eq!(
            (a.impulse.to_bits(), b.impulse.to_bits()),
            (sa.impulse.to_bits(), sb.impulse.to_bits())
        );
        assert_eq!(
            (v1.linear, v1.angular, v2.linear, v2.angular),
            (s1.linear, s1.angular, s2.linear, s2.angular)
        );
    }
}
