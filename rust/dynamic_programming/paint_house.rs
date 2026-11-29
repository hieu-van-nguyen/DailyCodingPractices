// This problem was asked by Facebook.
//
// A builder is looking to build a row of N houses that can be of K different
// colors. He has a goal of minimizing cost while ensuring that no two
// neighboring houses are of the same color.
//
// Given an N by K matrix where the nth row and kth column represents the cost
// to build the nth house with kth color, return the minimum cost which
// achieves this goal.
//
// Design note: if N > 1 and K == 1, there is no valid coloring (every house
// would be forced to share the one available color with its neighbor), so
// this implementation returns an Err rather than returning a bogus number.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Row-by-row DP. For each house, the best cost to paint it color c is
/// costs[i][c] plus the best previous-row cost among colors != c. Rather
/// than scanning all K previous colors for every color (O(K^2) per row),
/// we only need the previous row's smallest cost and, for the one color
/// that achieves it, the second-smallest -- both computable in O(K) per
/// row.
///
/// No houses gives 0. Returns Err when N > 1 and K == 1 (no valid
/// coloring) or when there are houses but no colors (the Python original fails the same way on an empty
/// minimum). Totals are accumulated in an i64.
///
/// Time Complexity: O(N * K)
/// Space Complexity: O(K) (rolling previous-row costs)
pub fn paint_house(costs: &[Vec<i32>]) -> Result<i64, String> {
    if costs.is_empty() {
        return Ok(0);
    }

    let n: usize = costs.len();
    let k: usize = costs[0].len();

    if n > 1 && k == 1 {
        return Err("no valid coloring: N > 1 houses but only 1 color available".to_string());
    }
    if k == 0 {
        return Err("no colors available".to_string());
    }

    let mut prev: Vec<i64> = vec![0; k];
    for c in 0..k {
        prev[c] = costs[0][c] as i64;
    }

    for i in 1..n {
        let mut min1_idx: usize = 0;
        for j in 1..k {
            if prev[j] < prev[min1_idx] {
                min1_idx = j;
            }
        }
        let min1: i64 = prev[min1_idx];
        let mut min2: i64 = i64::MAX;
        for j in 0..k {
            if j != min1_idx {
                min2 = std::cmp::min(min2, prev[j]);
            }
        }

        let mut curr: Vec<i64> = vec![0; k];
        for color in 0..k {
            let base: i64 = if color == min1_idx { min2 } else { min1 };
            curr[color] = costs[i][color] as i64 + base;
        }
        prev = curr;
    }

    let mut best: i64 = prev[0];
    for &v in prev.iter() {
        best = std::cmp::min(best, v);
    }
    Ok(best)
}

/// Independent oracle: exhaustive search over every valid coloring.
fn brute_force(costs: &[Vec<i32>], house: usize, last_color: i64) -> i64 {
    if house == costs.len() {
        return 0;
    }
    let mut best: i64 = i64::MAX;
    for c in 0..costs[house].len() {
        if (c as i64) != last_color {
            best = std::cmp::min(best, costs[house][c] as i64 + brute_force(costs, house + 1, c as i64));
        }
    }
    best
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
    }
}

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
        vec![vec![17, 2, 17], vec![16, 16, 5], vec![14, 3, 19]], // 2 + 5 + 3
        vec![vec![5]],                                           // single house, single color
        vec![],                                                  // no houses
        vec![vec![1, 2], vec![2, 1], vec![1, 2]],                // 1 + 1 + 1 (alternate colors)
        vec![vec![7, 3], vec![2, 6]],                            // 3 + 2
    ];
    let expected: Vec<i64> = vec![10, 5, 0, 3, 5];
    for i in 0..inputs.len() {
        let result: i64 = paint_house(&inputs[i]).unwrap();
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("{:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    // N > 1, K == 1: no valid coloring exists.
    let mut raised: bool = paint_house(&vec![vec![5], vec![5]]).is_err();
    t.check(6, raised, "error returned for N>1, K=1");

    // Extra: houses but no colors.
    let no_colors: Vec<Vec<i32>> = vec![vec![], vec![]];
    raised = paint_house(&no_colors).is_err();
    t.check(7, raised, "error returned for houses with zero colors");

    // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
    let mut rng = Rng(17);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let n: usize = 1 + rng.next_int(6) as usize;
        let k: usize = 2 + rng.next_int(3) as usize;
        let mut costs: Vec<Vec<i32>> = vec![vec![0; k]; n];
        for row in costs.iter_mut() {
            for c in 0..k {
                row[c] = rng.next_int(20) as i32;
            }
        }
        if paint_house(&costs).unwrap() != brute_force(&costs, 0, -1) {
            bad += 1;
        }
    }
    t.check(8, bad == 0, &format!("500 seeded random matrices match exhaustive search | Bad: {}", bad));

    let huge: Vec<Vec<i32>> = vec![vec![i32::MAX; 2]; 4];
    t.check(
        9,
        paint_house(&huge).unwrap() == 4i64 * (i32::MAX as i64),
        "totals beyond the int range are summed as i64",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
