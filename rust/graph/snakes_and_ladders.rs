// This problem was asked by Flipkart.
//
// Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
// is get from square 1 to square 100. On each turn players will roll a
// six-sided die and move forward a number of spaces equal to the result. If
// they land on a square that represents a snake or ladder, they will be
// transported ahead or behind, respectively, to a new square.
//
// Find the smallest number of turns it takes to play snakes and ladders.
//
// For convenience, here are the squares representing snakes and ladders,
// and their outcomes:
//
// snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
// ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
//
// Notes on the prompt: "ahead or behind, respectively" is the wrong way
// round for its own tables (ladders go ahead, snakes go behind); the two
// tables are simply merged here. Two rules are not stated and are options:
//   - ladder_at_start: a player begins ON square 1, which has a ladder.
//     By default that ladder does not apply (a ladder is taken by landing on
//     its square after a roll), giving 7 turns. With ladder_at_start=true
//     the player is lifted to 38 before the first roll, giving 6.
//   - exact_finish: with true (default) a roll that would pass square 100 is
//     not allowed; with false it simply finishes the game. On this board
//     both rules give the same answer.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, VecDeque};

/// The snakes of the prompt board (head -> tail).
pub fn snakes() -> HashMap<i32, i32> {
    let mut m: HashMap<i32, i32> = HashMap::new();
    let pairs: [(i32, i32); 10] = [
        (16, 6),
        (48, 26),
        (49, 11),
        (56, 53),
        (62, 19),
        (64, 60),
        (87, 24),
        (93, 73),
        (95, 75),
        (98, 78),
    ];
    for (a, b) in pairs.iter() {
        m.insert(*a, *b);
    }
    m
}

/// The ladders of the prompt board (bottom -> top).
pub fn ladders() -> HashMap<i32, i32> {
    let mut m: HashMap<i32, i32> = HashMap::new();
    let pairs: [(i32, i32); 9] = [
        (1, 38),
        (4, 14),
        (9, 31),
        (21, 42),
        (28, 84),
        (36, 44),
        (51, 67),
        (71, 91),
        (80, 100),
    ];
    for (a, b) in pairs.iter() {
        m.insert(*a, *b);
    }
    m
}

/// The minimum number of turns and one list of die values that achieves it. Both are None when the end is
/// unreachable.
pub struct MinResult {
    pub turns: Option<i32>,
    pub rolls: Option<Vec<i32>>,
}

/// Prompt board, ladder not applied at the start, exact finish.
pub fn min_turns() -> MinResult {
    min_turns_on(&snakes(), &ladders(), 100, false, true)
}

pub fn min_turns_with_rules(ladder_at_start: bool, exact_finish: bool) -> MinResult {
    min_turns_on(&snakes(), &ladders(), 100, ladder_at_start, exact_finish)
}

fn merge(snakes: &HashMap<i32, i32>, ladders: &HashMap<i32, i32>) -> HashMap<i32, i32> {
    let mut jumps: HashMap<i32, i32> = snakes.clone();
    for (k, v) in ladders.iter() {
        jumps.insert(*k, *v); // like Python's {**snakes, **ladders}: a ladder wins on a clash
    }
    jumps
}

fn jump_of(jumps: &HashMap<i32, i32>, square: i32) -> i32 {
    match jumps.get(&square) {
        Some(dest) => *dest,
        None => square,
    }
}

/// Breadth-first search over squares: every roll of 1..6 from a square is one edge, so the first time the
/// final square is reached is by the fewest turns. A square hit by a roll is replaced by its snake or ladder
/// destination (jumps are not chained: a destination is final, which cannot matter here because no
/// destination is itself a jump).
///
/// Returns the minimum number of turns and one list of die values that achieves it, or a MinResult of
/// (None, None) if the end is unreachable (for example, a snake guarding every approach).
///
/// Time Complexity: O(size * 6)
/// Space Complexity: O(size)
pub fn min_turns_on(
    snakes: &HashMap<i32, i32>,
    ladders: &HashMap<i32, i32>,
    size: i32,
    ladder_at_start: bool,
    exact_finish: bool,
) -> MinResult {
    let jumps = merge(snakes, ladders);
    let start: i32 = if ladder_at_start { jump_of(&jumps, 1) } else { 1 };

    // came_from: square -> (previous square, roll); the start maps to None.
    let mut came_from: HashMap<i32, Option<(i32, i32)>> = HashMap::new();
    came_from.insert(start, None);
    let mut queue: VecDeque<i32> = VecDeque::new();
    queue.push_back(start);
    while let Some(square) = queue.pop_front() {
        if square == size {
            let mut rolls: Vec<i32> = Vec::new();
            let mut current = square;
            loop {
                let step: (i32, i32) = match came_from.get(&current) {
                    Some(Some(s)) => *s,
                    _ => break,
                };
                current = step.0;
                rolls.push(step.1);
            }
            rolls.reverse();
            let n = rolls.len() as i32;
            return MinResult { turns: Some(n), rolls: Some(rolls) };
        }
        for roll in 1..=6 {
            let mut target = square + roll;
            if target > size {
                if exact_finish {
                    continue;
                }
                target = size;
            }
            target = jump_of(&jumps, target);
            if !came_from.contains_key(&target) {
                came_from.insert(target, Some((square, roll)));
                queue.push_back(target);
            }
        }
    }
    MinResult { turns: None, rolls: None }
}

/// Independent check: play a list of rolls from the start and return the square reached.
pub fn replay(rolls: &[i32]) -> Result<i32, String> {
    replay_with(rolls, &snakes(), &ladders(), 100, false, true)
}

pub fn replay_with(
    rolls: &[i32],
    snakes: &HashMap<i32, i32>,
    ladders: &HashMap<i32, i32>,
    size: i32,
    ladder_at_start: bool,
    exact_finish: bool,
) -> Result<i32, String> {
    let jumps = merge(snakes, ladders);
    let mut square: i32 = if ladder_at_start { jump_of(&jumps, 1) } else { 1 };
    for roll in rolls.iter() {
        let mut target = square + *roll;
        if target > size {
            if exact_finish {
                return Err("overshoot".to_string());
            }
            target = size;
        }
        square = jump_of(&jumps, target);
    }
    Ok(square)
}

/// Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
/// relax all moves until nothing improves. Returns None if the end is never reached.
pub fn min_turns_by_relaxation(
    snakes: &HashMap<i32, i32>,
    ladders: &HashMap<i32, i32>,
    size: i32,
    ladder_at_start: bool,
    exact_finish: bool,
) -> Option<i32> {
    let jumps = merge(snakes, ladders);
    let start: i32 = if ladder_at_start { jump_of(&jumps, 1) } else { 1 };
    let mut best: HashMap<i32, i32> = HashMap::new();
    best.insert(start, 0);
    let mut changed = true;
    while changed {
        changed = false;
        let mut snapshot: Vec<(i32, i32)> = Vec::new();
        for (k, v) in best.iter() {
            snapshot.push((*k, *v));
        }
        for (square, turns) in snapshot.iter() {
            for roll in 1..=6 {
                let mut target = *square + roll;
                if target > size {
                    if exact_finish {
                        continue;
                    }
                    target = size;
                }
                target = jump_of(&jumps, target);
                let known: i32 = match best.get(&target) {
                    Some(v) => *v,
                    None => i32::MAX,
                };
                if known > *turns + 1 {
                    best.insert(target, *turns + 1);
                    changed = true;
                }
            }
        }
    }
    best.get(&size).copied()
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }
    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 63) == 1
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

fn map_of(pairs: &[(i32, i32)]) -> HashMap<i32, i32> {
    let mut m: HashMap<i32, i32> = HashMap::new();
    for (a, b) in pairs.iter() {
        m.insert(*a, *b);
    }
    m
}

fn main() {
    let mut t = Tester { failures: 0 };
    let none: HashMap<i32, i32> = HashMap::new();
    let snk = snakes();
    let lad = ladders();

    let base = min_turns();
    let base_rolls: Vec<i32> = base.rolls.clone().unwrap_or_default();
    t.check(
        1,
        base.turns == Some(7),
        &format!(
            "prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: {:?}",
            base.turns
        ),
    );

    t.check(
        2,
        base.turns.is_some()
            && base.turns == Some(base_rolls.len() as i32)
            && replay(&base_rolls) == Ok(100),
        &format!(
            "the returned rolls, replayed by independent code, finish on square 100 | Rolls: {:?}",
            base.rolls
        ),
    );

    let lifted = min_turns_with_rules(true, true);
    let lifted_rolls: Vec<i32> = lifted.rolls.clone().unwrap_or_default();
    t.check(
        3,
        lifted.turns == Some(6) && replay_with(&lifted_rolls, &snk, &lad, 100, true, true) == Ok(100),
        &format!(
            "with the ladder on square 1 applied at the start | Expected: 6, Got: {:?}",
            lifted.turns
        ),
    );

    let free = min_turns_with_rules(false, false);
    t.check(
        4,
        free.turns == Some(7),
        &format!(
            "letting an overshoot finish the game does not change the answer | Got: {:?}",
            free.turns
        ),
    );

    let mut oracle: Vec<Option<i32>> = Vec::new();
    let mut solver: Vec<Option<i32>> = Vec::new();
    for ladder_at_start in [false, true].iter() {
        for exact in [true, false].iter() {
            oracle.push(min_turns_by_relaxation(&snk, &lad, 100, *ladder_at_start, *exact));
            solver.push(min_turns_with_rules(*ladder_at_start, *exact).turns);
        }
    }
    let expected_all: Vec<Option<i32>> = vec![Some(7), Some(7), Some(6), Some(6)];
    t.check(
        5,
        oracle == solver && solver == expected_all,
        &format!(
            "BFS equals the relaxation oracle under all four rule combinations | Got: {:?} vs {:?}",
            solver, oracle
        ),
    );

    let empty = min_turns_on(&none, &none, 100, false, true);
    let empty_rolls: Vec<i32> = empty.rolls.clone().unwrap_or_default();
    t.check(
        6,
        empty.turns == Some(17) && replay_with(&empty_rolls, &none, &none, 100, false, true) == Ok(100),
        &format!("empty board from square 1: ceil(99 / 6) = 17 turns | Got: {:?}", empty.turns),
    );

    // Every approach to square 10 is a snake back to 1: unreachable.
    let mut blocked: HashMap<i32, i32> = HashMap::new();
    for s in 5..=10 {
        blocked.insert(s, 1);
    }
    let wall = min_turns_on(&blocked, &none, 10, false, true);
    t.check(
        7,
        wall.turns.is_none() && wall.rolls.is_none(),
        &format!("a wall of snakes makes the end unreachable | Got: {:?}", wall.turns),
    );

    let tiny = min_turns_on(&none, &map_of(&[(2, 10)]), 10, false, true);
    t.check(
        8,
        tiny.turns == Some(1) && tiny.rolls == Some(vec![1]),
        &format!(
            "a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: {:?}, {:?}",
            tiny.turns, tiny.rolls
        ),
    );

    let mut rng = Rng::new(48);
    let mut bad = 0;
    for _round in 0..200 {
        let size: i32 = 7 + rng.next_int(24) as i32;
        let mut jumps: HashMap<i32, i32> = HashMap::new();
        let count = rng.next_int(7);
        for _k in 0..count {
            let a: i32 = 2 + rng.next_int((size - 2) as usize) as i32;
            let mut b: i32 = 2 + rng.next_int((size - 3) as usize) as i32;
            if b >= a {
                b += 1; // two distinct squares from 2..size-1, like Python's rng.sample
            }
            jumps.insert(a, b);
        }
        let start_lift = rng.next_bool();
        let exact = rng.next_bool();
        let r = min_turns_on(&jumps, &none, size, start_lift, exact);
        let expected = min_turns_by_relaxation(&jumps, &none, size, start_lift, exact);
        let r_rolls: Vec<i32> = r.rolls.clone().unwrap_or_default();
        let valid = r.turns.is_none()
            || replay_with(&r_rolls, &jumps, &none, size, start_lift, exact) == Ok(size);
        if r.turns != expected || !valid {
            bad += 1;
        }
    }
    t.check(
        9,
        bad == 0,
        &format!(
            "200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
