use super::*;
use crate::physics3d::{BodyDesc, BodyKind, ColliderDesc, Shape, WorldConfig};

#[test]
fn dense_sensor_graph_path_completes_with_a_bounded_event_queue() {
    let mut w = PhysicsWorld3d::new(WorldConfig {
        gravity: [0.; 3],
        max_bodies: 121,
        max_colliders: 121,
        max_characters: 1,
        max_events: 32,
        ..Default::default()
    })
    .unwrap();
    for _ in 0..120 {
        w.create_body(
            BodyDesc {
                can_sleep: false,
                ..Default::default()
            },
            ColliderDesc {
                sensor: true,
                ..ColliderDesc::new(Shape::Sphere { radius: 0.5 })
            },
        )
        .unwrap();
    }
    let mover = w
        .create_body_without_collider(BodyDesc {
            kind: BodyKind::KinematicPosition,
            pose: Pose {
                position: [20., 0., 0.],
                ..Default::default()
            },
            ..Default::default()
        })
        .unwrap();
    w.step_checked().unwrap();
    assert!(w.backend.narrow_phase.intersection_pairs().count() > 1000);
    let target = Pose {
        position: [21., 0., 0.],
        ..Default::default()
    };
    w.step_with_kinematic_paths(&[KinematicPath {
        body: mover,
        sweep_sensors: false,
        knots: vec![(1., target)],
    }])
    .unwrap();
    assert_eq!(w.step_statistics().backend_steps, 1);
    assert_eq!(w.body_state(mover).unwrap().pose, target);
}

fn path(slot: u32, times: &[f32]) -> KinematicPath {
    KinematicPath {
        body: BodyId {
            slot,
            generation: 0,
        },
        sweep_sensors: false,
        knots: times.iter().map(|&time| (time, Pose::default())).collect(),
    }
}

#[test]
fn tick_slices_are_sorted_distinct_and_end_at_one() {
    let paths = [
        path(0, &[0.5, 1.0]),
        path(1, &[0.25, 0.5, 0.75, 1.0]),
        path(2, &[1.0]),
        path(3, &[0.125, 0.75, 1.0]),
    ];
    let (cuts, count) = tick_slice_cuts(&paths);
    assert_eq!(&cuts[..count], &[0.125, 0.25, 0.5, 0.75, 1.0]);
    let (cuts, count) = tick_slice_cuts(&[]);
    assert_eq!(&cuts[..count], &[1.0]);
}

#[test]
fn tick_slices_fit_every_distinct_interior_knot_at_the_path_limits() {
    // Every interior knot distinct: the schedule must hold all of them.
    let interior = MAX_PATH_KNOTS - 1;
    let slices = MAX_TICK_PATHS * interior + 1;
    let paths: Vec<_> = (0..MAX_TICK_PATHS)
        .map(|i| {
            let mut times: Vec<f32> = (0..interior)
                .map(|k| (i * interior + k + 1) as f32 / slices as f32)
                .collect();
            times.push(1.0);
            path(i as u32, &times)
        })
        .collect();
    let (cuts, count) = tick_slice_cuts(&paths);
    assert_eq!(count, slices);
    assert!(cuts[..count].windows(2).all(|pair| pair[0] < pair[1]));
    assert_eq!(cuts[count - 1], 1.0);
}
