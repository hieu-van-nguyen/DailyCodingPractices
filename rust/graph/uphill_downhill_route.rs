// This problem was asked by Square.
//
// A competitive runner would like to create a route that starts and ends at
// his house, with the condition that the route goes entirely uphill at first,
// and then entirely downhill.
//
// Given a dictionary of places of the form {location: elevation}, and a
// dictionary mapping paths between some of these locations to their
// corresponding distances, find the length of the shortest route satisfying
// the condition above. Assume the runner's home is location 0.
//
// For example, suppose you are given the following input (in Rust, a
// HashMap<i32, i32> of elevations and a BTreeMap<Segment, i64> of paths,
// where Segment { from: a, to: b } is the run from a to b):
//
// elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
// paths = {
//     (0, 1): 10,
//     (0, 2): 8,
//     (0, 3): 15,
//     (1, 3): 12,
//     (2, 4): 10,
//     (3, 4): 5,
//     (3, 0): 17,
//     (4, 0): 10
// }
//
// In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
// distance of 28.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BTreeMap, BinaryHeap, HashMap};

/// A directed path from one place to another: the run from `from` to `to`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Segment {
    pub from: i32,
    pub to: i32,
}

#[derive(Debug, Clone, Copy)]
struct Leg {
    to: i32,
    length: i64,
}

fn shortest_distances(source: i32, adjacency: &HashMap<i32, Vec<Leg>>) -> Result<HashMap<i32, i64>, String> {
    let mut distance: HashMap<i32, i64> = HashMap::new();
    distance.insert(source, 0);
    let mut heap: BinaryHeap<Reverse<(i64, i64)>> = BinaryHeap::new();
    heap.push(Reverse((0, source as i64)));
    while let Some(Reverse((d, node_id))) = heap.pop() {
        let node = node_id as i32;
        let known_here: i64 = distance[&node];
        if d > known_here {
            continue;
        }
        if let Some(legs) = adjacency.get(&node) {
            for leg in legs.iter() {
                let candidate = match d.checked_add(leg.length) {
                    Some(value) => value,
                    None => return Err("integer overflow".to_string()),
                };
                let better = match distance.get(&leg.to) {
                    Some(&known) => candidate < known,
                    None => true,
                };
                if better {
                    distance.insert(leg.to, candidate);
                    heap.push(Reverse((candidate, leg.to as i64)));
                }
            }
        }
    }
    Ok(distance)
}

fn elevation(elevations: &HashMap<i32, i32>, place: i32) -> Result<i32, String> {
    match elevations.get(&place) {
        Some(&value) => Ok(value),
        None => Err(format!("no elevation for place {}", place)),
    }
}

/// A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
/// halves do not interact, so the best route through t costs
/// (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
/// minimum over every turning point t other than home. Each half is a Dijkstra search:
/// - climb: from home, using only paths that go to a strictly higher place;
/// - descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
///   which gives the distance of every place's descent to home.
///
/// Paths are directed, Segment { from: a, to: b } meaning the run from a to b, and a path between places at the
/// same elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg,
/// so home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
/// forbid it).
///
/// A negative path length returns Err; a path endpoint without an elevation returns Err. Lengths are i64 and
/// sums use `checked_add` (Err on overflow).
///
/// Returns Ok(Some(length)) of the shortest valid route, or Ok(None) if none exists.
///
/// Time Complexity: O(E log V)
/// Space Complexity: O(V + E)
pub fn shortest_uphill_downhill_route(
    elevations: &HashMap<i32, i32>,
    paths: &BTreeMap<Segment, i64>,
    home: i32,
) -> Result<Option<i64>, String> {
    let mut uphill: HashMap<i32, Vec<Leg>> = HashMap::new();
    let mut downhill_reversed: HashMap<i32, Vec<Leg>> = HashMap::new();
    for (segment, &length) in paths.iter() {
        let a = segment.from;
        let b = segment.to;
        if length < 0 {
            return Err("path lengths must not be negative".to_string());
        }
        let elevation_b = elevation(elevations, b)?;
        let elevation_a = elevation(elevations, a)?;
        if elevation_b > elevation_a {
            uphill.entry(a).or_insert_with(Vec::new).push(Leg { to: b, length: length });
        } else if elevation_b < elevation_a {
            downhill_reversed.entry(b).or_insert_with(Vec::new).push(Leg { to: a, length: length });
        }
    }

    let climb = shortest_distances(home, &uphill)?;
    let descent = shortest_distances(home, &downhill_reversed)?;
    let mut best: Option<i64> = None;
    for (&t, &climb_cost) in climb.iter() {
        if t != home {
            if let Some(&descent_cost) = descent.get(&t) {
                let total = match climb_cost.checked_add(descent_cost) {
                    Some(value) => value,
                    None => return Err("integer overflow".to_string()),
                };
                let improves = match best {
                    Some(current) => total < current,
                    None => true,
                };
                if improves {
                    best = Some(total);
                }
            }
        }
    }
    Ok(best)
}

/// Same as `shortest_uphill_downhill_route` with home = location 0.
pub fn shortest_uphill_downhill_route_from_zero(
    elevations: &HashMap<i32, i32>,
    paths: &BTreeMap<Segment, i64>,
) -> Result<Option<i64>, String> {
    shortest_uphill_downhill_route(elevations, paths, 0)
}

/// Independent oracle: depth-first enumeration of every walk that climbs and then descends, recording each
/// arrival back home. Elevation strictly changes along every step of a phase, so each walk is finite.
pub fn shortest_uphill_downhill_route_by_enumeration(
    elevations: &HashMap<i32, i32>,
    paths: &BTreeMap<Segment, i64>,
    home: i32,
) -> Result<Option<i64>, String> {
    let mut outgoing: HashMap<i32, Vec<Leg>> = HashMap::new();
    for (segment, &length) in paths.iter() {
        outgoing
            .entry(segment.from)
            .or_insert_with(Vec::new)
            .push(Leg { to: segment.to, length: length });
    }
    let mut best: Option<i64> = None;
    walk(elevations, &outgoing, home, home, 0, true, 0, &mut best)?;
    Ok(best)
}

pub fn shortest_uphill_downhill_route_by_enumeration_from_zero(
    elevations: &HashMap<i32, i32>,
    paths: &BTreeMap<Segment, i64>,
) -> Result<Option<i64>, String> {
    shortest_uphill_downhill_route_by_enumeration(elevations, paths, 0)
}

fn walk(
    elevations: &HashMap<i32, i32>,
    outgoing: &HashMap<i32, Vec<Leg>>,
    home: i32,
    place: i32,
    travelled: i64,
    climbing: bool,
    edges: i32,
    best: &mut Option<i64>,
) -> Result<(), String> {
    if !climbing && place == home && edges > 0 {
        let improves = match *best {
            Some(current) => travelled < current,
            None => true,
        };
        if improves {
            *best = Some(travelled);
        }
        return Ok(());
    }
    if let Some(legs) = outgoing.get(&place) {
        for leg in legs.iter() {
            let here = elevation(elevations, place)?;
            let there = elevation(elevations, leg.to)?;
            if there > here && climbing {
                walk(elevations, outgoing, home, leg.to, travelled + leg.length, true, edges + 1, best)?;
            } else if there < here && edges > 0 {
                walk(elevations, outgoing, home, leg.to, travelled + leg.length, false, edges + 1, best)?;
            }
        }
    }
    Ok(())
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

/// Elevations of places 0, 1, 2, ... in order.
fn elev(values: &[i32]) -> HashMap<i32, i32> {
    let mut map: HashMap<i32, i32> = HashMap::new();
    for (i, &value) in values.iter().enumerate() {
        map.insert(i as i32, value);
    }
    map
}

/// Paths from triples (from, to, length).
fn paths(triples: &[(i64, i64, i64)]) -> BTreeMap<Segment, i64> {
    let mut map: BTreeMap<Segment, i64> = BTreeMap::new();
    for &(from, to, length) in triples.iter() {
        map.insert(Segment { from: from as i32, to: to as i32 }, length);
    }
    map
}

fn p(from: i64, to: i64, length: i64) -> (i64, i64, i64) {
    (from, to, length)
}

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
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let elevations = elev(&[5, 25, 15, 20, 10]);
    let prompt = paths(&[
        p(0, 1, 10),
        p(0, 2, 8),
        p(0, 3, 15),
        p(1, 3, 12),
        p(2, 4, 10),
        p(3, 4, 5),
        p(3, 0, 17),
        p(4, 0, 10),
    ]);
    let mut result: Option<i64> = shortest_uphill_downhill_route_from_zero(&elevations, &prompt).unwrap();
    t.check(
        1,
        result == Some(28),
        &format!("prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: {:?}", result),
    );

    result = shortest_uphill_downhill_route_from_zero(&elevations, &paths(&[p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)]))
        .unwrap();
    t.check(
        2,
        result == Some(39),
        &format!("only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: {:?}", result),
    );

    result = shortest_uphill_downhill_route_from_zero(&elev(&[5, 9]), &paths(&[p(0, 1, 4), p(1, 0, 6)])).unwrap();
    t.check(3, result == Some(10), &format!("up to one place and straight back | Got: {:?}", result));

    result = shortest_uphill_downhill_route_from_zero(&elev(&[5, 9]), &paths(&[p(0, 1, 4)])).unwrap();
    t.check(4, result.is_none(), &format!("no way back | Got: {:?}", result));

    result = shortest_uphill_downhill_route_from_zero(&elev(&[5, 9]), &paths(&[p(1, 0, 4)])).unwrap();
    t.check(5, result.is_none(), &format!("no way up | Got: {:?}", result));

    result = shortest_uphill_downhill_route_from_zero(&elev(&[5, 5]), &paths(&[p(0, 1, 1), p(1, 0, 1)])).unwrap();
    t.check(
        6,
        result.is_none(),
        &format!("paths between equal elevations are neither up nor down | Got: {:?}", result),
    );

    result = shortest_uphill_downhill_route_from_zero(&elev(&[5]), &paths(&[])).unwrap();
    t.check(
        7,
        result.is_none(),
        &format!("home alone: no route (a route needs a climb) | Got: {:?}", result),
    );

    // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
    result = shortest_uphill_downhill_route_from_zero(
        &elev(&[0, 5, 9]),
        &paths(&[p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)]),
    )
    .unwrap();
    t.check(
        8,
        result == Some(4),
        &format!("the best turning point is not the highest place | Got: {:?}", result),
    );

    // The climb and the descent may pass through the same middle place.
    result = shortest_uphill_downhill_route_from_zero(
        &elev(&[0, 5, 9]),
        &paths(&[p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)]),
    )
    .unwrap();
    t.check(9, result == Some(2), &format!("up 0 -> 1 and straight back down | Got: {:?}", result));

    let raised = shortest_uphill_downhill_route_from_zero(&elev(&[1, 2]), &paths(&[p(0, 1, -1)])).is_err();
    t.check(10, raised, "a negative path length is rejected (Err, the Java IllegalArgumentException)");

    let mut rng = Rng(114);
    let mut bad: u32 = 0;
    let mut found: u32 = 0;
    let mut missing: u32 = 0;
    for _round in 0..1500 {
        let n: usize = 1 + rng.next_int(7);
        let mut elev_map: HashMap<i32, i32> = HashMap::new();
        for i in 0..n {
            let e = rng.next_int(7) as i32;
            elev_map.insert(i as i32, e);
        }
        let mut data: BTreeMap<Segment, i64> = BTreeMap::new();
        let count: usize = rng.next_int(15);
        for _i in 0..count {
            let a = rng.next_int(n) as i32;
            let b = rng.next_int(n) as i32;
            if a != b {
                let length = (1 + rng.next_int(9)) as i64;
                data.insert(Segment { from: a, to: b }, length);
            }
        }
        let fast: Option<i64> = shortest_uphill_downhill_route_from_zero(&elev_map, &data).unwrap();
        if fast.is_some() {
            found += 1;
        } else {
            missing += 1;
        }
        let oracle: Option<i64> = shortest_uphill_downhill_route_by_enumeration_from_zero(&elev_map, &data).unwrap();
        if fast != oracle {
            bad += 1;
        }
    }
    t.check(
        11,
        bad == 0 && found > 100 && missing > 100,
        &format!(
            "1500 seeded random maps match enumerating every up-then-down walk ({} with a route, {} without) | Bad: {}",
            found, missing, bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
