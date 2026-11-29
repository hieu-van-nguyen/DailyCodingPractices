// This problem was asked by Postmates.
//
// The "active time" of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
//
// (delivery id, timestamp, pickup/dropoff)
// Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
//
// For example, if the input is the following:
//
// (1, 1573280047, 'pickup')
// (1, 1570320725, 'dropoff')
// (2, 1570321092, 'pickup')
// (3, 1570321212, 'pickup')
// (3, 1570322352, 'dropoff')
// (2, 1570323012, 'dropoff')
// The total active time would be 1260 seconds.
//
// (In Rust each tuple is an Event struct: delivery_id, timestamp, kind with kind "pickup" or "dropoff".)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;
use std::fmt::Display;
use std::hash::Hash;

/// One event: a delivery id (any type with sensible Eq/Hash/Display), a unix timestamp and "pickup"/"dropoff".
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Event<T> {
    pub delivery_id: T,
    pub timestamp: i64,
    pub kind: String,
}

/// The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
/// overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
/// stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
/// up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
/// orders (a dropoff at the instant of the next pickup) do not matter either way.
///
/// Events may come in any order. Err (Java: IllegalArgumentException, Python: ValueError) for an unknown kind, a
/// delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a delivery never
/// dropped off.
///
/// Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
/// its listed pickup (1573280047), which is invalid input and is an Err here, and the
/// remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
/// documented behaviour is the one above.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn total_active_time<T: Clone + Eq + Hash + Display>(events: &[Event<T>]) -> Result<i64, String> {
    let mut pickups: HashMap<T, i64> = HashMap::new();
    let mut dropped: HashSet<T> = HashSet::new();
    let mut ordered: Vec<Event<T>> = events.to_vec();
    // Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
    ordered.sort_by(|a, b| {
        a.timestamp
            .cmp(&b.timestamp)
            .then_with(|| (a.kind != "pickup").cmp(&(b.kind != "pickup")))
    });
    for e in ordered.iter() {
        if e.kind == "pickup" {
            if pickups.contains_key(&e.delivery_id) {
                return Err(format!("delivery {} picked up twice", e.delivery_id));
            }
            pickups.insert(e.delivery_id.clone(), e.timestamp);
        } else if e.kind == "dropoff" {
            if !pickups.contains_key(&e.delivery_id) {
                return Err(format!("delivery {} dropped off before it was picked up", e.delivery_id));
            }
            if dropped.contains(&e.delivery_id) {
                return Err(format!("delivery {} dropped off twice", e.delivery_id));
            }
            dropped.insert(e.delivery_id.clone());
        } else {
            return Err(format!("unknown event kind '{}'", e.kind));
        }
    }
    if dropped.len() != pickups.len() {
        let mut missing: Vec<String> = Vec::new();
        for id in pickups.keys() {
            if !dropped.contains(id) {
                missing.push(id.to_string());
            }
        }
        missing.sort();
        return Err(format!("deliveries never dropped off: [{}]", missing.join(", ")));
    }

    let mut total: i64 = 0;
    let mut on_board: i32 = 0;
    let mut since: i64 = 0;
    for e in ordered.iter() {
        if e.kind == "pickup" {
            if on_board == 0 {
                since = e.timestamp;
            }
            on_board += 1;
        } else {
            on_board -= 1;
            if on_board == 0 {
                let span: i64 = match e.timestamp.checked_sub(since) {
                    Some(v) => v,
                    None => return Err("long overflow".to_string()),
                };
                total = match total.checked_add(span) {
                    Some(v) => v,
                    None => return Err("long overflow".to_string()),
                };
            }
        }
    }
    Ok(total)
}

/// Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals.
/// Only meant for valid input (every delivery has exactly one pickup and one dropoff).
pub fn total_active_time_by_merging<T: Clone + Eq + Hash + Display>(events: &[Event<T>]) -> i64 {
    let mut starts: HashMap<T, i64> = HashMap::new();
    let mut ends: HashMap<T, i64> = HashMap::new();
    for e in events.iter() {
        if e.kind == "pickup" {
            starts.insert(e.delivery_id.clone(), e.timestamp);
        } else {
            ends.insert(e.delivery_id.clone(), e.timestamp);
        }
    }
    let mut intervals: Vec<(i64, i64)> = Vec::new();
    for (delivery, start) in starts.iter() {
        let end: i64 = *ends.get(delivery).unwrap();
        intervals.push((*start, end));
    }
    intervals.sort();
    let mut total: i64 = 0;
    let mut have_end: bool = false;
    let mut current_end: i64 = 0;
    for iv in intervals.iter() {
        if !have_end || iv.0 > current_end {
            total += iv.1 - iv.0;
            current_end = iv.1;
            have_end = true;
        } else if iv.1 > current_end {
            total += iv.1 - current_end;
            current_end = iv.1;
        }
    }
    total
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn shuffle<T>(&mut self, v: &mut [T]) {
        let n: usize = v.len();
        if n < 2 {
            return;
        }
        let mut i: usize = n - 1;
        while i > 0 {
            let j: usize = self.next_int(i + 1);
            v.swap(i, j);
            i -= 1;
        }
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

// Delivery ids are Strings here (the Java test used mixed Integer/String ids through Object).
fn ev(id: &str, ts: i64, kind: &str) -> Event<String> {
    Event { delivery_id: id.to_string(), timestamp: ts, kind: kind.to_string() }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<Event<String>> = vec![
        ev("1", 1573280047, "pickup"),
        ev("1", 1570320725, "dropoff"),
        ev("2", 1570321092, "pickup"),
        ev("3", 1570321212, "pickup"),
        ev("3", 1570322352, "dropoff"),
        ev("2", 1570323012, "dropoff"),
    ];
    let ok: bool = total_active_time(&prompt).is_err();
    t.check(
        1,
        ok,
        "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): an error",
    );

    let rest: Vec<Event<String>> = prompt[2..].to_vec();
    let mut result: i64 = total_active_time(&rest).unwrap_or(-1);
    t.check(
        2,
        result == 1920 && result == total_active_time_by_merging(&rest),
        &format!(
            "deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 = 1920 (not 1260) | Got: {}",
            result
        ),
    );

    let mut fixed: Vec<Event<String>> = Vec::new();
    fixed.push(ev("1", 1570320047, "pickup"));
    for e in prompt[1..].iter() {
        fixed.push(e.clone());
    }
    result = total_active_time(&fixed).unwrap_or(-1);
    t.check(
        3,
        result == 678 + 1920 && result == total_active_time_by_merging(&fixed),
        &format!(
            "with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: {}",
            result
        ),
    );

    let case_events: Vec<Vec<Event<String>>> = vec![
        vec![],
        vec![ev("1", 10, "pickup"), ev("1", 25, "dropoff")],
        // a gap in between is idle
        vec![ev("1", 10, "pickup"), ev("1", 20, "dropoff"), ev("2", 30, "pickup"), ev("2", 35, "dropoff")],
        // partial overlap
        vec![ev("1", 10, "pickup"), ev("2", 15, "pickup"), ev("1", 20, "dropoff"), ev("2", 30, "dropoff")],
        // same, shuffled
        vec![ev("2", 30, "dropoff"), ev("1", 20, "dropoff"), ev("2", 15, "pickup"), ev("1", 10, "pickup")],
        // back to back
        vec![ev("1", 10, "pickup"), ev("1", 20, "dropoff"), ev("2", 20, "pickup"), ev("2", 30, "dropoff")],
        // instantaneous
        vec![ev("1", 5, "pickup"), ev("1", 5, "dropoff")],
        vec![
            ev("a", 0, "pickup"),
            ev("b", 1, "pickup"),
            ev("c", 2, "pickup"),
            ev("c", 3, "dropoff"),
            ev("b", 4, "dropoff"),
            ev("a", 10, "dropoff"),
        ],
    ];
    let expecteds: Vec<i64> = vec![0, 15, 15, 20, 20, 20, 0, 10];
    let mut test_number: u32 = 3;
    for i in 0..case_events.len() {
        test_number += 1;
        let evs: &Vec<Event<String>> = &case_events[i];
        result = total_active_time(evs).unwrap_or(-1);
        t.check(
            test_number,
            result == expecteds[i] && result == total_active_time_by_merging(evs),
            &format!("{} events | Expected: {}, Got: {}", evs.len(), expecteds[i], result),
        );
    }

    let invalid: Vec<Vec<Event<String>>> = vec![
        vec![ev("1", 10, "pickup")],
        vec![ev("1", 10, "dropoff")],
        vec![ev("1", 10, "pickup"), ev("1", 12, "pickup"), ev("1", 20, "dropoff")],
        vec![ev("1", 10, "pickup"), ev("1", 20, "dropoff"), ev("1", 30, "dropoff")],
        vec![ev("1", 10, "pickup"), ev("1", 20, "teleport")],
        vec![ev("1", 20, "pickup"), ev("1", 10, "dropoff")],
    ];
    test_number += 1;
    let mut accepted: Vec<Vec<Event<String>>> = Vec::new();
    for evs in invalid.iter() {
        if total_active_time(evs).is_ok() {
            accepted.push(evs.clone());
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!(
            "unmatched, repeated, unknown or out-of-order events are errors | Accepted: {:?}",
            accepted
        ),
    );

    test_number += 1;
    let mut rng = Rng(179);
    let mut bad: Vec<Vec<Event<String>>> = Vec::new();
    for _round in 0..1000 {
        let mut evs: Vec<Event<String>> = Vec::new();
        let deliveries: usize = rng.next_int(9);
        for delivery in 0..deliveries {
            let start: i64 = rng.next_int(101) as i64;
            let id: String = delivery.to_string();
            evs.push(ev(&id, start, "pickup"));
            let end: i64 = start + rng.next_int(41) as i64;
            evs.push(ev(&id, end, "dropoff"));
        }
        rng.shuffle(&mut evs);
        let matches: bool = match total_active_time(&evs) {
            Ok(v) => v == total_active_time_by_merging(&evs),
            Err(_) => false,
        };
        if !matches {
            bad.push(evs);
        }
    }
    let first_bad: String = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1000 seeded random shuffled courier days equal the merged-intervals total | Bad: {}",
            first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
