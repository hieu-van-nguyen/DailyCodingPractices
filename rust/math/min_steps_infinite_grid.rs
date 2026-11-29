// This problem was asked by Google.
//
// You are in an infinite 2D grid where you can move in any of the 8
// directions:
//
// (x,y) to
//    (x+1, y),
//    (x - 1, y),
//    (x, y+1),
//    (x, y-1),
//    (x-1, y-1),
//    (x+1,y+1),
//    (x-1,y+1),
//    (x+1,y-1)
//
// You are given a sequence of points and the order in which you need to
// cover the points. Give the minimum number of steps in which you can
// achieve it. You start from the first point.
//
// Example:
//
// Input: [(0, 0), (1, 1), (1, 2)]
// Output: 2
//
// It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
// move from (1, 1) to (1, 2).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// With diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
/// max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
/// then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
/// obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
/// no steps. Each point is an [x, y] pair (otherwise `Err`); coordinate
/// differences are computed in i64, and the total uses `checked_add` so it cannot silently overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn min_steps(points: &[Vec<i32>]) -> Result<i64, String> {
    let mut total: i64 = 0;
    for point in points.iter() {
        if point.len() != 2 {
            return Err("each point must be an [x, y] pair".to_string());
        }
    }
    for i in 1..points.len() {
        let dx: i64 = ((points[i][0] as i64) - (points[i - 1][0] as i64)).abs();
        let dy: i64 = ((points[i][1] as i64) - (points[i - 1][1] as i64)).abs();
        let step: i64 = std::cmp::max(dx, dy);
        total = match total.checked_add(step) {
            Some(v) => v,
            None => return Err("arithmetic overflow".to_string()),
        };
    }
    Ok(total)
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![0, 0], vec![1, 1], vec![1, 2]],
        vec![],
        vec![vec![3, 4]],
        vec![vec![0, 0], vec![0, 0]],                          // repeated point costs nothing
        vec![vec![0, 0], vec![3, 3]],                          // pure diagonal
        vec![vec![0, 0], vec![5, 2]],                          // diagonal then straight
        vec![vec![0, 0], vec![-4, 7]],                         // negative coordinates
        vec![vec![0, 0], vec![2, 1], vec![-1, -3], vec![0, 0]], // revisiting the start
    ];
    let expecteds: Vec<i64> = vec![2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3];

    for i in 0..inputs.len() {
        let result: i64 = min_steps(&inputs[i]).unwrap();
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!("points={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
