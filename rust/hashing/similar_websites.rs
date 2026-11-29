// This problem was asked by Quora.
//
// You are given a list of (website, user) pairs that represent users visiting
// websites. Come up with a program that identifies the top k pairs of
// websites with the greatest similarity.
//
// For example, suppose k = 1, and the list of tuples is:
//
// [('a', 1), ('a', 3), ('a', 5),
//  ('b', 2), ('b', 6),
//  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
//  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
//  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
// Then a reasonable similarity metric would most likely conclude that a and e
// are the most similar, so your program should return [('a', 'e')]
//
// (In Rust a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::BTreeMap;
use std::collections::HashMap;
use std::collections::HashSet;
use std::fmt;
use std::hash::Hash;

/// One (website, user) row.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct Visit<S, U> {
    pub site: S,
    pub user: U,
}

/// A pair of websites, always (smaller name, larger name). Derived ordering compares `first`, then `second`.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Pair<S> {
    pub first: S,
    pub second: S,
}

impl<S: fmt::Display> fmt::Display for Pair<S> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "('{}', '{}')", self.first, self.second)
    }
}

fn gcd_i128(a: i128, b: i128) -> i128 {
    let mut x: i128 = if a < 0 { -a } else { a };
    let mut y: i128 = if b < 0 { -b } else { b };
    while y != 0 {
        let r = x % y;
        x = y;
        y = r;
    }
    x
}

/// Exact positive-denominator fraction in lowest terms (plays the role of Python's Fraction).
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct Fraction {
    num: i128,
    den: i128,
}

impl Fraction {
    pub fn zero() -> Fraction {
        Fraction { num: 0, den: 1 }
    }

    /// Err when the denominator is not positive (Java threw ArithmeticException).
    pub fn of(numerator: i64, denominator: i64) -> Result<Fraction, String> {
        if denominator <= 0 {
            return Err(String::from("denominator must be positive"));
        }
        let mut n: i128 = numerator as i128;
        let mut d: i128 = denominator as i128;
        let g = gcd_i128(n, d);
        if g != 0 {
            n /= g;
            d /= g;
        }
        Ok(Fraction { num: n, den: d })
    }
}

impl Ord for Fraction {
    fn cmp(&self, other: &Fraction) -> Ordering {
        let left: i128 = self.num * other.den;
        let right: i128 = other.num * self.den;
        left.cmp(&right)
    }
}

impl PartialOrd for Fraction {
    fn partial_cmp(&self, other: &Fraction) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.den == 1 {
            write!(f, "{}", self.num)
        } else {
            write!(f, "{}/{}", self.num, self.den)
        }
    }
}

/// Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction.
pub fn similarity<U: Clone + Eq + Hash>(users_a: &HashSet<U>, users_b: &HashSet<U>) -> Fraction {
    let mut union: HashSet<U> = users_a.clone();
    for u in users_b.iter() {
        union.insert(u.clone());
    }
    if union.is_empty() {
        return Fraction::zero();
    }
    let mut intersection: i64 = 0;
    for user in users_a.iter() {
        if users_b.contains(user) {
            intersection += 1;
        }
    }
    Fraction::of(intersection, union.len() as i64).unwrap()
}

/// The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
/// of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
/// users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
/// expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
///
/// To avoid comparing every pair of sites, build user -> sites and, for each user, count one shared
/// visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
/// at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
/// only used, in alphabetical order, if fewer than k overlapping pairs exist.
///
/// Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
/// (smaller name, larger name). Repeated (website, user) rows count once. k <= 0 returns an empty list, and
/// k larger than the number of pairs returns all of them. Site names must be orderable.
///
/// (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
/// They are read as ('c', 5), ('e', 5).)
///
/// Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
/// Space Complexity: O(P + visits)
pub fn top_similar_websites<S, U>(visits: &[Visit<S, U>], k: i32) -> Vec<Pair<S>>
where
    S: Clone + Ord + Hash,
    U: Clone + Eq + Hash,
{
    if k <= 0 {
        return Vec::new();
    }
    let k_len: usize = k as usize;

    let mut users_of: BTreeMap<S, HashSet<U>> = BTreeMap::new();
    let mut sites_of: HashMap<U, HashSet<S>> = HashMap::new();
    for visit in visits.iter() {
        users_of
            .entry(visit.site.clone())
            .or_insert_with(HashSet::new)
            .insert(visit.user.clone());
        sites_of
            .entry(visit.user.clone())
            .or_insert_with(HashSet::new)
            .insert(visit.site.clone());
    }

    let mut shared: HashMap<Pair<S>, i32> = HashMap::new();
    for site_set in sites_of.values() {
        let mut sites: Vec<S> = site_set.iter().cloned().collect();
        sites.sort();
        for i in 0..sites.len() {
            for j in (i + 1)..sites.len() {
                let pair = Pair { first: sites[i].clone(), second: sites[j].clone() };
                *shared.entry(pair).or_insert(0) += 1;
            }
        }
    }

    let mut scored: Vec<(Fraction, Pair<S>)> = Vec::new();
    for (pair, &count) in shared.iter() {
        let size_first: i32 = users_of.get(&pair.first).unwrap().len() as i32;
        let size_second: i32 = users_of.get(&pair.second).unwrap().len() as i32;
        let union: i32 = size_first + size_second - count;
        scored.push((Fraction::of(count as i64, union as i64).unwrap(), pair.clone()));
    }
    scored.sort_by(|x, y| {
        let by_score = y.0.cmp(&x.0);
        if by_score != Ordering::Equal {
            by_score
        } else {
            x.1.cmp(&y.1)
        }
    });
    let mut result: Vec<Pair<S>> = Vec::new();
    let mut i: usize = 0;
    while i < scored.len() && i < k_len {
        result.push(scored[i].1.clone());
        i += 1;
    }

    if result.len() < k_len {
        // fill with zero-overlap pairs, alphabetically
        let names: Vec<S> = users_of.keys().cloned().collect(); // a BTreeMap's keys are already sorted
        'fill: for i in 0..names.len() {
            for j in (i + 1)..names.len() {
                let pair = Pair { first: names[i].clone(), second: names[j].clone() };
                if !shared.contains_key(&pair) {
                    result.push(pair);
                    if result.len() == k_len {
                        break 'fill;
                    }
                }
            }
        }
    }
    result
}

/// Independent oracle: score every pair of sites with plain set operations and sort.
pub fn top_similar_websites_brute_force<S, U>(visits: &[Visit<S, U>], k: i32) -> Vec<Pair<S>>
where
    S: Clone + Ord + Hash,
    U: Clone + Eq + Hash,
{
    let mut users_of: BTreeMap<S, HashSet<U>> = BTreeMap::new();
    for visit in visits.iter() {
        users_of
            .entry(visit.site.clone())
            .or_insert_with(HashSet::new)
            .insert(visit.user.clone());
    }
    let names: Vec<S> = users_of.keys().cloned().collect();
    let mut scored: Vec<(Fraction, Pair<S>)> = Vec::new();
    for i in 0..names.len() {
        for j in (i + 1)..names.len() {
            let score = similarity(users_of.get(&names[i]).unwrap(), users_of.get(&names[j]).unwrap());
            scored.push((score, Pair { first: names[i].clone(), second: names[j].clone() }));
        }
    }
    scored.sort_by(|x, y| {
        let by_score = y.0.cmp(&x.0);
        if by_score != Ordering::Equal {
            by_score
        } else {
            x.1.cmp(&y.1)
        }
    });
    let limit: usize = if k > 0 { k as usize } else { 0 };
    let mut result: Vec<Pair<S>> = Vec::new();
    let mut i: usize = 0;
    while i < scored.len() && i < limit {
        result.push(scored[i].1.clone());
        i += 1;
    }
    result
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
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

fn v(site: &str, user: i32) -> Visit<String, i32> {
    Visit { site: site.to_string(), user: user }
}

fn pairs(names: &[&str]) -> Vec<Pair<String>> {
    let mut result: Vec<Pair<String>> = Vec::new();
    let mut i: usize = 0;
    while i + 1 < names.len() {
        result.push(Pair { first: names[i].to_string(), second: names[i + 1].to_string() });
        i += 2;
    }
    result
}

fn show_pairs(items: &[Pair<String>]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for p in items.iter() {
        parts.push(format!("{}", p));
    }
    format!("[{}]", parts.join(", "))
}

fn show_fractions(items: &[Fraction]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for f in items.iter() {
        parts.push(format!("{}", f));
    }
    format!("[{}]", parts.join(", "))
}

fn frac(n: i64, d: i64) -> Fraction {
    Fraction::of(n, d).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let visits: Vec<Visit<String, i32>> = vec![
        v("a", 1), v("a", 3), v("a", 5),
        v("b", 2), v("b", 6),
        v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
        v("d", 4), v("d", 5), v("d", 6), v("d", 7),
        v("e", 1), v("e", 3), v("e", 5), v("e", 6),
    ];

    let mut result = top_similar_websites(&visits, 1);
    t.check(
        1,
        result == pairs(&["a", "e"]),
        &format!("prompt example, k = 1 | Expected: [('a', 'e')], Got: {}", show_pairs(&result)),
    );

    result = top_similar_websites(&visits, 3);
    t.check(
        2,
        result == pairs(&["a", "e", "a", "c", "c", "e"]),
        &format!("k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: {}", show_pairs(&result)),
    );

    let mut users: HashMap<String, HashSet<i32>> = HashMap::new();
    for visit in visits.iter() {
        users.entry(visit.site.clone()).or_insert_with(HashSet::new).insert(visit.user);
    }
    let scores: Vec<Fraction> = vec![
        similarity(users.get("a").unwrap(), users.get("e").unwrap()),
        similarity(users.get("a").unwrap(), users.get("c").unwrap()),
        similarity(users.get("c").unwrap(), users.get("e").unwrap()),
    ];
    let expected_scores: Vec<Fraction> = vec![frac(3, 4), frac(3, 5), frac(1, 2)];
    t.check(
        3,
        scores == expected_scores,
        &format!("the Jaccard scores worked out by hand | Got: {}", show_fractions(&scores)),
    );

    result = top_similar_websites(&visits, 100);
    let distinct: HashSet<Pair<String>> = result.iter().cloned().collect();
    t.check(
        4,
        result.len() == 10 && distinct.len() == 10 && result[0..3].to_vec() == pairs(&["a", "e", "a", "c", "c", "e"]),
        &format!("k above the number of pairs returns all 10, best first | Got: {}", show_pairs(&result)),
    );

    t.check(
        5,
        top_similar_websites(&visits, 0).is_empty() && top_similar_websites(&visits, -2).is_empty(),
        "k <= 0 gives no pairs",
    );
    let no_visits: Vec<Visit<String, i32>> = Vec::new();
    t.check(
        6,
        top_similar_websites(&no_visits, 3).is_empty() && top_similar_websites(&vec![v("a", 1)], 3).is_empty(),
        "fewer than two websites gives no pairs",
    );

    result = top_similar_websites(&vec![v("a", 1), v("b", 1), v("c", 1)], 3);
    t.check(
        7,
        result == pairs(&["a", "b", "a", "c", "b", "c"]),
        &format!("identical audiences tie: alphabetical order | Got: {}", show_pairs(&result)),
    );

    result = top_similar_websites(&vec![v("x", 1), v("y", 2), v("z", 3)], 2);
    t.check(
        8,
        result == pairs(&["x", "y", "x", "z"]),
        &format!("no shared users: zero-similarity pairs fill in alphabetically | Got: {}", show_pairs(&result)),
    );

    result = top_similar_websites(&vec![v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)], 1);
    t.check(9, result == pairs(&["a", "b"]), "repeated (site, user) rows count once");

    let mut big_audience: Vec<Visit<String, i32>> = Vec::new();
    for u in 0..100 {
        big_audience.push(v("big", u));
    }
    big_audience.extend(vec![
        v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501),
    ]);
    result = top_similar_websites(&big_audience, 1);
    t.check(
        10,
        result == pairs(&["twin1", "twin2"]),
        &format!(
            "a small site inside a huge one is less similar than two sites with identical audiences | Got: {}",
            show_pairs(&result)
        ),
    );

    let mut rng = Rng::new(109);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let site_count = rng.next_int(6) + 1;
        let rows = rng.next_int(21);
        let mut data: Vec<Visit<String, i32>> = Vec::new();
        for _i in 0..rows {
            let site_char: char = (b'a' + rng.next_int(site_count) as u8) as char;
            let user = rng.next_int(8) + 1;
            data.push(v(&site_char.to_string(), user));
        }
        let k = rng.next_int(18) - 1;
        if top_similar_websites(&data, k) != top_similar_websites_brute_force(&data, k) {
            bad += 1;
        }
    }
    t.check(
        11,
        bad == 0,
        &format!("500 seeded random visit logs match scoring every pair directly | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
