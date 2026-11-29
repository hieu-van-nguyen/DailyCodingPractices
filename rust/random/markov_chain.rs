// This problem was asked by Google.
//
// You are given a starting state start, a list of transition probabilities
// for a Markov chain, and a number of steps numSteps. Run the Markov chain
// starting from start for numSteps and compute the number of times we
// visited each state.
//
// For example, given the starting state a, number of steps 5000, and the
// following transition probabilities (each entry is source, target, probability;
// in Rust a list of Transition structs):
//
// [
//   ('a', 'a', 0.9),
//   ('a', 'b', 0.075),
//   ('a', 'c', 0.025),
//   ('b', 'a', 0.15),
//   ('b', 'b', 0.8),
//   ('b', 'c', 0.05),
//   ('c', 'a', 0.25),
//   ('c', 'b', 0.25),
//   ('c', 'c', 0.5)
// ]
//
// One instance of running this Markov chain might produce
// { 'a': 3012, 'b': 1656, 'c': 332 }.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, HashMap, HashSet};
use std::fmt::Debug;
use std::hash::Hash;
use std::time::{SystemTime, UNIX_EPOCH};

/// One edge of the chain: from `source` to `target` with the given probability.
#[derive(Debug, Clone)]
pub struct Transition<S> {
    pub source: S,
    pub target: S,
    pub probability: f64,
}

impl<S> Transition<S> {
    pub fn new(source: S, target: S, probability: f64) -> Transition<S> {
        Transition {
            source: source,
            target: target,
            probability: probability,
        }
    }
}

pub fn example_transitions() -> Vec<Transition<char>> {
    vec![
        Transition::new('a', 'a', 0.9),
        Transition::new('a', 'b', 0.075),
        Transition::new('a', 'c', 0.025),
        Transition::new('b', 'a', 0.15),
        Transition::new('b', 'b', 0.8),
        Transition::new('b', 'c', 0.05),
        Transition::new('c', 'a', 0.25),
        Transition::new('c', 'b', 0.25),
        Transition::new('c', 'c', 0.5),
    ]
}

/// Cumulative outgoing-probability table of one state.
struct Row<S> {
    targets: Vec<S>,
    cumulative: Vec<f64>,
}

/// Small in-file pseudo random generator (splitmix64), standing in for java.util.Random.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    pub fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    /// Uniform double in [0, 1).
    pub fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / (1u64 << 53) as f64
    }
}

/// Uses a freshly seeded generator as the source of uniform draws in [0, 1) (Math.random() in Java).
pub fn run_markov_chain_default<S>(
    start: &S,
    transitions: &[Transition<S>],
    num_steps: i32,
) -> Result<Vec<(S, i32)>, String>
where
    S: Clone + Eq + Hash + Debug,
{
    let seed: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    let mut rng = Rng::new(seed);
    run_markov_chain(start, transitions, num_steps, || rng.next_f64())
}

/// Counts visits to each state over `num_steps` states, in the same sense as the prompt's example (whose
/// counts sum to numSteps): the starting state is the first visit and each of the remaining numSteps - 1
/// transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a negative
/// number, gives an empty result).
///
/// Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
/// search of one uniform draw in [0, 1) (the same technique as a weighted random choice). `uniform` is
/// injectable for deterministic tests. The result is a list of (state, count) pairs in first-visit order.
///
/// Returns `Err` if some state's outgoing probabilities don't sum to 1, or the
/// walk reaches a state with no outgoing transitions.
///
/// Time Complexity: O(numSteps * log k), k = outgoing edges per state
/// Space Complexity: O(number of transitions)
pub fn run_markov_chain<S, F>(
    start: &S,
    transitions: &[Transition<S>],
    num_steps: i32,
    mut uniform: F,
) -> Result<Vec<(S, i32)>, String>
where
    S: Clone + Eq + Hash + Debug,
    F: FnMut() -> f64,
{
    let mut table: HashMap<S, Row<S>> = HashMap::new();
    for t in transitions.iter() {
        let row: &mut Row<S> = table.entry(t.source.clone()).or_insert_with(|| Row {
            targets: Vec::new(),
            cumulative: Vec::new(),
        });
        row.targets.push(t.target.clone());
        let previous: f64 = if row.cumulative.is_empty() {
            0.0
        } else {
            row.cumulative[row.cumulative.len() - 1]
        };
        row.cumulative.push(previous + t.probability);
    }

    for (key, row) in table.iter() {
        let total: f64 = row.cumulative[row.cumulative.len() - 1];
        if (total - 1.0).abs() > 1e-9 {
            return Err(format!("probabilities leaving {:?} must sum to 1", key));
        }
    }

    let mut visits: Vec<(S, i32)> = Vec::new();
    let mut index: HashMap<S, usize> = HashMap::new();
    let mut state: S = start.clone();
    let mut step: i32 = 0;
    while step < num_steps {
        let existing: Option<usize> = index.get(&state).copied();
        match existing {
            Some(i) => {
                visits[i].1 += 1;
            }
            None => {
                index.insert(state.clone(), visits.len());
                visits.push((state.clone(), 1));
            }
        }
        if step == num_steps - 1 {
            break;
        }
        let row: &Row<S> = match table.get(&state) {
            Some(r) => r,
            None => {
                return Err(format!("state {:?} has no outgoing transitions", state));
            }
        };
        let draw: f64 = uniform();
        let idx: usize = bisect_right(&row.cumulative, draw);
        let last: usize = row.targets.len() - 1;
        let pick: usize = if idx < last { idx } else { last };
        state = row.targets[pick].clone();
        step += 1;
    }
    Ok(visits)
}

/// First index whose value is strictly greater than `x` (Python's bisect_right).
fn bisect_right(sorted: &[f64], x: f64) -> usize {
    let mut lo: usize = 0;
    let mut hi: usize = sorted.len();
    while lo < hi {
        let mid: usize = (lo + hi) / 2;
        if x < sorted[mid] {
            hi = mid;
        } else {
            lo = mid + 1;
        }
    }
    lo
}

// --- Test Suite ---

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

/// A supplier replaying the given draws in order (panics once they run out, like the Java
/// NoSuchElementException; the tests never run out).
fn draws(values: Vec<f64>) -> impl FnMut() -> f64 {
    let mut position: usize = 0;
    move || {
        if position >= values.len() {
            panic!("no more draws");
        }
        let v: f64 = values[position];
        position += 1;
        v
    }
}

fn to_map(visits: &[(char, i32)]) -> BTreeMap<char, i32> {
    let mut map: BTreeMap<char, i32> = BTreeMap::new();
    for &(c, n) in visits.iter() {
        map.insert(c, n);
    }
    map
}

fn map_of(pairs: &[(char, i32)]) -> BTreeMap<char, i32> {
    to_map(pairs)
}

fn main() {
    let mut t = Tester { failures: 0 };
    let example: Vec<Transition<char>> = example_transitions();

    // Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
    // from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
    // Visits: a, b, a, c, c.
    let mut result: BTreeMap<char, i32> = to_map(
        &run_markov_chain(&'a', &example, 5, draws(vec![0.95, 0.0, 0.99, 0.5])).unwrap_or_default(),
    );
    let mut expected: BTreeMap<char, i32> = map_of(&[('a', 2), ('b', 1), ('c', 2)]);
    t.check(
        1,
        result == expected,
        &format!(
            "deterministic walk a,b,a,c,c | Expected: {:?}, Got: {:?}",
            expected, result
        ),
    );

    // An absorbing state keeps the walk in place.
    let absorbing: Vec<Transition<char>> = vec![
        Transition::new('a', 'b', 1.0),
        Transition::new('b', 'b', 1.0),
    ];
    result = to_map(&run_markov_chain(&'a', &absorbing, 5, || 0.3).unwrap_or_default());
    expected = map_of(&[('a', 1), ('b', 4)]);
    t.check(
        2,
        result == expected,
        &format!("absorbing state | Expected: {:?}, Got: {:?}", expected, result),
    );

    result = to_map(&run_markov_chain_default(&'a', &example, 1).unwrap_or_default());
    t.check(
        3,
        result == map_of(&[('a', 1)]),
        &format!("one step visits only the start | Got: {:?}", result),
    );
    let zero_steps: Result<Vec<(char, i32)>, String> = run_markov_chain_default(&'a', &example, 0);
    t.check(
        4,
        match zero_steps {
            Ok(v) => v.is_empty(),
            Err(_) => false,
        },
        "zero steps",
    );

    // Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
    // chain. No frequency assertions.
    let mut rng = Rng::new(2026);
    let live: Vec<(char, i32)> =
        run_markov_chain(&'a', &example, 5000, || rng.next_f64()).unwrap_or_default();
    result = to_map(&live);
    let mut total: i32 = 0;
    for (_, count) in result.iter() {
        total += *count;
    }
    let allowed: HashSet<char> = ['a', 'b', 'c'].iter().cloned().collect();
    let mut ok = total == 5000 && result.get(&'a').copied().unwrap_or(0) >= 1;
    for key in result.keys() {
        ok = ok && allowed.contains(key);
    }
    t.check(
        5,
        ok,
        &format!(
            "seeded 5000-step run: counts sum to 5000, states within the chain | Got: {:?}",
            result
        ),
    );

    let half: Vec<Transition<char>> = vec![Transition::new('a', 'a', 0.5)];
    let mut raised = run_markov_chain_default(&'a', &half, 3).is_err();
    t.check(6, raised, "probabilities don't sum to 1 returns Err");

    let dead_end: Vec<Transition<char>> = vec![Transition::new('a', 'z', 1.0)];
    raised = run_markov_chain(&'a', &dead_end, 3, || 0.1).is_err();
    t.check(7, raised, "dead-end state returns Err");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
