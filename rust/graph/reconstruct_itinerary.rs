// This problem was asked by Facebook.
//
// Given an unordered list of flights taken by someone, each represented as
// (origin, destination) pairs, and a starting airport, compute the
// person's itinerary. If no such itinerary exists, return null. If there
// are multiple possible itineraries, return the lexicographically smallest
// one. All flights must be used in the itinerary.
//
// For example, given the list of flights
// [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
// starting airport 'YUL', you should return the list
// ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
//
// Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
// airport 'COM', you should return null.
//
// Given the list of flights
// [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
// 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
// ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
// one is lexicographically smaller.
//
// (Rust: each flight is an (origin, destination) pair of Strings; "null" is None.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

/// This is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm builds such
/// a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to the route
/// only once it has no unused outgoing edges left, which -- after reversing -- produces a valid Eulerian path.
/// Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm always explore
/// the lexicographically smallest next hop first, which yields the lexicographically smallest overall route
/// among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do not overflow
/// the call stack.
///
/// Returns None if no itinerary uses every flight.
///
/// Time Complexity: O(E log E), where E is the number of flights
/// Space Complexity: O(E)
pub fn find_itinerary(flights: &[(String, String)], start: &str) -> Option<Vec<String>> {
    let mut graph: HashMap<String, BinaryHeap<Reverse<String>>> = HashMap::new();
    for flight in flights.iter() {
        graph
            .entry(flight.0.clone())
            .or_insert_with(BinaryHeap::new)
            .push(Reverse(flight.1.clone()));
    }

    let mut route: Vec<String> = Vec::new();
    let mut stack: Vec<String> = Vec::new();
    stack.push(start.to_string());
    loop {
        let top: String = match stack.last() {
            Some(x) => x.clone(),
            None => break,
        };
        let mut next: Option<String> = None;
        if let Some(heap) = graph.get_mut(&top) {
            if let Some(Reverse(dest)) = heap.pop() {
                next = Some(dest);
            }
        }
        match next {
            Some(dest) => stack.push(dest),
            None => {
                let popped: String = stack.pop().unwrap();
                route.push(popped);
            }
        }
    }
    route.reverse();

    if route.len() != flights.len() + 1 {
        return None;
    }
    Some(route)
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

fn fl(list: &[(&str, &str)]) -> Vec<(String, String)> {
    let mut out: Vec<(String, String)> = Vec::new();
    for pair in list.iter() {
        out.push((pair.0.to_string(), pair.1.to_string()));
    }
    out
}

fn strs(list: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in list.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let flight_lists: Vec<Vec<(String, String)>> = vec![
        fl(&[("SFO", "HKO"), ("YYZ", "SFO"), ("YUL", "YYZ"), ("HKO", "ORD")]),
        fl(&[("SFO", "COM"), ("COM", "YYZ")]),
        fl(&[("A", "B"), ("A", "C"), ("B", "C"), ("C", "A")]),
        fl(&[]), // no flights at all -- itinerary is just the start
    ];
    let starts: [&str; 4] = ["YUL", "COM", "A", "X"];
    let expecteds: Vec<Option<Vec<String>>> = vec![
        Some(strs(&["YUL", "YYZ", "SFO", "HKO", "ORD"])),
        None,
        Some(strs(&["A", "B", "C", "A", "C"])),
        Some(strs(&["X"])),
    ];

    let mut number: u32 = 0;
    for i in 0..flight_lists.len() {
        number += 1;
        let result: Option<Vec<String>> = find_itinerary(&flight_lists[i], starts[i]);
        let ok: bool = result == expecteds[i];
        t.check(
            number,
            ok,
            &format!(
                "flights={:?}, start={} | Expected: {:?}, Got: {:?}",
                flight_lists[i], starts[i], expecteds[i], result
            ),
        );
    }

    // Extra: a 100000-flight chain (deep for a recursive solution) and a round trip.
    number += 1;
    let mut chain: Vec<(String, String)> = Vec::new();
    for i in 0..100_000usize {
        chain.push((format!("N{}", i), format!("N{}", i + 1)));
    }
    let chain_route: Option<Vec<String>> = find_itinerary(&chain, "N0");
    let chain_ok: bool = match &chain_route {
        Some(r) => r.len() == 100_001 && r[100_000] == "N100000",
        None => false,
    };
    t.check(number, chain_ok, "a 100000-flight chain is handled without recursion");

    number += 1;
    let round_trip_ok: bool =
        find_itinerary(&fl(&[("A", "B"), ("B", "A")]), "A") == Some(strs(&["A", "B", "A"]));
    let disconnected_null: bool = find_itinerary(&fl(&[("A", "B"), ("C", "D")]), "A").is_none();
    t.check(
        number,
        round_trip_ok && disconnected_null,
        "a round trip works; flights that cannot all be used (disconnected) give null",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
