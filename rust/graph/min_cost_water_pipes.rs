// This problem was asked by Samsung.
//
// A group of houses is connected to the main water plant by means of a set of
// pipes. A house can either be connected by a set of pipes extending directly
// to the plant, or indirectly by a pipe to a nearby house which is otherwise
// connected.
//
// For example, here is a possible configuration, where A, B, and C are
// houses, and arrows represent pipes:
//
// A <--> B <--> C <--> plant
//
// Each pipe has an associated cost, which the utility company would like to
// minimize. Given an undirected graph of pipe connections, return the lowest
// cost configuration of pipes such that each house has access to water.
//
// In the following setup, for example, we can remove all but the pipes from
// plant to A, plant to B, and B to C, for a total cost of 16.
//
// pipes = {
//     'plant': {'A': 1, 'B': 5, 'C': 20},
//     'A': {'C': 15},
//     'B': {'C': 10},
//     'C': {}
// }
//
// (In Rust the pipes are a BTreeMap<String, BTreeMap<String, i32>> with the same shape.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet, BinaryHeap, HashSet};

type Pipes = BTreeMap<String, BTreeMap<String, i32>>;

/// One chosen pipe between two places.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Pipe {
    pub a: String,
    pub b: String,
    pub cost: i32,
}

/// Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple).
#[derive(Debug, Clone)]
pub struct PipeResult {
    pub cost: i64,
    pub chosen: Vec<Pipe>,
}

/// Heap entry ordered by (cost, a, b); the derived ordering compares the fields in declaration order.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
struct Candidate {
    cost: i32,
    a: String,
    b: String,
}

fn merge_min(adjacency: &mut Pipes, a: &str, b: &str, cost: i32) {
    let inner = adjacency.get_mut(a).unwrap();
    let slot = inner.entry(b.to_string()).or_insert(cost);
    if cost < *slot {
        *slot = cost;
    }
}

/// Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
/// of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
/// any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
/// leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
///
/// `pipes` is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
/// or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
/// neighbour are included. Costs must not be negative. Heap ties are broken by the places' names
/// (Python's repr), which keeps the result deterministic.
///
/// Returns the total cost (an i64) and the chosen pipes. Returns `Err` if `plant` is not in the graph, a cost
/// is negative, or some house cannot be reached from the plant.
///
/// Time Complexity: O(E log V)
/// Space Complexity: O(V + E)
pub fn min_cost_pipes(pipes: &Pipes, plant: &str) -> Result<PipeResult, String> {
    let mut adjacency: Pipes = BTreeMap::new();
    for (a, neighbours) in pipes.iter() {
        adjacency.entry(a.clone()).or_insert_with(BTreeMap::new);
        for (b, &cost) in neighbours.iter() {
            if cost < 0 {
                return Err("pipe costs must not be negative".to_string());
            }
            adjacency.entry(b.clone()).or_insert_with(BTreeMap::new);
            merge_min(&mut adjacency, a, b, cost);
            merge_min(&mut adjacency, b, a, cost);
        }
    }
    if !adjacency.contains_key(plant) {
        return Err(format!("'{}' is not in the pipe graph", plant));
    }

    let mut connected: HashSet<String> = HashSet::new();
    connected.insert(plant.to_string());
    let mut heap: BinaryHeap<Reverse<Candidate>> = BinaryHeap::new();
    for (name, &cost) in adjacency.get(plant).unwrap().iter() {
        heap.push(Reverse(Candidate { cost, a: plant.to_string(), b: name.clone() }));
    }
    let mut chosen: Vec<Pipe> = Vec::new();
    let mut total: i64 = 0;
    while !heap.is_empty() && connected.len() < adjacency.len() {
        let Reverse(best) = heap.pop().unwrap();
        if connected.contains(&best.b) {
            continue;
        }
        connected.insert(best.b.clone());
        chosen.push(Pipe { a: best.a.clone(), b: best.b.clone(), cost: best.cost });
        total += best.cost as i64;
        let next_hops: Vec<(String, i32)> = adjacency
            .get(&best.b)
            .unwrap()
            .iter()
            .map(|(k, v)| (k.clone(), *v))
            .collect();
        for (name, cost) in next_hops {
            if !connected.contains(&name) {
                heap.push(Reverse(Candidate { cost, a: best.b.clone(), b: name }));
            }
        }
    }

    if connected.len() < adjacency.len() {
        let mut missing: BTreeSet<String> = BTreeSet::new();
        for place in adjacency.keys() {
            if !connected.contains(place) {
                missing.insert(format!("'{}'", place));
            }
        }
        let listed: Vec<String> = missing.iter().cloned().collect();
        return Err(format!("houses [{}] cannot be reached from the plant", listed.join(", ")));
    }
    Ok(PipeResult { cost: total, chosen })
}

/// Convenience overload with the default plant name "plant".
pub fn min_cost_pipes_default(pipes: &Pipes) -> Result<PipeResult, String> {
    min_cost_pipes(pipes, "plant")
}

fn unordered_pair(a: &str, b: &str) -> (String, String) {
    if a <= b {
        (a.to_string(), b.to_string())
    } else {
        (b.to_string(), a.to_string())
    }
}

/// Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns None
/// if no subset connects every place to the plant.
pub fn min_cost_pipes_brute_force(pipes: &Pipes, plant: &str) -> Option<i64> {
    let mut edges: BTreeMap<(String, String), i32> = BTreeMap::new();
    for (a, neighbours) in pipes.iter() {
        for (b, &cost) in neighbours.iter() {
            let key = unordered_pair(a, b);
            let slot = edges.entry(key).or_insert(cost);
            if cost < *slot {
                *slot = cost;
            }
        }
    }
    let mut nodes: BTreeSet<String> = BTreeSet::new();
    nodes.insert(plant.to_string());
    for (a, neighbours) in pipes.iter() {
        nodes.insert(a.clone());
        for b in neighbours.keys() {
            nodes.insert(b.clone());
        }
    }
    let edge_list: Vec<((String, String), i32)> = edges.iter().map(|(k, v)| (k.clone(), *v)).collect();
    let mut best: Option<i64> = None;
    let total_masks: usize = 1usize << edge_list.len();
    for mask in 0..total_masks {
        let mut picked: Vec<usize> = Vec::new();
        let mut cost: i64 = 0;
        for i in 0..edge_list.len() {
            if (mask >> i) & 1 == 1 {
                picked.push(i);
                cost += edge_list[i].1 as i64;
            }
        }
        if let Some(b) = best {
            if cost >= b {
                continue;
            }
        }
        let mut reached: HashSet<String> = HashSet::new();
        reached.insert(plant.to_string());
        let mut frontier: Vec<String> = Vec::new();
        frontier.push(plant.to_string());
        while let Some(here) = frontier.pop() {
            for &idx in picked.iter() {
                let key = &edge_list[idx].0;
                let there: String;
                if key.0 == here {
                    there = key.1.clone();
                } else if key.1 == here {
                    there = key.0.clone();
                } else {
                    continue;
                }
                if reached.insert(there.clone()) {
                    frontier.push(there);
                }
            }
        }
        let mut all_reached = true;
        for node in nodes.iter() {
            if !reached.contains(node) {
                all_reached = false;
            }
        }
        if all_reached {
            best = Some(cost);
        }
    }
    best
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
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

/// Builds {other: cost} from (place, cost) pairs: node(&[("A", 2), ("C", 3)]).
fn node(pairs: &[(&str, i32)]) -> BTreeMap<String, i32> {
    let mut m: BTreeMap<String, i32> = BTreeMap::new();
    for &(name, cost) in pairs.iter() {
        m.insert(name.to_string(), cost);
    }
    m
}

fn pair_set(chosen: &[Pipe]) -> BTreeSet<(String, String)> {
    let mut result: BTreeSet<(String, String)> = BTreeSet::new();
    for p in chosen.iter() {
        result.insert(unordered_pair(&p.a, &p.b));
    }
    result
}

/// Cost of the default-plant solution, or -1 when it is rejected (real costs are never negative).
fn cost_of(g: &Pipes) -> i64 {
    match min_cost_pipes_default(g) {
        Ok(r) => r.cost,
        Err(_) => -1,
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut pipes: Pipes = BTreeMap::new();
    pipes.insert("plant".to_string(), node(&[("A", 1), ("B", 5), ("C", 20)]));
    pipes.insert("A".to_string(), node(&[("C", 15)]));
    pipes.insert("B".to_string(), node(&[("C", 10)]));
    pipes.insert("C".to_string(), node(&[]));
    let (r_cost, r_chosen) = match min_cost_pipes_default(&pipes) {
        Ok(r) => (r.cost, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(1, r_cost == 16, &format!("prompt example | Expected: 16, Got: {}", r_cost));
    let mut expected_pairs: BTreeSet<(String, String)> = BTreeSet::new();
    expected_pairs.insert(unordered_pair("plant", "A"));
    expected_pairs.insert(unordered_pair("plant", "B"));
    expected_pairs.insert(unordered_pair("B", "C"));
    t.check(
        2,
        pair_set(&r_chosen) == expected_pairs,
        &format!("the pipes kept are plant-A, plant-B and B-C | Got: {:?}", r_chosen),
    );

    let mut g: Pipes = BTreeMap::new();
    g.insert("plant".to_string(), node(&[]));
    let (c3, ch3) = match min_cost_pipes_default(&g) {
        Ok(r) => (r.cost, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(3, c3 == 0 && ch3.is_empty(), "no houses: nothing to lay");

    g = BTreeMap::new();
    g.insert("plant".to_string(), node(&[("A", 4)]));
    t.check(4, cost_of(&g) == 4, &format!("one house | Got: {}", cost_of(&g)));

    g = BTreeMap::new();
    g.insert("plant".to_string(), node(&[("A", 3)]));
    g.insert("B".to_string(), node(&[("A", 2)]));
    t.check(
        5,
        cost_of(&g) == 5,
        &format!("pipes may be listed from the house's side | Got: {}", cost_of(&g)),
    );

    g = BTreeMap::new();
    g.insert("plant".to_string(), node(&[("A", 3)]));
    g.insert("A".to_string(), node(&[("plant", 7)]));
    t.check(
        6,
        cost_of(&g) == 3,
        &format!("a pipe listed twice with different costs uses the cheaper | Got: {}", cost_of(&g)),
    );

    g = BTreeMap::new();
    g.insert("plant".to_string(), node(&[("A", 0), ("B", 0)]));
    g.insert("A".to_string(), node(&[("B", 0)]));
    t.check(7, cost_of(&g) == 0, &format!("free pipes | Got: {}", cost_of(&g)));

    g = BTreeMap::new();
    g.insert("p".to_string(), node(&[("A", 1), ("B", 1), ("C", 1)]));
    g.insert("A".to_string(), node(&[("B", 1)]));
    g.insert("B".to_string(), node(&[("C", 1)]));
    let (c8, ch8) = match min_cost_pipes(&g, "p") {
        Ok(r) => (r.cost, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(
        8,
        c8 == 3 && ch8.len() == 3,
        &format!("a different plant name, with ties | Got: {}", c8),
    );

    let mut errors: Vec<String> = Vec::new();
    let mut unreachable: Pipes = BTreeMap::new();
    unreachable.insert("plant".to_string(), node(&[("A", 1)]));
    unreachable.insert("B".to_string(), node(&[("C", 1)]));
    let mut no_plant: Pipes = BTreeMap::new();
    no_plant.insert("A".to_string(), node(&[("B", 1)]));
    let mut negative: Pipes = BTreeMap::new();
    negative.insert("plant".to_string(), node(&[("A", -1)]));
    let error_names: Vec<&str> = vec!["house not reachable", "no plant", "negative cost"];
    let error_data: Vec<Pipes> = vec![unreachable, no_plant, negative];
    for i in 0..error_data.len() {
        if min_cost_pipes(&error_data[i], "plant").is_ok() {
            errors.push(error_names[i].to_string());
        }
    }
    t.check(
        9,
        errors.is_empty(),
        &format!(
            "unreachable houses, a missing plant and negative costs are rejected | Accepted: {:?}",
            errors
        ),
    );

    let mut rng = Rng(116);
    let mut bad: u32 = 0;
    let mut checked: u32 = 0;
    let mut first_bad: Option<Pipes> = None;
    for _round in 0..500 {
        let mut names: Vec<String> = Vec::new();
        names.push("plant".to_string());
        let houses = rng.next_int(6);
        for i in 0..houses {
            names.push(((b'A' + i as u8) as char).to_string());
        }
        let mut data: Pipes = BTreeMap::new();
        for n in names.iter() {
            data.insert(n.clone(), BTreeMap::new());
        }
        let pipe_count = rng.next_int(10);
        for _k in 0..pipe_count {
            if names.len() > 1 {
                let ai = rng.next_int(names.len());
                let mut bi = rng.next_int(names.len() - 1);
                if bi >= ai {
                    bi += 1;
                }
                let cost = rng.next_int(10) as i32;
                data.get_mut(&names[ai]).unwrap().insert(names[bi].clone(), cost);
            }
        }
        let expected: Option<i64> = min_cost_pipes_brute_force(&data, "plant");
        let mut cost: Option<i64> = None;
        let mut chosen: Vec<Pipe> = Vec::new();
        if let Ok(got) = min_cost_pipes_default(&data) {
            cost = Some(got.cost);
            chosen = got.chosen;
        }
        if cost.is_some() {
            checked += 1;
        }
        let mut mismatch = cost != expected;
        if !mismatch && cost.is_some() {
            let mut sum: i64 = 0;
            for p in chosen.iter() {
                sum += p.cost as i64;
            }
            mismatch = chosen.len() != names.len() - 1 || Some(sum) != cost;
        }
        if mismatch {
            bad += 1;
            if first_bad.is_none() {
                first_bad = Some(data.clone());
            }
        }
    }
    t.check(
        10,
        bad == 0 && checked > 100,
        &format!(
            "500 seeded random networks match trying every subset of pipes, including which are disconnected ({} connected) | Bad: {:?}",
            checked, first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
