// This problem was asked by Pinterest.
//
// At a party, there is a single person who everyone knows, but who does not
// know anyone in return (the "celebrity").
//
// To help figure out who this is, you have access to an O(1) method called
// knows(a, b), which returns True if person a knows person b, else False.
//
// Given a list of N people and the above operation, find a way to identify
// the celebrity in O(N) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::collections::HashSet;

/// Identifies the celebrity among the people using only the `knows` operation.
///
/// Each call knows(a, b) rules one of the two out:
///   - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
///   - if a does not know b, b cannot be the celebrity (everyone knows the celebrity).
/// So keep a single candidate and compare it with each next person: if the candidate knows them, the
/// candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
/// one person can still be the celebrity. That person is then CHECKED against everybody else (the
/// elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
/// questions: 3N in total, O(N).
///
/// Returns the celebrity, or None if there is none (the prompt promises one exists, but with bad data
/// this is the honest answer).
///
/// Time Complexity: O(N) calls to knows
/// Space Complexity: O(1)
pub fn find_celebrity<T: Clone + PartialEq, F: FnMut(&T, &T) -> bool>(people: &[T], mut knows: F) -> Option<T> {
    if people.is_empty() {
        return None;
    }
    let mut candidate: T = people[0].clone();
    for i in 1..people.len() {
        let person: &T = &people[i];
        if knows(&candidate, person) {
            candidate = person.clone();
        }
    }
    for person in people.iter() {
        if *person != candidate && (knows(&candidate, person) || !knows(person, &candidate)) {
            return None;
        }
    }
    Some(candidate)
}

/// Independent oracle: test each person against the definition, O(N^2). Returns None if there is none.
pub fn find_celebrity_by_checking_everyone<T: Clone + PartialEq, F: FnMut(&T, &T) -> bool>(
    people: &[T],
    mut knows: F,
) -> Option<T> {
    for c in people.iter() {
        let mut celebrity = true;
        for p in people.iter() {
            if !(*p == *c || (knows(p, c) && !knows(c, p))) {
                celebrity = false;
                break;
            }
        }
        if celebrity {
            return Some(c.clone());
        }
    }
    None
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
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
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

/// A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows.
struct Party {
    people: Vec<i32>,
    acquaintances: HashSet<u64>,
    calls: Cell<u32>,
}

impl Party {
    fn new(people: Vec<i32>, acquaintances: HashSet<u64>) -> Party {
        Party { people: people, acquaintances: acquaintances, calls: Cell::new(0) }
    }

    fn knows(&self, a: i32, b: i32) -> bool {
        self.calls.set(self.calls.get() + 1);
        self.acquaintances.contains(&pair(a, b))
    }
}

fn pair(a: i32, b: i32) -> u64 {
    ((a as u32 as u64) << 32) | (b as u32 as u64)
}

/// Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
/// `random` is true).
fn make_party(n: i32, celebrity: Option<i32>, random: bool, rng: &mut Rng) -> Party {
    let mut people: Vec<i32> = Vec::new();
    for i in 0..n {
        people.push(i);
    }
    let mut acquaintances: HashSet<u64> = HashSet::new();
    for &a in people.iter() {
        for &b in people.iter() {
            if a != b && random && rng.next_f64() < 0.5 {
                acquaintances.insert(pair(a, b));
            }
        }
    }
    if let Some(celeb) = celebrity {
        let mut kept: HashSet<u64> = HashSet::new();
        for &entry in acquaintances.iter() {
            if ((entry >> 32) as u32 as i32) != celeb {
                kept.insert(entry);
            }
        }
        acquaintances = kept;
        for &p in people.iter() {
            if p != celeb {
                acquaintances.insert(pair(p, celeb));
            }
        }
    }
    Party::new(people, acquaintances)
}

fn main() {
    let mut t = Tester { failures: 0 };
    let mut rng = Rng::new(142);

    let mut party = make_party(5, Some(3), true, &mut rng);
    let found1: Option<i32> = find_celebrity(&party.people, |a: &i32, b: &i32| party.knows(*a, *b));
    t.check(1, found1 == Some(3), "a party of five with celebrity 3");

    let nobody: Vec<i32> = Vec::new();
    t.check(2, find_celebrity(&nobody, |_a: &i32, _b: &i32| true).is_none(), "nobody at the party");

    let solo: Vec<&str> = vec!["solo"];
    t.check(
        3,
        find_celebrity(&solo, |_a: &&str, _b: &&str| false) == Some("solo"),
        "a single person is vacuously the celebrity",
    );

    party = make_party(4, None, false, &mut rng);
    let found4: Option<i32> = find_celebrity(&party.people, |a: &i32, b: &i32| party.knows(*a, *b));
    t.check(4, found4.is_none(), "nobody knows anybody: no celebrity");

    // everyone knows 2, but 2 also knows 0
    let mut triple: HashSet<u64> = HashSet::new();
    triple.insert(pair(0, 2));
    triple.insert(pair(1, 2));
    triple.insert(pair(2, 0));
    party = Party::new(vec![0, 1, 2], triple);
    let found5: Option<i32> = find_celebrity(&party.people, |a: &i32, b: &i32| party.knows(*a, *b));
    t.check(
        5,
        found5.is_none(),
        "someone everyone knows who also knows somebody is not a celebrity",
    );

    let mut bad: u32 = 0;
    let mut first_bad = String::from("[]");
    let mut with_celebrity: u32 = 0;
    let mut without: u32 = 0;
    for _round in 0..1500 {
        let n: i32 = 1 + rng.next_int(8) as i32;
        let pick: usize = rng.next_int((n as usize) + 1); // 0 = no celebrity, otherwise person pick - 1
        let celebrity: Option<i32> = if pick == 0 { None } else { Some(pick as i32 - 1) };
        party = make_party(n, celebrity, true, &mut rng);
        let result: Option<i32> = find_celebrity(&party.people, |a: &i32, b: &i32| party.knows(*a, *b));
        let calls_used: u32 = party.calls.get();
        let fresh = Party::new(party.people.clone(), party.acquaintances.clone());
        let expected: Option<i32> =
            find_celebrity_by_checking_everyone(&fresh.people, |a: &i32, b: &i32| fresh.knows(*a, *b));
        if expected.is_some() {
            with_celebrity += 1;
        } else {
            without += 1;
        }
        if result != expected || calls_used > (3 * n) as u32 {
            if bad == 0 {
                first_bad = format!("({}, {:?})", n, celebrity);
            }
            bad += 1;
        }
    }
    let ok = bad == 0 && with_celebrity > 200 && without > 100;
    t.check(
        6,
        ok,
        &format!(
            "1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ({} with a celebrity, {} without) | Bad: {}",
            with_celebrity, without, first_bad
        ),
    );

    let n: i32 = 100_000;
    let mut everyone: Vec<i32> = Vec::new();
    let mut known_pairs: HashSet<u64> = HashSet::new();
    for p in 0..n {
        everyone.push(p);
        if p != n - 7 {
            known_pairs.insert(pair(p, n - 7));
        }
    }
    let big = Party::new(everyone, known_pairs);
    let big_result: Option<i32> = find_celebrity(&big.people, |a: &i32, b: &i32| big.knows(*a, *b));
    let big_calls: u32 = big.calls.get();
    t.check(
        7,
        big_result == Some(n - 7) && big_calls <= (3 * n) as u32,
        &format!("{} people: found with {} calls to knows (3N = {})", n, big_calls, 3 * n),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
