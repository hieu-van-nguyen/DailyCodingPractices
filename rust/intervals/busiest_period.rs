// This problem was asked by Amazon.
//
// You are given a list of data entries that represent entries and exits of
// groups of people into a building. An entry looks like this:
//
// {"timestamp": 1526579928, count: 3, "type": "enter"}
//
// This means 3 people entered the building. An exit looks like this:
//
// {"timestamp": 1526580382, count: 2, "type": "exit"}
//
// This means that 2 people exited the building. timestamp is in Unix time.
//
// Find the busiest period in the building, that is, the time with the most
// people in the building. Return it as a pair of (start, end) timestamps.
// You can assume the building always starts off and ends up empty, i.e.
// with 0 people inside.
//
// (The prompt's example writes `count` without quotes; the key is "count"
// in the data used here. In Rust each entry is an Entry struct with the
// fields timestamp, count and kind.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeMap;

/// One data entry: `kind` is "enter" or "exit" (anything other than "enter" counts as an exit).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Entry {
    pub timestamp: i64,
    pub count: i64,
    pub kind: String,
}

/// Sweep line. Events are grouped by timestamp and sorted; after applying *every* event at one timestamp
/// the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is a
/// candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
/// counts, so a momentary enters-first peak that never really existed is not reported.
///
/// Returns Some((start, end)) of the first period (earliest) that holds the maximum occupancy, or None for no
/// entries. The input need not be sorted and is not modified. Err on arithmetic overflow (Java: addExact
/// throwing ArithmeticException).
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn busiest_period(entries: &[Entry]) -> Result<Option<(i64, i64)>, String> {
    if entries.is_empty() {
        return Ok(None);
    }

    let mut net_change: BTreeMap<i64, i64> = BTreeMap::new();
    for entry in entries.iter() {
        let delta: i64 = if entry.kind == "enter" { entry.count } else { -entry.count };
        let current: i64 = match net_change.get(&entry.timestamp) {
            Some(v) => *v,
            None => 0,
        };
        let updated: i64 = match current.checked_add(delta) {
            Some(v) => v,
            None => return Err("long overflow".to_string()),
        };
        net_change.insert(entry.timestamp, updated);
    }

    let mut timestamps: Vec<i64> = Vec::new();
    for ts in net_change.keys() {
        timestamps.push(*ts);
    }
    let mut occupancy: i64 = 0;
    let mut best_count: i64 = -1;
    let mut best_period: Option<(i64, i64)> = None;
    let mut i: usize = 0;
    while i + 1 < timestamps.len() {
        let timestamp: i64 = timestamps[i];
        occupancy += net_change[&timestamp];
        if occupancy > best_count {
            best_count = occupancy;
            best_period = Some((timestamp, timestamps[i + 1]));
        }
        i += 1;
    }
    Ok(best_period)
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

fn enter(ts: i64, count: i64) -> Entry {
    Entry { timestamp: ts, count: count, kind: "enter".to_string() }
}

fn leave(ts: i64, count: i64) -> Entry {
    Entry { timestamp: ts, count: count, kind: "exit".to_string() }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
    let entries: Vec<Entry> = vec![enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4)];
    let result: Option<(i64, i64)> = busiest_period(&entries).unwrap();
    t.check(
        1,
        result == Some((3, 5)),
        &format!("single peak | Expected: (3, 5), Got: {:?}", result),
    );

    let shuffled: Vec<Entry> = vec![leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)];
    let snapshot: Vec<Entry> = shuffled.clone();
    let result: Option<(i64, i64)> = busiest_period(&shuffled).unwrap();
    t.check(
        2,
        result == Some((3, 5)) && shuffled == snapshot,
        &format!("unsorted input, input unchanged | Got: {:?}", result),
    );

    // Two equal peaks -> the earliest is returned.
    let entries: Vec<Entry> = vec![enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2)];
    let result: Option<(i64, i64)> = busiest_period(&entries).unwrap();
    t.check(
        3,
        result == Some((1, 3)),
        &format!("tie goes to the earliest period | Expected: (1, 3), Got: {:?}", result),
    );

    // At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
    // would see a phantom peak of 5.
    let entries: Vec<Entry> = vec![enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3)];
    let result: Option<(i64, i64)> = busiest_period(&entries).unwrap();
    t.check(
        4,
        result == Some((4, 9)),
        &format!("simultaneous enter/exit uses the net change | Expected: (4, 9), Got: {:?}", result),
    );

    let no_entries: Vec<Entry> = Vec::new();
    t.check(5, busiest_period(&no_entries).unwrap().is_none(), "no entries | Expected: None");

    let result: Option<(i64, i64)> = busiest_period(&[enter(10, 4), leave(20, 4)]).unwrap();
    t.check(
        6,
        result == Some((10, 20)),
        &format!("a single visit | Expected: (10, 20), Got: {:?}", result),
    );

    // Realistic Unix timestamps.
    let entries: Vec<Entry> = vec![
        enter(1526579928, 3),
        enter(1526580000, 1),
        leave(1526580382, 2),
        leave(1526580500, 2),
    ];
    let result: Option<(i64, i64)> = busiest_period(&entries).unwrap();
    t.check(
        7,
        result == Some((1526580000, 1526580382)),
        &format!("Unix timestamps | Got: {:?}", result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
