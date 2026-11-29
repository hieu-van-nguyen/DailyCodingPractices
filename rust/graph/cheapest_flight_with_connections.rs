// This problem was asked by Airbnb.
//
// You are given a huge list of airline ticket prices between different cities
// around the world on a given day. These are all direct flights. Each element
// in the list has the format (source_city, destination, price).
//
// Consider a user who is willing to take up to k connections from their origin
// city A to their destination B. Find the cheapest fare possible for this
// journey and print the itinerary for that journey.
//
// For example, our traveler wants to go from JFK to LAX with up to 3
// connections, and our input flights are as follows:
//
// [
//     ('JFK', 'ATL', 150),
//     ('ATL', 'SFO', 400),
//     ('ORD', 'LAX', 200),
//     ('LAX', 'DFW', 80),
//     ('JFK', 'HKG', 800),
//     ('ATL', 'ORD', 90),
//     ('JFK', 'LAX', 500),
// ]
//
// Due to some improbably low flight prices, the cheapest itinerary would be
// JFK -> ATL -> ORD -> LAX, costing $440.
//
// (In Rust a flight is `Flight { source, destination, price }`.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A direct flight (source_city, destination, price).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Flight {
    pub source: String,
    pub destination: String,
    pub price: i64,
}

/// The cheapest fare and the cities visited, origin first.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Itinerary {
    pub price: i64,
    pub route: Vec<String>,
}

/// A journey with at most k connections uses at most k + 1 flights (connections are the stops in between).
/// That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for exactly
/// k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r flights,
/// and each round extends every route by one more flight, reading from the PREVIOUS round's table so a route
/// never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
/// may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
/// flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
///
/// Prices must not be negative (Err, as for a negative k). Origin = destination is a free trip of zero
/// flights. Returns Ok(None) if the destination cannot be reached within the limit. If several itineraries
/// tie, one of them is returned. Fares are summed with `checked_add` (overflow is an Err).
///
/// Time Complexity: O(k * F) for F flights, much better than enumerating routes
/// Space Complexity: O(k * C) to keep each round's predecessors, C cities
pub fn cheapest_itinerary(
    flights: &[Flight],
    origin: &str,
    destination: &str,
    k: i32,
) -> Result<Option<Itinerary>, String> {
    if k < 0 {
        return Err("k must not be negative".to_string());
    }
    for flight in flights.iter() {
        if flight.price < 0 {
            return Err("prices must not be negative".to_string());
        }
    }
    if origin == destination {
        return Ok(Some(Itinerary { price: 0, route: vec![origin.to_string()] }));
    }

    let mut best: HashMap<String, i64> = HashMap::new();
    best.insert(origin.to_string(), 0);
    // history[r][city] = previous city on the best route using r + 1 flights
    let mut history: Vec<HashMap<String, String>> = Vec::new();
    let rounds: usize = (k as usize) + 1;
    for _round in 0..rounds {
        let mut updated: HashMap<String, i64> = best.clone();
        let mut came_from: HashMap<String, String> = HashMap::new();
        for flight in flights.iter() {
            let source_fare: i64 = match best.get(&flight.source) {
                Some(&fare) => fare,
                None => continue,
            };
            let candidate: i64 = match source_fare.checked_add(flight.price) {
                Some(c) => c,
                None => return Err("arithmetic overflow".to_string()),
            };
            let better: bool = match updated.get(&flight.destination) {
                Some(&current) => candidate < current,
                None => true,
            };
            if better {
                updated.insert(flight.destination.clone(), candidate);
                came_from.insert(flight.destination.clone(), flight.source.clone());
            }
        }
        best = updated;
        history.push(came_from);
    }

    if !best.contains_key(destination) {
        return Ok(None);
    }
    // Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
    let mut route: Vec<String> = Vec::new();
    route.push(destination.to_string());
    let mut city: String = destination.to_string();
    let mut round_index: i64 = history.len() as i64 - 1;
    while city.as_str() != origin {
        while !history[round_index as usize].contains_key(&city) {
            round_index -= 1;
        }
        let previous: String = history[round_index as usize].get(&city).unwrap().clone();
        city = previous;
        round_index -= 1;
        route.push(city.clone());
    }
    route.reverse();
    let price: i64 = *best.get(destination).unwrap();
    Ok(Some(Itinerary { price, route }))
}

/// Prints the cheapest itinerary and fare, as the prompt asks (to standard output).
pub fn print_itinerary(flights: &[Flight], origin: &str, destination: &str, k: i32) -> Result<(), String> {
    let mut out = String::new();
    print_itinerary_to(flights, origin, destination, k, &mut out)?;
    print!("{}", out);
    Ok(())
}

/// Appends the cheapest itinerary and fare to the given buffer, one line terminated by "\n".
pub fn print_itinerary_to(
    flights: &[Flight],
    origin: &str,
    destination: &str,
    k: i32,
    out: &mut String,
) -> Result<(), String> {
    let result = cheapest_itinerary(flights, origin, destination, k)?;
    match result {
        None => {
            out.push_str(&format!(
                "No journey from {} to {} with at most {} connections\n",
                origin, destination, k
            ));
        }
        Some(itinerary) => {
            out.push_str(&format!("{}, costing ${}\n", itinerary.route.join(" -> "), itinerary.price));
        }
    }
    Ok(())
}

/// Independent oracle: depth-first search over every walk of at most k + 1 flights. Returns the cheapest fare,
/// or None when the destination cannot be reached.
pub fn cheapest_fare_by_enumeration(flights: &[Flight], origin: &str, destination: &str, k: i32) -> Option<i64> {
    if origin == destination {
        return Some(0);
    }
    let mut outgoing: HashMap<String, Vec<usize>> = HashMap::new();
    for (i, flight) in flights.iter().enumerate() {
        outgoing.entry(flight.source.clone()).or_insert_with(Vec::new).push(i);
    }
    let mut best: Option<i64> = None;
    walk(flights, &outgoing, destination, k, origin, 0, 0, &mut best);
    best
}

fn walk(
    flights: &[Flight],
    outgoing: &HashMap<String, Vec<usize>>,
    destination: &str,
    k: i32,
    city: &str,
    spent: i64,
    flights_used: i32,
    best: &mut Option<i64>,
) {
    if city == destination {
        let improves = match *best {
            None => true,
            Some(b) => spent < b,
        };
        if improves {
            *best = Some(spent);
        }
        return;
    }
    if flights_used == k + 1 {
        return;
    }
    if let Some(list) = outgoing.get(city) {
        for &idx in list.iter() {
            let flight = &flights[idx];
            walk(
                flights,
                outgoing,
                destination,
                k,
                flight.destination.as_str(),
                spent + flight.price,
                flights_used + 1,
                best,
            );
        }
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

fn f(source: &str, destination: &str, price: i64) -> Flight {
    Flight { source: source.to_string(), destination: destination.to_string(), price }
}

fn it(price: i64, route: &[&str]) -> Itinerary {
    let mut cities: Vec<String> = Vec::new();
    for c in route.iter() {
        cities.push(c.to_string());
    }
    Itinerary { price, route: cities }
}

/// cheapest_itinerary for inputs that are known to be valid (an Err would be a test bug and reads as "none").
fn best_of(flights: &[Flight], origin: &str, destination: &str, k: i32) -> Option<Itinerary> {
    cheapest_itinerary(flights, origin, destination, k).unwrap_or(None)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let flights: Vec<Flight> = vec![
        f("JFK", "ATL", 150),
        f("ATL", "SFO", 400),
        f("ORD", "LAX", 200),
        f("LAX", "DFW", 80),
        f("JFK", "HKG", 800),
        f("ATL", "ORD", 90),
        f("JFK", "LAX", 500),
    ];
    let mut result: Option<Itinerary> = best_of(&flights, "JFK", "LAX", 3);
    t.check(
        1,
        result == Some(it(440, &["JFK", "ATL", "ORD", "LAX"])),
        &format!("prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: {:?}", result),
    );

    result = best_of(&flights, "JFK", "LAX", 1);
    t.check(
        2,
        result == Some(it(500, &["JFK", "LAX"])),
        &format!(
            "with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: {:?}",
            result
        ),
    );

    result = best_of(&flights, "JFK", "LAX", 0);
    t.check(
        3,
        result == Some(it(500, &["JFK", "LAX"])),
        &format!("no connections: the direct flight | Got: {:?}", result),
    );

    t.check(
        4,
        best_of(&flights, "JFK", "DFW", 1) == Some(it(580, &["JFK", "LAX", "DFW"]))
            && best_of(&flights, "JFK", "DFW", 3) == Some(it(520, &["JFK", "ATL", "ORD", "LAX", "DFW"])),
        "the limit changes the answer: 580 via one connection, 520 with three",
    );
    t.check(
        5,
        best_of(&flights, "DFW", "JFK", 5).is_none() && best_of(&flights, "JFK", "XXX", 5).is_none(),
        "no route (wrong direction, unknown city)",
    );
    t.check(6, best_of(&flights, "JFK", "JFK", 0) == Some(it(0, &["JFK"])), "already there");

    let mut printed = String::new();
    let first = print_itinerary_to(&flights, "JFK", "LAX", 3, &mut printed);
    let second = print_itinerary_to(&flights, "LAX", "JFK", 3, &mut printed);
    t.check(
        7,
        first.is_ok()
            && second.is_ok()
            && printed
                == "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n",
        &format!(
            "the itinerary is printed in the prompt's style | Got: \"{}\"",
            printed.replace("\n", "\\n")
        ),
    );

    let mut errors: u32 = 0;
    if cheapest_itinerary(&flights, "JFK", "LAX", -1).is_ok() {
        errors += 1;
    }
    let negative: Vec<Flight> = vec![f("A", "B", -5)];
    if cheapest_itinerary(&negative, "A", "B", 1).is_ok() {
        errors += 1;
    }
    t.check(8, errors == 0, "negative k or negative prices are rejected (Err, Java IllegalArgumentException)");

    let mut rng = Rng(153);
    let mut bad: u32 = 0;
    let mut reachable: u32 = 0;
    let mut unreachable: u32 = 0;
    for _round in 0..1500 {
        let city_count = (rng.next_int(5) + 2) as usize;
        let mut cities: Vec<String> = Vec::new();
        for i in 0..city_count {
            cities.push(((65 + i as u8) as char).to_string());
        }
        let mut data: Vec<Flight> = Vec::new();
        let flight_count = rng.next_int(13);
        for _i in 0..flight_count {
            let s = rng.next_int(city_count as u32) as usize;
            let d = rng.next_int(city_count as u32) as usize;
            let p = rng.next_int(21) as i64;
            data.push(f(&cities[s], &cities[d], p));
        }
        let origin: String = cities[rng.next_int(city_count as u32) as usize].clone();
        let destination: String = cities[rng.next_int(city_count as u32) as usize].clone();
        let k = rng.next_int(5) as i32;
        let found: Option<Itinerary> = best_of(&data, &origin, &destination, k);
        let expected: Option<i64> = cheapest_fare_by_enumeration(&data, &origin, &destination, k);
        if expected.is_some() {
            reachable += 1;
        } else {
            unreachable += 1;
        }
        let mut valid = true;
        if let Some(found_it) = &found {
            let route: &Vec<String> = &found_it.route;
            let mut total: i64 = 0;
            let mut real_legs = true;
            let mut i: usize = 0;
            while i + 1 < route.len() {
                let mut cheapest: i64 = i64::MAX;
                for fl in data.iter() {
                    if fl.source == route[i] && fl.destination == route[i + 1] {
                        cheapest = cheapest.min(fl.price);
                    }
                }
                if cheapest == i64::MAX {
                    real_legs = false;
                } else {
                    total += cheapest;
                }
                i += 1;
            }
            valid = route[0] == origin
                && route[route.len() - 1] == destination
                && (route.len() as i64) - 1 <= (k as i64) + 1
                && real_legs
                && total == found_it.price;
        }
        let found_price: Option<i64> = match &found {
            Some(x) => Some(x.price),
            None => None,
        };
        if found_price != expected || !valid {
            bad += 1;
        }
    }
    let ok = bad == 0 && reachable > 200 && unreachable > 100;
    t.check(
        9,
        ok,
        &format!(
            "1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real flights within the limit that add up to it ({} reachable, {} not) | Bad: {}",
            reachable, unreachable, bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
