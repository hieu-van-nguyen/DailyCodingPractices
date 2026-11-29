// This problem was asked by Citrix.
//
// You are given a circular lock with three wheels, each of which display the
// numbers 0 through 9 in order. Each of these wheels rotate clockwise and
// counterclockwise.
//
// In addition, the lock has a certain number of "dead ends", meaning that if
// you turn the wheels to one of these combinations, the lock becomes stuck in
// that state and cannot be opened.
//
// Let us consider a "move" to be a rotation of a single wheel by one digit,
// in either direction. Given a lock initially set to 000, a target
// combination, and a list of dead ends, write a function that returns the
// minimum number of moves required to reach the target state, or None if this
// is impossible.
//
// (In Rust, "None" is represented by returning Ok(None) from min_moves.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet, VecDeque};

/// A combination must be exactly three ASCII digits; anything else is an Err.
fn check_code(code: &str) -> Result<(), String> {
    let chars: Vec<char> = code.chars().collect();
    let mut ok = chars.len() == 3;
    if ok {
        for c in chars.iter() {
            if !(*c >= '0' && *c <= '9') {
                ok = false;
            }
        }
    }
    if !ok {
        return Err(format!("a combination is three digits like '027', got {}", code));
    }
    Ok(())
}

/// The six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn neighbours(code: &str) -> Vec<String> {
    let chars: Vec<char> = code.chars().collect();
    let mut result: Vec<String> = Vec::with_capacity(6);
    for wheel in 0..3usize {
        let digit: i32 = (chars[wheel] as i32) - ('0' as i32);
        for step in [1i32, -1i32].iter() {
            let new_digit: i32 = (digit + *step + 10) % 10;
            let mut next: Vec<char> = chars.clone();
            next[wheel] = ((('0' as i32) + new_digit) as u8) as char;
            result.push(next.iter().collect::<String>());
        }
    }
    result
}

/// Breadth-first search over the 1000 possible combinations: each combination is a node, the six one-wheel
/// turns are its edges, dead ends are removed from the graph, and the first time the target is reached is
/// the shortest route (every move costs 1).
///
/// Combinations are strings of three digits, such as "019" (anything else is an Err, as Java threw
/// IllegalArgumentException). If the starting combination 000 is itself a dead end the lock is stuck
/// immediately, and if the target is a dead end it can never be reached: both give Ok(None). A target of "000"
/// (that is not a dead end) takes 0 moves. Returns Ok(None) whenever dead ends wall the target off.
///
/// Time Complexity: O(1000 * 6), bounded by the size of the lock
/// Space Complexity: O(1000)
pub fn min_moves(target: &str, dead_ends: &[String]) -> Result<Option<i32>, String> {
    check_code(target)?;
    let mut dead: HashSet<String> = HashSet::new();
    for code in dead_ends.iter() {
        dead.insert(code.clone());
    }
    for code in dead.iter() {
        check_code(code.as_str())?;
    }
    let start: String = "000".to_string();
    if dead.contains("000") || dead.contains(target) {
        return Ok(None);
    }

    let mut distance: HashMap<String, i32> = HashMap::new();
    distance.insert(start.clone(), 0);
    let mut queue: VecDeque<String> = VecDeque::new();
    queue.push_back(start);
    while let Some(current) = queue.pop_front() {
        let here: i32 = *distance.get(&current).unwrap();
        if current.as_str() == target {
            return Ok(Some(here));
        }
        for next in neighbours(&current) {
            if !dead.contains(&next) && !distance.contains_key(&next) {
                distance.insert(next.clone(), here + 1);
                queue.push_back(next);
            }
        }
    }
    Ok(None)
}

pub fn min_moves_no_dead_ends(target: &str) -> Result<Option<i32>, String> {
    let empty: Vec<String> = Vec::new();
    min_moves(target, &empty)
}

/// Independent oracle: no queue. Start with every distance unknown except 000 = 0 and keep improving
/// distances along allowed edges until nothing changes (Bellman-Ford style).
pub fn min_moves_by_relaxation(target: &str, dead_ends: &[String]) -> Option<i32> {
    let mut dead: HashSet<String> = HashSet::new();
    for code in dead_ends.iter() {
        dead.insert(code.clone());
    }
    if dead.contains("000") || dead.contains(target) {
        return None;
    }
    let infinity: i32 = i32::MAX;
    let mut codes: Vec<String> = Vec::new();
    let mut distance: HashMap<String, i32> = HashMap::new();
    for i in 0..1000 {
        let code = format!("{:03}", i);
        if !dead.contains(&code) {
            distance.insert(code.clone(), infinity);
            codes.push(code);
        }
    }
    distance.insert("000".to_string(), 0);
    let mut changed = true;
    while changed {
        changed = false;
        for code in codes.iter() {
            let here: i32 = *distance.get(code).unwrap();
            if here == infinity {
                continue;
            }
            for next in neighbours(code) {
                let known: Option<i32> = distance.get(&next).copied();
                if let Some(k) = known {
                    if here + 1 < k {
                        distance.insert(next, here + 1);
                        changed = true;
                    }
                }
            }
        }
    }
    let result: i32 = *distance.get(target).unwrap();
    if result == infinity {
        None
    } else {
        Some(result)
    }
}

// --- Test Suite ---

/// Small seeded generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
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

struct Case {
    target: &'static str,
    dead: Vec<&'static str>,
    expected: Option<i32>,
}

fn to_strings(items: &[&str]) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for s in items.iter() {
        result.push(s.to_string());
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<Case> = vec![
        Case { target: "000", dead: vec![], expected: Some(0) },
        Case { target: "001", dead: vec![], expected: Some(1) },
        Case { target: "009", dead: vec![], expected: Some(1) }, // the wheels wrap around: 0 -> 9 is one move
        Case { target: "202", dead: vec![], expected: Some(4) },
        Case { target: "555", dead: vec![], expected: Some(15) },
        Case { target: "019", dead: vec![], expected: Some(2) }, // 0 + 1 + 1: the 9 is one turn back from 0
        Case { target: "002", dead: vec!["001"], expected: Some(4) }, // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
        Case { target: "001", dead: vec!["001"], expected: None }, // the target itself is a dead end
        Case { target: "123", dead: vec!["000"], expected: None }, // stuck from the start
        Case {
            target: "001",
            dead: vec!["010", "100", "900", "090", "009", "001"],
            expected: None,
        },
    ];
    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let dead: Vec<String> = to_strings(&c.dead);
        let result: Option<i32> = min_moves(c.target, &dead).unwrap_or(Some(-1));
        let oracle: Option<i32> = min_moves_by_relaxation(c.target, &dead);
        t.check(
            number,
            result == c.expected && c.expected == oracle,
            &format!(
                "target={}, dead ends={:?} | Expected: {:?}, Got: {:?}, relaxation: {:?}",
                c.target, c.dead, c.expected, result, oracle
            ),
        );
    }

    number += 1;
    let walled: Vec<String> = neighbours("555");
    t.check(
        number,
        min_moves("555", &walled) == Ok(None),
        "all six neighbours of the target are dead: it is walled off | Expected: None",
    );

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for i in 0..1000 {
        let code = format!("{:03}", i);
        let mut expected_moves: i32 = 0;
        for ch in code.chars() {
            let d: i32 = (ch as i32) - ('0' as i32);
            expected_moves += std::cmp::min(d, 10 - d);
        }
        let got: Option<i32> = min_moves_no_dead_ends(&code).unwrap_or(None);
        if got != Some(expected_moves) {
            bad.push(code);
        }
    }
    let shown: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "without dead ends every target takes the sum of the wheel distances (each at most 5) | Bad: {:?}",
            shown
        ),
    );

    number += 1;
    let mut accepted: Vec<String> = Vec::new();
    // Rust has no null: the Java null target / null dead end are stood in for by the empty string (also not 3 digits).
    let malformed: Vec<(&str, Vec<&str>)> = vec![
        ("12", vec![]),
        ("abc", vec![]),
        ("1234", vec![]),
        ("001", vec!["12"]),
        ("", vec![]),
        ("001", vec![""]),
        ("00\u{0663}", vec![]),
    ];
    for (target, dead_items) in malformed.iter() {
        let dead: Vec<String> = to_strings(dead_items);
        if min_moves(target, &dead).is_ok() {
            accepted.push(target.to_string());
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!(
            "malformed combinations (wrong length, non-digits, null, non-ASCII digit) are rejected | Accepted: {:?}",
            accepted
        ),
    );

    number += 1;
    let mut rng = Rng(126);
    let mut bad_random: Vec<String> = Vec::new();
    let mut unreachable: u32 = 0;
    let mut reachable: u32 = 0;
    for _round in 0..40 {
        let mut dead: Vec<String> = Vec::new();
        let count = rng.next_int(301);
        for _i in 0..count {
            dead.push(format!("{:03}", rng.next_int(1000)));
        }
        let target: String = format!("{:03}", rng.next_int(1000));
        let result: Option<i32> = min_moves(&target, &dead).unwrap_or(Some(-1));
        if result.is_none() {
            unreachable += 1;
        } else {
            reachable += 1;
        }
        if result != min_moves_by_relaxation(&target, &dead) {
            bad_random.push(target.clone());
        }
    }
    let ok = bad_random.is_empty() && reachable > 5 && unreachable > 2;
    t.check(
        number,
        ok,
        &format!(
            "40 seeded random locks with up to 300 dead ends match the relaxation oracle ({} reachable, {} impossible) | Bad: {:?}",
            reachable, unreachable, bad_random
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
