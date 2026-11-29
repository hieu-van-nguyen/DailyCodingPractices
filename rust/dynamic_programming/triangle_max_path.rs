// This problem was asked by Google.
//
// You are given an array of arrays of integers, where each array
// corresponds to a row in a triangle of numbers. For example,
// [[1], [2, 3], [1, 5, 1]] represents the triangle:
//
//   1
//  2 3
// 1 5 1
//
// We define a path in the triangle to start at the top and go down one row
// at a time to an adjacent value, eventually ending with an entry on the
// bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
// of the entries.
//
// Write a program that returns the weight of the maximum weight path

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so the best weight
/// starting at (row, j) is its value plus the larger of the two best weights below. Fold the triangle upward
/// one row at a time, keeping only one row of running bests; the single value left at the top is the answer.
/// Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is expected to
/// hold r + 1 entries (a shorter row returns `Err`, where Java raised ArrayIndexOutOfBoundsException). Sums
/// use i64 (an overflow beyond the i64 range is not detected).
///
/// Time Complexity: O(n) for n total entries
/// Space Complexity: O(r) for r rows
pub fn max_path_weight(triangle: &[Vec<i32>]) -> Result<i64, String> {
    if triangle.is_empty() {
        return Ok(0);
    }
    let last: &Vec<i32> = &triangle[triangle.len() - 1];
    let mut best: Vec<i64> = Vec::with_capacity(last.len());
    for j in 0..last.len() {
        best.push(last[j] as i64);
    }
    let mut r: usize = triangle.len() - 1;
    while r > 0 {
        r -= 1;
        let row: &Vec<i32> = &triangle[r];
        if best.len() < row.len() + 1 {
            return Err("row is longer than the row below it allows".to_string());
        }
        let mut next: Vec<i64> = Vec::with_capacity(row.len());
        for j in 0..row.len() {
            let larger = if best[j] > best[j + 1] { best[j] } else { best[j + 1] };
            next.push(row[j] as i64 + larger);
        }
        best = next;
    }
    if best.is_empty() {
        return Err("the top row is empty".to_string());
    }
    Ok(best[0])
}

/// Independent oracle: enumerate every top-to-bottom path.
pub fn max_path_weight_brute_force(triangle: &[Vec<i32>]) -> i64 {
    if triangle.is_empty() {
        return 0;
    }
    walk(triangle, 0, 0)
}

fn walk(triangle: &[Vec<i32>], row: usize, col: usize) -> i64 {
    let value: i64 = triangle[row][col] as i64;
    if row == triangle.len() - 1 {
        return value;
    }
    let left = walk(triangle, row + 1, col);
    let right = walk(triangle, row + 1, col + 1);
    value + if left > right { left } else { right }
}

// --- Test Suite ---

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let triangles: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![1], vec![2, 3], vec![1, 5, 1]], // 1 -> 3 -> 5
        vec![],
        vec![vec![7]],
        vec![vec![-1], vec![-2, -3]], // all negative: least bad path
        vec![vec![3], vec![7, 4], vec![2, 4, 6], vec![8, 5, 9, 3]], // 3 + 7 + 4 + 9
        vec![vec![1], vec![1, 1], vec![1, 1, 1]],
        vec![vec![5], vec![-10, 1], vec![-10, -10, 2]], // 5 + 1 + 2, greedy right works here
        vec![vec![1], vec![10, 2], vec![1, 1, 100]], // greedy would take 10; the right branch wins via 100
    ];
    let expecteds: Vec<i64> = vec![9, 0, 7, -3, 23, 3, 8, 103];
    let mut number: u32 = 0;
    for i in 0..triangles.len() {
        number += 1;
        let snapshot: Vec<Vec<i32>> = triangles[i].clone();
        let result: i64 = max_path_weight(&triangles[i]).unwrap();
        let ok = result == expecteds[i] && triangles[i] == snapshot;
        t.check(
            number,
            ok,
            &format!(
                "{:?} | Expected: {}, Got: {}",
                triangles[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut rng = Rng::new(31);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..300 {
        let rows = rng.next_int(8);
        let mut triangle: Vec<Vec<i32>> = Vec::new();
        for r in 0..rows {
            let mut row: Vec<i32> = Vec::new();
            for _c in 0..=r {
                row.push(rng.next_int(19) as i32 - 9);
            }
            triangle.push(row);
        }
        if max_path_weight(&triangle).unwrap() != max_path_weight_brute_force(&triangle) {
            bad.push(format!("{:?}", triangle));
        }
    }
    let shown: &[String] = &bad[..bad.len().min(1)];
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "300 seeded random triangles match the path-enumeration oracle | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
