// This problem was asked by Microsoft.
//
// You are given an string representing the initial conditions of some
// dominoes. Each element can take one of three values:
//
// L, meaning the domino has just been pushed to the left,
// R, meaning the domino has just been pushed to the right, or
// ., meaning the domino is standing still.
// Determine the orientation of each tile when the dominoes stop falling.
// Note that if a domino receives a force from the left and right side
// simultaneously, it will remain upright.
//
// For example, given the string .L.R....L, you should return LL.RRRLLL.
//
// Given the string ..R...L.L, you should return ..RR.LLLL

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Force-array method, two sweeps, no simulation of time steps.
/// - Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
///   blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
///   pushes it, if nothing blocks it in between.
/// - Right to left: the same with 'L' and a leftward (negative) force.
///
/// Adding both: a positive total means the nearest push came from the left and is closer than any from the
/// right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
/// tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn final_dominoes(dominoes: &str) -> String {
    let tiles: Vec<char> = dominoes.chars().collect();
    let n = tiles.len();
    let mut forces: Vec<i64> = vec![0; n];

    let mut force: i64 = 0;
    for i in 0..n {
        let tile = tiles[i];
        if tile == 'R' {
            force = n as i64;
        } else if tile == 'L' {
            force = 0;
        } else {
            force = max(force - 1, 0);
        }
        forces[i] += force;
    }

    force = 0;
    for i in (0..n).rev() {
        let tile = tiles[i];
        if tile == 'L' {
            force = n as i64;
        } else if tile == 'R' {
            force = 0;
        } else {
            force = max(force - 1, 0);
        }
        forces[i] -= force;
    }

    let mut sb = String::with_capacity(n);
    for &f in forces.iter() {
        sb.push(if f > 0 {
            'R'
        } else if f < 0 {
            'L'
        } else {
            '.'
        });
    }
    sb
}

/// Independent oracle: advance time one step at a time until nothing changes.
pub fn final_dominoes_by_simulation(dominoes: &str) -> String {
    let mut current: Vec<char> = dominoes.chars().collect();
    loop {
        let mut next: Vec<char> = current.clone();
        for i in 0..current.len() {
            if current[i] != '.' {
                continue;
            }
            let from_left = i > 0 && current[i - 1] == 'R';
            let from_right = i + 1 < current.len() && current[i + 1] == 'L';
            if from_left != from_right {
                // exactly one side pushes; both cancel out
                next[i] = if from_left { 'R' } else { 'L' };
            }
        }
        if next == current {
            return current.iter().collect();
        }
        current = next;
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

    let test_cases: Vec<(&str, &str)> = vec![
        (".L.R....L", "LL.RRRLLL"),
        ("..R...L.L", "..RR.LLLL"),
        ("", ""),
        ("...", "..."),
        ("R...", "RRRR"),
        ("...L", "LLLL"),
        ("R.L", "R.L"), // equal force from both sides: stays upright
        ("R..L", "RRLL"),
        ("RL", "RL"),
        ("L.R", "L.R"),
        ("R.R.L", "RRR.L"),
        (".R.L.", ".R.L."),
        ("L...R", "L...R"),
        ("R.....L", "RRR.LLL"),
    ];

    let mut number: u32 = 0;
    for test_case in test_cases.iter() {
        number += 1;
        let result = final_dominoes(test_case.0);
        t.check(
            number,
            result == test_case.1,
            &format!("'{}' | Expected: '{}', Got: '{}'", test_case.0, test_case.1, result),
        );
    }

    number += 1;
    let mut rng = Rng::new(96);
    let choices: Vec<char> = ".LR..".chars().collect();
    let mut bad: Vec<String> = Vec::new();
    let mut upright: u32 = 0;
    for _round in 0..2000 {
        let mut sb = String::new();
        let length = rng.next_int(15) as usize;
        for _i in 0..length {
            let idx = rng.next_int(choices.len() as u64) as usize;
            sb.push(choices[idx]);
        }
        let dominoes = sb;
        let result = final_dominoes(&dominoes);
        if result.contains('.') {
            upright += 1;
        }
        if result != final_dominoes_by_simulation(&dominoes) {
            bad.push(dominoes.clone());
        }
    }
    let mut ok = bad.is_empty() && upright > 100;
    let shown = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        number,
        ok,
        &format!(
            "2000 seeded random strings match the step-by-step simulation ({} keep a tile upright) | Bad: {:?}",
            upright,
            &bad[0..shown]
        ),
    );

    number += 1;
    let mut big = String::new();
    big.push('R');
    big.push_str(&".".repeat(49999));
    big.push('L');
    big.push_str(&".".repeat(50000));
    big.push('R');
    big.push_str(&".".repeat(49999));
    let result = final_dominoes(&big);
    let rc: Vec<char> = result.chars().collect();
    let r1: String = rc[1..25000].iter().collect();
    let r2: String = rc[25001..50000].iter().collect();
    let r3: String = rc[50001..100001].iter().collect();
    let r4: String = rc[(rc.len() - 50000)..].iter().collect();
    ok = rc.len() == big.len()
        && rc[0] == 'R'
        && rc[50000] == 'L'
        && rc[25000] == '.'
        && r1 == "R".repeat(24999)
        && r2 == "L".repeat(24999)
        && r3 == ".".repeat(50000)
        && r4 == "R".repeat(50000);
    t.check(
        number,
        ok,
        "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
