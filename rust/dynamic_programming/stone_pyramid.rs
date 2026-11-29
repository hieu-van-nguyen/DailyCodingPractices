// This problem was asked by Uber.
//
// You have N stones in a row, and would like to create from them a pyramid.
// This pyramid should be constructed such that the height of each stone
// increases by one until reaching the tallest stone, after which the heights
// decrease by one. In addition, the start and end stones of the pyramid
// should each be one stone high.
//
// You can change the height of any stone by paying a cost of 1 unit to lower
// its height by 1, as many times as necessary. Given this information,
// determine the lowest cost method to produce this pyramid.
//
// For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
// to pay 2 to create [0, 1, 2, 3, 2, 1].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Reading of the prompt that matches its example: the finished pyramid is a run of consecutive stones with
/// heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone outside the run is lowered
/// to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so the stone at distance j
/// from the peak needs height at least H - j. The pyramid of peak height H uses exactly H^2 units of height, so
/// the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
///
/// Two sweeps find it. `rise[i]` is the tallest ascending staircase 1, 2, ... that can end at stone i:
/// rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). `fall[i]` is the same from the
/// right. A pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
/// min(rise[i], fall[i]).
///
/// Stone heights must be non-negative (`Err` otherwise; a `None` slice is rejected too). With no positive
/// stone nothing needs paying: the answer is 0. The cost is returned as an i64, so sums of many tall stones
/// cannot overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn min_pyramid_cost(stones: Option<&[i32]>) -> Result<i64, String> {
    let stones: &[i32] = match stones {
        Some(s) => s,
        None => return Err("stones must not be None".to_string()),
    };
    for &s in stones {
        if s < 0 {
            return Err("stone heights must be non-negative integers".to_string());
        }
    }
    let (rise, fall) = sweeps(stones);
    let mut peak: i32 = 0;
    let mut sum: i64 = 0;
    for i in 0..stones.len() {
        let height = if rise[i] < fall[i] { rise[i] } else { fall[i] };
        if height > peak {
            peak = height;
        }
        sum += stones[i] as i64;
    }
    Ok(sum - (peak as i64) * (peak as i64))
}

/// (rise, fall) staircases described above.
fn sweeps(stones: &[i32]) -> (Vec<i32>, Vec<i32>) {
    let n = stones.len();
    let mut rise: Vec<i32> = vec![0; n];
    for i in 0..n {
        let prev = if i > 0 { rise[i - 1] } else { 0 };
        rise[i] = std::cmp::min(stones[i], prev + 1);
    }
    let mut fall: Vec<i32> = vec![0; n];
    for i in (0..n).rev() {
        let next = if i + 1 < n { fall[i + 1] } else { 0 };
        fall[i] = std::cmp::min(stones[i], next + 1);
    }
    (rise, fall)
}

/// The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1].
pub fn pyramid_target(stones: &[i32]) -> Vec<i32> {
    let n = stones.len();
    let (rise, fall) = sweeps(stones);
    let mut best: i32 = 0;
    let mut peak_index: Option<usize> = None;
    for i in 0..n {
        let height = std::cmp::min(rise[i], fall[i]);
        if height > best {
            best = height;
            peak_index = Some(i);
        }
    }
    let mut target: Vec<i32> = vec![0; n];
    if let Some(pi) = peak_index {
        let mut j: i32 = -(best - 1);
        while j < best {
            let idx = (pi as i32 + j) as usize;
            target[idx] = best - j.abs();
            j += 1;
        }
    }
    target
}

/// Independent oracle for small inputs: enumerate EVERY way of lowering the stones, keep the results that
/// really are a pyramid (or all zeros), and take the cheapest.
pub fn min_pyramid_cost_brute_force(stones: &[i32]) -> i64 {
    let mut total: i64 = 0;
    for &s in stones {
        total += s as i64;
    }
    let mut best: i64 = -1;
    let mut heights: Vec<i32> = vec![0; stones.len()];
    enumerate(stones, &mut heights, 0, total, &mut best);
    best
}

fn enumerate(stones: &[i32], heights: &mut Vec<i32>, index: usize, total: i64, best: &mut i64) {
    if index == stones.len() {
        if is_pyramid(heights) {
            let mut kept: i64 = 0;
            for &h in heights.iter() {
                kept += h as i64;
            }
            let cost = total - kept;
            if *best < 0 || cost < *best {
                *best = cost;
            }
        }
        return;
    }
    let mut h: i32 = 0;
    while h <= stones[index] {
        heights[index] = h;
        enumerate(stones, heights, index + 1, total, best);
        h += 1;
    }
}

fn is_pyramid(heights: &[i32]) -> bool {
    let mut nonzero: Vec<usize> = Vec::new();
    for i in 0..heights.len() {
        if heights[i] != 0 {
            nonzero.push(i);
        }
    }
    if nonzero.is_empty() {
        return true;
    }
    let first = nonzero[0];
    let last = nonzero[nonzero.len() - 1];
    if last - first + 1 != nonzero.len() {
        return false; // the non-zero stones must be contiguous
    }
    let mut peak: i64 = 0;
    for &i in nonzero.iter() {
        if (heights[i] as i64) > peak {
            peak = heights[i] as i64;
        }
    }
    if nonzero.len() as i64 != 2 * peak - 1 {
        return false;
    }
    for k in 0..nonzero.len() {
        let expected = peak - ((k as i64) - (peak - 1)).abs();
        if (heights[first + k] as i64) != expected {
            return false; // exactly 1, 2, .., peak, .., 2, 1
        }
    }
    true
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

fn cost(stones: &[i32]) -> i64 {
    min_pyramid_cost(Some(stones)).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: i64 = cost(&[1, 1, 3, 3, 2, 1]);
    t.check(1, prompt == 2, &format!("prompt example | Expected: 2, Got: {}", prompt));

    let shape: Vec<i32> = pyramid_target(&[1, 1, 3, 3, 2, 1]);
    t.check(
        2,
        shape == vec![0, 1, 2, 3, 2, 1],
        &format!(
            "the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: {:?}",
            shape
        ),
    );

    let stones_cases: Vec<Vec<i32>> = vec![
        vec![],
        vec![0, 0, 0],
        vec![1],
        vec![5],                // lower one stone to height 1
        vec![1, 2, 1],          // already a pyramid
        vec![1, 2, 3, 2, 1],
        vec![3, 3, 3],          // best is 1, 2, 1: 4 of the 9 units are kept
        vec![1, 1, 1, 1],       // H = 1: only a single stone of height 1 survives
        vec![4, 4, 4, 4, 4],    // best is 1,2,3,2,1 = 9 units of 20
        vec![1, 5, 1],          // lower the 5 to 2: the pyramid 1, 2, 1
        vec![2, 2],             // 1, 2 is not a pyramid (it must come back down): one stone of height 1
    ];
    let expecteds: Vec<i64> = vec![0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3];
    let mut number: u32 = 2;
    for i in 0..stones_cases.len() {
        number += 1;
        let stones: &Vec<i32> = &stones_cases[i];
        let result: i64 = cost(stones);
        let mut max_stone: i32 = 0;
        for &s in stones.iter() {
            if s > max_stone {
                max_stone = s;
            }
        }
        let oracle: Option<i64> = if stones.len() <= 5 && max_stone <= 5 {
            Some(min_pyramid_cost_brute_force(stones))
        } else {
            None
        };
        let oracle_ok = match oracle {
            Some(v) => v == expecteds[i],
            None => true,
        };
        let oracle_text: String = match oracle {
            Some(v) => format!("{}", v),
            None => "null".to_string(),
        };
        let ok = result == expecteds[i] && oracle_ok;
        t.check(
            number,
            ok,
            &format!(
                "stones={:?} | Expected: {}, Got: {}, brute force: {}",
                stones, expecteds[i], result, oracle_text
            ),
        );
    }

    number += 1;
    // The Python cases 1.5 and "a" (non-integers) cannot be expressed with i32; extremes and None stand in.
    let invalid: Vec<Option<Vec<i32>>> = vec![Some(vec![-1, 2]), Some(vec![i32::MIN]), None];
    let mut errors: Vec<String> = Vec::new();
    for bad in &invalid {
        if min_pyramid_cost(bad.as_deref()).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!(
            "negative heights and a None slice return Err | Accepted: {:?}",
            errors
        ),
    );

    number += 1;
    let mut rng = Rng::new(113);
    let mut bad_rows: Vec<String> = Vec::new();
    for _round in 0..600 {
        let len = rng.next_int(7);
        let mut stones: Vec<i32> = Vec::new();
        for _i in 0..len {
            stones.push(rng.next_int(5) as i32);
        }
        let target: Vec<i32> = pyramid_target(&stones);
        let c: i64 = cost(&stones);
        let mut target_sum: i64 = 0;
        let mut legal = true;
        let mut stone_sum: i64 = 0;
        for i in 0..stones.len() {
            target_sum += target[i] as i64;
            stone_sum += stones[i] as i64;
            legal = legal && target[i] <= stones[i];
        }
        if c != min_pyramid_cost_brute_force(&stones) || stone_sum - target_sum != c || !legal {
            bad_rows.push(format!("{:?}", stones));
        }
    }
    let shown: &[String] = &bad_rows[..bad_rows.len().min(2)];
    t.check(
        number,
        bad_rows.is_empty(),
        &format!(
            "600 seeded random rows match exhaustive search, and the target shape is a legal lowering with that cost | Bad: {:?}",
            shown
        ),
    );

    number += 1;
    let big: Vec<i32> = vec![1_000_000; 200_001];
    let expected_big: i64 = 200_001i64 * 1_000_000i64 - 100_001i64 * 100_001i64;
    t.check(
        number,
        cost(&big) == expected_big,
        "200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
