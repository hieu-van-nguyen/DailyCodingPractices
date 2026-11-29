// This problem was asked by Google.
//
// PageRank is an algorithm used by Google to rank the importance of different
// websites. While there have been changes over the years, the central idea is
// to assign each site a score based on the importance of other pages that
// link to that page.
//
// More mathematically, suppose there are N sites, and each site i has a
// certain count Ci of outgoing links. Then the score for a particular site Sj
// is defined as :
//
// score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
// score(Sz) / Cz))
//
// Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
// outgoing links to Sj, and d is a damping factor, usually set to around
// 0.85, used to model the probability that a user will stop searching.
//
// Given a directed graph of links between various websites, write a program
// that calculates each site's page rank.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::fmt::Display;
use std::hash::Hash;

/// Power iteration on the prompt's formula, with defaults damping 0.85, tolerance 1e-12 and at most 100000
/// iterations.
pub fn pagerank<T: Clone + Eq + Hash + Display>(links: &[(T, Vec<T>)]) -> Result<Vec<(T, f64)>, String> {
    pagerank_with_params(links, 0.85, 1e-12, 100_000)
}

/// Same as `pagerank` with an explicit damping factor.
pub fn pagerank_with_damping<T: Clone + Eq + Hash + Display>(
    links: &[(T, Vec<T>)],
    damping: f64,
) -> Result<Vec<(T, f64)>, String> {
    pagerank_with_params(links, damping, 1e-12, 100_000)
}

/// Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
///     score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
/// until no score changes by more than `tolerance`. For d < 1 the update is a contraction, so it
/// converges to the unique fixed point.
///
/// `links` is a list of (site, sites it links to) pairs (each site listed at most once, in insertion order).
/// Sites that appear only as targets are included. Repeated links count once, and a link from a site to
/// itself is ignored (the prompt sums over OTHER sites). A "dangling" site with no outgoing links would
/// otherwise leak its score away; the standard convention, used here, is to treat it as linking to every
/// site equally, so scores always add up to 1.
///
/// Returns [(site, score)] (ordered by the site's string form, like Python's sort by repr). The damping d
/// must be in [0, 1), otherwise Err.
///
/// Time Complexity: O(iterations * (N + E))
/// Space Complexity: O(N + E)
pub fn pagerank_with_params<T: Clone + Eq + Hash + Display>(
    links: &[(T, Vec<T>)],
    damping: f64,
    tolerance: f64,
    max_iterations: usize,
) -> Result<Vec<(T, f64)>, String> {
    if !(0.0 <= damping && damping < 1.0) {
        return Err("damping must be in [0, 1)".to_string());
    }
    let sites: Vec<T> = sorted_sites(links);
    let n: usize = sites.len();
    if n == 0 {
        return Ok(Vec::new());
    }
    let outgoing: Vec<Vec<usize>> = outgoing_indices(links, &sites);
    let nf: f64 = n as f64;
    let mut scores: Vec<f64> = vec![1.0 / nf; n];
    for _iteration in 0..max_iterations {
        let mut dangling: f64 = 0.0;
        for s in 0..n {
            if outgoing[s].is_empty() {
                dangling += scores[s];
            }
        }
        let base: f64 = (1.0 - damping) / nf + damping * dangling / nf;
        let mut next: Vec<f64> = vec![base; n];
        for s in 0..n {
            if !outgoing[s].is_empty() {
                let share: f64 = damping * scores[s] / (outgoing[s].len() as f64);
                for &target in outgoing[s].iter() {
                    next[target] += share;
                }
            }
        }
        let mut change: f64 = 0.0;
        for s in 0..n {
            let diff: f64 = (next[s] - scores[s]).abs();
            if diff > change {
                change = diff;
            }
        }
        scores = next;
        if change < tolerance {
            break;
        }
    }
    Ok(to_scored(&sites, &scores))
}

/// Independent oracle: the scores are the solution of the linear system (I - d * M) s = (1 - d) / N * 1, with
/// M the column-stochastic link matrix (dangling columns uniform). Solved by Gaussian elimination with
/// partial pivoting, no iteration.
pub fn pagerank_by_linear_solve<T: Clone + Eq + Hash + Display>(
    links: &[(T, Vec<T>)],
    damping: f64,
) -> Vec<(T, f64)> {
    let sites: Vec<T> = sorted_sites(links);
    let n: usize = sites.len();
    let outgoing: Vec<Vec<usize>> = outgoing_indices(links, &sites);
    let nf: f64 = n as f64;
    let mut matrix: Vec<Vec<f64>> = vec![vec![0.0; n]; n];
    for column in 0..n {
        if !outgoing[column].is_empty() {
            let w: f64 = 1.0 / (outgoing[column].len() as f64);
            for &target in outgoing[column].iter() {
                matrix[target][column] += w;
            }
        } else {
            for row in 0..n {
                matrix[row][column] += 1.0 / nf;
            }
        }
    }
    let mut system: Vec<Vec<f64>> = vec![vec![0.0; n + 1]; n];
    for r in 0..n {
        for c in 0..n {
            let ident: f64 = if r == c { 1.0 } else { 0.0 };
            system[r][c] = ident - damping * matrix[r][c];
        }
        system[r][n] = (1.0 - damping) / nf;
    }
    for col in 0..n {
        let mut pivot: usize = col;
        for r in (col + 1)..n {
            if system[r][col].abs() > system[pivot][col].abs() {
                pivot = r;
            }
        }
        system.swap(col, pivot);
        for row in 0..n {
            if row != col {
                let factor: f64 = system[row][col] / system[col][col];
                for k in col..=n {
                    let sub: f64 = factor * system[col][k];
                    system[row][k] -= sub;
                }
            }
        }
    }
    let mut scores: Vec<f64> = vec![0.0; n];
    for i in 0..n {
        scores[i] = system[i][n] / system[i][i];
    }
    to_scored(&sites, &scores)
}

/// All sites (sources and targets), ordered by string form (ties keep first-seen order).
fn sorted_sites<T: Clone + Eq + Hash + Display>(links: &[(T, Vec<T>)]) -> Vec<T> {
    let mut seen: HashSet<T> = HashSet::new();
    let mut all: Vec<T> = Vec::new();
    for entry in links.iter() {
        if seen.insert(entry.0.clone()) {
            all.push(entry.0.clone());
        }
    }
    for entry in links.iter() {
        for target in entry.1.iter() {
            if seen.insert(target.clone()) {
                all.push(target.clone());
            }
        }
    }
    all.sort_by(|a, b| a.to_string().cmp(&b.to_string()));
    all
}

/// For each site index, the distinct other sites (as indices) it links to.
fn outgoing_indices<T: Clone + Eq + Hash + Display>(links: &[(T, Vec<T>)], sites: &[T]) -> Vec<Vec<usize>> {
    let mut index: HashMap<T, usize> = HashMap::new();
    for i in 0..sites.len() {
        index.insert(sites[i].clone(), i);
    }
    let mut outgoing: Vec<Vec<usize>> = vec![Vec::new(); sites.len()];
    for entry in links.iter() {
        let i: usize = *index.get(&entry.0).unwrap();
        let mut distinct: Vec<usize> = Vec::new();
        for target in entry.1.iter() {
            let j: usize = *index.get(target).unwrap();
            if i != j && !distinct.contains(&j) {
                distinct.push(j);
            }
        }
        outgoing[i] = distinct;
    }
    outgoing
}

fn to_scored<T: Clone>(sites: &[T], scores: &[f64]) -> Vec<(T, f64)> {
    let mut result: Vec<(T, f64)> = Vec::new();
    for i in 0..sites.len() {
        result.push((sites[i].clone(), scores[i]));
    }
    result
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

fn is_close(a: f64, b: f64, tol: f64) -> bool {
    let scale: f64 = 1e-9 * a.abs().max(b.abs());
    (a - b).abs() <= scale.max(tol)
}

fn close_tol<T: PartialEq>(a: &[(T, f64)], b: &[(T, f64)], tol: f64) -> bool {
    if a.len() != b.len() {
        return false;
    }
    for entry in a.iter() {
        let mut found: bool = false;
        for other in b.iter() {
            if other.0 == entry.0 {
                found = true;
                if !is_close(entry.1, other.1, tol) {
                    return false;
                }
            }
        }
        if !found {
            return false;
        }
    }
    true
}

fn close<T: PartialEq>(a: &[(T, f64)], b: &[(T, f64)]) -> bool {
    close_tol(a, b, 1e-9)
}

fn total<T>(scores: &[(T, f64)]) -> f64 {
    let mut sum: f64 = 0.0;
    for entry in scores.iter() {
        sum += entry.1;
    }
    sum
}

fn get(scores: &[(String, f64)], key: &str) -> f64 {
    for entry in scores.iter() {
        if entry.0 == key {
            return entry.1;
        }
    }
    panic!("missing site {}", key);
}

fn links_of(list: &[(&str, Vec<&str>)]) -> Vec<(String, Vec<String>)> {
    let mut out: Vec<(String, Vec<String>)> = Vec::new();
    for entry in list.iter() {
        let mut targets: Vec<String> = Vec::new();
        for target in entry.1.iter() {
            targets.push(target.to_string());
        }
        out.push((entry.0.to_string(), targets));
    }
    out
}

fn scored_of(list: &[(&str, f64)]) -> Vec<(String, f64)> {
    let mut out: Vec<(String, f64)> = Vec::new();
    for entry in list.iter() {
        out.push((entry.0.to_string(), entry.1));
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let two_sites: Vec<(String, Vec<String>)> = links_of(&[("a", vec!["b"]), ("b", vec!["a"])]);
    let mut result: Vec<(String, f64)> = pagerank(&two_sites).unwrap();
    t.check(
        1,
        close(&result, &scored_of(&[("a", 0.5), ("b", 0.5)])),
        &format!("two sites linking to each other share the rank equally | Got: {:?}", result),
    );

    let links: Vec<(String, Vec<String>)> = links_of(&[("a", vec!["b", "c"]), ("b", vec!["c"]), ("c", vec!["a"])]);
    result = pagerank(&links).unwrap();
    t.check(
        2,
        is_close(total(&result), 1.0, 1e-9)
            && get(&result, "c") > get(&result, "a")
            && get(&result, "a") > get(&result, "b"),
        &format!(
            "a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: {:?}",
            result
        ),
    );

    let first: Vec<(String, f64)> = result.clone();
    let d: f64 = 0.85;
    let ok: bool = is_close(get(&first, "a"), (1.0 - d) / 3.0 + d * get(&first, "c"), 1e-9)
        && is_close(get(&first, "b"), (1.0 - d) / 3.0 + d * get(&first, "a") / 2.0, 1e-9)
        && is_close(
            get(&first, "c"),
            (1.0 - d) / 3.0 + d * (get(&first, "a") / 2.0 + get(&first, "b")),
            1e-9,
        );
    t.check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

    let no_sites: Vec<(String, Vec<String>)> = Vec::new();
    t.check(4, pagerank(&no_sites).unwrap().is_empty(), "no sites");

    let single: Vec<(String, Vec<String>)> = links_of(&[("x", vec![])]);
    t.check(
        5,
        close(&pagerank(&single).unwrap(), &scored_of(&[("x", 1.0)])),
        "a single site holds all the rank",
    );

    let star: Vec<(String, Vec<String>)> = links_of(&[
        ("hub", vec![]),
        ("s1", vec!["hub"]),
        ("s2", vec!["hub"]),
        ("s3", vec!["hub"]),
    ]);
    result = pagerank(&star).unwrap();
    t.check(
        6,
        is_close(total(&result), 1.0, 1e-9)
            && get(&result, "hub") > 2.0 * get(&result, "s1")
            && is_close(get(&result, "s1"), get(&result, "s2"), 0.0),
        &format!("a dangling hub (no outgoing links) keeps the total at 1 | Got: {:?}", result),
    );

    let mut ring: Vec<(i32, Vec<i32>)> = Vec::new();
    let mut uniform: Vec<(i32, f64)> = Vec::new();
    for i in 0..6i32 {
        ring.push((i, vec![(i + 1) % 6]));
        uniform.push((i, 1.0 / 6.0));
    }
    t.check(
        7,
        close(&pagerank(&ring).unwrap(), &uniform),
        "a symmetric ring gives every site 1/6",
    );

    t.check(
        8,
        close(
            &pagerank_with_damping(&links, 0.0).unwrap(),
            &scored_of(&[("a", 1.0 / 3.0), ("b", 1.0 / 3.0), ("c", 1.0 / 3.0)]),
        ),
        "with damping 0 every site scores exactly 1/N",
    );

    let mut errors: Vec<f64> = Vec::new();
    let bad_dampings: [f64; 3] = [1.0, 1.5, -0.1];
    for &bad_d in bad_dampings.iter() {
        match pagerank_with_damping(&links, bad_d) {
            Ok(_) => errors.push(bad_d),
            Err(_) => {}
        }
    }
    t.check(
        9,
        errors.is_empty(),
        &format!("damping outside [0, 1) raises IllegalArgumentException (Err) | Accepted: {:?}", errors),
    );

    let mut rng = Rng(143);
    let dampings: [f64; 3] = [0.5, 0.85, 0.99];
    let mut bad: u32 = 0;
    for _round in 0..200 {
        let n: usize = 1 + rng.next_int(8);
        let mut data: Vec<(i32, Vec<i32>)> = Vec::new();
        for i in 0..n {
            let mut targets: Vec<i32> = Vec::new();
            let count: usize = rng.next_int(4);
            for _k in 0..count {
                targets.push(rng.next_int(n) as i32);
            }
            data.push((i as i32, targets));
        }
        let damping: f64 = dampings[rng.next_int(dampings.len())];
        let iterated: Vec<(i32, f64)> = pagerank_with_damping(&data, damping).unwrap();
        let direct: Vec<(i32, f64)> = pagerank_by_linear_solve(&data, damping);
        if !close_tol(&iterated, &direct, 1e-8) || !is_close(total(&iterated), 1.0, 1e-8) {
            bad += 1;
        }
    }
    t.check(
        10,
        bad == 0,
        &format!(
            "200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
