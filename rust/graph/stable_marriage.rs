// This problem was asked by Amazon.
//
// The stable marriage problem is defined as follows:
//
// Suppose you have N men and N women, and each person has ranked their
// prospective opposite-sex partners in order of preference.
//
// For example, if N = 3, the input could be something like this (in Rust, a
// Prefs value mapping each person's name to the list of names they rank, best
// first, remembering the insertion order of the people):
//
// guyPreferences = {
//     "andrew":  ["caroline", "abigail", "betty"],
//     "bill":    ["caroline", "betty", "abigail"],
//     "chester": ["betty", "caroline", "abigail"],
// }
//
// galPreferences = {
//     "abigail":  ["andrew", "bill", "chester"],
//     "betty":    ["bill", "andrew", "chester"],
//     "caroline": ["bill", "chester", "andrew"]
// }
//
// Write an algorithm that pairs the men and women together in such a way that
// no two people of opposite sex would both rather be with each other than
// with their current partners.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet, VecDeque};

/// Preferences of one side: people in insertion order (the Java LinkedHashMap) plus each person's ranking.
#[derive(Clone, Debug)]
pub struct Prefs {
    pub order: Vec<String>,
    pub map: HashMap<String, Vec<String>>,
}

impl Prefs {
    pub fn new() -> Prefs {
        Prefs { order: Vec::new(), map: HashMap::new() }
    }

    pub fn put(&mut self, name: &str, list: Vec<String>) {
        if !self.map.contains_key(name) {
            self.order.push(name.to_string());
        }
        self.map.insert(name.to_string(), list);
    }

    pub fn get(&self, name: &str) -> Option<&Vec<String>> {
        self.map.get(name)
    }

    pub fn len(&self) -> usize {
        self.order.len()
    }
}

/// Index of `x` in `list`, or -1 when absent (like Java's List.indexOf).
fn index_of(list: &[String], x: &str) -> i64 {
    for (i, v) in list.iter().enumerate() {
        if v.as_str() == x {
            return i as i64;
        }
    }
    -1
}

fn validate(guy_preferences: &Prefs, gal_preferences: &Prefs) -> Result<(), String> {
    if guy_preferences.len() != gal_preferences.len() {
        return Err("there must be as many men as women".to_string());
    }
    let guys: HashSet<String> = guy_preferences.order.iter().cloned().collect();
    let gals: HashSet<String> = gal_preferences.order.iter().cloned().collect();
    for name in guy_preferences.order.iter() {
        let prefs = guy_preferences.map.get(name).unwrap();
        let as_set: HashSet<String> = prefs.iter().cloned().collect();
        if prefs.len() != gals.len() || as_set != gals {
            return Err("each man must rank every woman exactly once".to_string());
        }
    }
    for name in gal_preferences.order.iter() {
        let prefs = gal_preferences.map.get(name).unwrap();
        let as_set: HashSet<String> = prefs.iter().cloned().collect();
        if prefs.len() != guys.len() || as_set != guys {
            return Err("each woman must rank every man exactly once".to_string());
        }
    }
    Ok(())
}

/// The Gale-Shapley algorithm. Every free man proposes to the woman he likes best among those he has not yet
/// proposed to. A woman who is free accepts; one who is engaged keeps whichever of her current partner and the
/// new proposer she ranks higher and releases the other, who becomes free and proposes to his next choice.
/// Women only ever trade up, men only ever work down their lists, and nobody proposes to the same woman twice,
/// so it ends after at most N^2 proposals with everyone paired.
///
/// The result is stable: a man m and woman w who prefer each other to their partners cannot exist, because
/// m must have proposed to w before reaching his partner, and w would only have turned him down (or later
/// dropped him) for someone she likes better than m. It is also the best stable outcome for the proposing
/// side: every man gets the best partner he could have in ANY stable matching (and every woman the worst she
/// could).
///
/// Both preference maps must be complete: N men, N women, and each list a ranking of the whole other side
/// (Err otherwise). Free men are processed in the insertion order of the map.
///
/// Returns a map {man to woman}.
///
/// Time Complexity: O(N^2)
/// Space Complexity: O(N^2) for the rank tables
pub fn stable_matching(
    guy_preferences: &Prefs,
    gal_preferences: &Prefs,
) -> Result<BTreeMap<String, String>, String> {
    validate(guy_preferences, gal_preferences)?;
    let mut rank: HashMap<String, HashMap<String, usize>> = HashMap::new();
    for gal in gal_preferences.order.iter() {
        let prefs = gal_preferences.map.get(gal).unwrap();
        let mut positions: HashMap<String, usize> = HashMap::new();
        for (position, guy) in prefs.iter().enumerate() {
            positions.insert(guy.clone(), position);
        }
        rank.insert(gal.clone(), positions);
    }
    let mut next_proposal: HashMap<String, usize> = HashMap::new();
    for guy in guy_preferences.order.iter() {
        next_proposal.insert(guy.clone(), 0);
    }
    let mut fiance: HashMap<String, String> = HashMap::new(); // woman -> man she is engaged to
    let mut free: VecDeque<String> = VecDeque::new();
    for guy in guy_preferences.order.iter() {
        free.push_back(guy.clone());
    }
    while let Some(guy) = free.pop_front() {
        let next: usize = *next_proposal.get(&guy).unwrap();
        let gal: String = guy_preferences.map.get(&guy).unwrap()[next].clone();
        next_proposal.insert(guy.clone(), next + 1);
        let current: Option<String> = fiance.get(&gal).cloned();
        match current {
            None => {
                fiance.insert(gal, guy);
            }
            Some(cur) => {
                let ranks = rank.get(&gal).unwrap();
                let new_rank: usize = *ranks.get(&guy).unwrap();
                let cur_rank: usize = *ranks.get(&cur).unwrap();
                if new_rank < cur_rank {
                    free.push_back(cur);
                    fiance.insert(gal, guy);
                } else {
                    free.push_back(guy);
                }
            }
        }
    }
    let mut result: BTreeMap<String, String> = BTreeMap::new();
    for (gal, guy) in fiance.iter() {
        result.insert(guy.clone(), gal.clone());
    }
    Ok(result)
}

/// Every (man, woman) pair who are NOT matched but each prefer the other to their own partner. A matching is
/// stable exactly when there are none. A man missing from the matching gives Err (NoSuchElement in Java).
pub fn blocking_pairs(
    matching: &BTreeMap<String, String>,
    guy_preferences: &Prefs,
    gal_preferences: &Prefs,
) -> Result<Vec<(String, String)>, String> {
    let mut partner_of_gal: HashMap<String, String> = HashMap::new();
    for (guy, gal) in matching.iter() {
        partner_of_gal.insert(gal.clone(), guy.clone());
    }
    let mut pairs: Vec<(String, String)> = Vec::new();
    for guy in guy_preferences.order.iter() {
        let prefs = guy_preferences.map.get(guy).unwrap();
        let partner: &String = match matching.get(guy) {
            Some(p) => p,
            None => return Err(format!("no partner for {}", guy)),
        };
        let idx = index_of(prefs, partner.as_str());
        if idx < 0 {
            return Err(format!("partner of {} is not in his list", guy));
        }
        // women he likes better than his partner
        for k in 0..(idx as usize) {
            let gal = &prefs[k];
            let her_prefs = gal_preferences.map.get(gal).unwrap();
            let rank_of_guy = index_of(her_prefs, guy.as_str());
            let rank_of_partner: i64 = match partner_of_gal.get(gal) {
                Some(p) => index_of(her_prefs, p.as_str()),
                None => -1,
            };
            if rank_of_guy < rank_of_partner {
                pairs.push((guy.clone(), gal.clone()));
            }
        }
    }
    Ok(pairs)
}

/// Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair.
pub fn all_stable_matchings(
    guy_preferences: &Prefs,
    gal_preferences: &Prefs,
) -> Vec<BTreeMap<String, String>> {
    let guys: Vec<String> = guy_preferences.order.clone();
    let gals: Vec<String> = gal_preferences.order.clone();
    let mut result: Vec<BTreeMap<String, String>> = Vec::new();
    let mut order: Vec<String> = Vec::new();
    let mut used: Vec<bool> = vec![false; gals.len()];
    permute(&guys, &gals, &mut order, &mut used, guy_preferences, gal_preferences, &mut result);
    result
}

fn permute(
    guys: &Vec<String>,
    gals: &Vec<String>,
    order: &mut Vec<String>,
    used: &mut Vec<bool>,
    guy_preferences: &Prefs,
    gal_preferences: &Prefs,
    result: &mut Vec<BTreeMap<String, String>>,
) {
    if order.len() == gals.len() {
        let mut matching: BTreeMap<String, String> = BTreeMap::new();
        for i in 0..guys.len() {
            matching.insert(guys[i].clone(), order[i].clone());
        }
        let stable = match blocking_pairs(&matching, guy_preferences, gal_preferences) {
            Ok(p) => p.is_empty(),
            Err(_) => false,
        };
        if stable {
            result.push(matching);
        }
        return;
    }
    for i in 0..gals.len() {
        if !used[i] {
            used[i] = true;
            order.push(gals[i].clone());
            permute(guys, gals, order, used, guy_preferences, gal_preferences, result);
            order.pop();
            used[i] = false;
        }
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }
    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
    fn shuffle(&mut self, v: &mut Vec<String>) {
        let mut i = v.len();
        while i > 1 {
            let j = self.next_int(i);
            v.swap(i - 1, j);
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

/// Builds a preference map from rows of the form [name, best, ..., worst].
fn prefs(rows: &[Vec<&str>]) -> Prefs {
    let mut p = Prefs::new();
    for row in rows.iter() {
        let mut list: Vec<String> = Vec::new();
        for k in 1..row.len() {
            list.push(row[k].to_string());
        }
        p.put(row[0], list);
    }
    p
}

fn invert(map: &BTreeMap<String, String>) -> BTreeMap<String, String> {
    let mut inverse: BTreeMap<String, String> = BTreeMap::new();
    for (k, v) in map.iter() {
        inverse.insert(v.clone(), k.clone());
    }
    inverse
}

fn map_of(pairs: &[(&str, &str)]) -> BTreeMap<String, String> {
    let mut m: BTreeMap<String, String> = BTreeMap::new();
    for (a, b) in pairs.iter() {
        m.insert(a.to_string(), b.to_string());
    }
    m
}

fn random_preferences(owners: &Vec<String>, others: &Vec<String>, rng: &mut Rng) -> Prefs {
    let mut p = Prefs::new();
    for owner in owners.iter() {
        let mut shuffled: Vec<String> = others.clone();
        rng.shuffle(&mut shuffled);
        p.put(owner.as_str(), shuffled);
    }
    p
}

fn names(prefix: &str, n: usize) -> Vec<String> {
    let mut v: Vec<String> = Vec::new();
    for i in 0..n {
        v.push(format!("{}{}", prefix, i));
    }
    v
}

fn blocking_is_empty(m: &BTreeMap<String, String>, g: &Prefs, w: &Prefs) -> bool {
    match blocking_pairs(m, g, w) {
        Ok(p) => p.is_empty(),
        Err(_) => false,
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let guys = prefs(&[
        vec!["andrew", "caroline", "abigail", "betty"],
        vec!["bill", "caroline", "betty", "abigail"],
        vec!["chester", "betty", "caroline", "abigail"],
    ]);
    let gals = prefs(&[
        vec!["abigail", "andrew", "bill", "chester"],
        vec!["betty", "bill", "andrew", "chester"],
        vec!["caroline", "bill", "chester", "andrew"],
    ]);

    let result: BTreeMap<String, String> = stable_matching(&guys, &gals).unwrap();
    let expected = map_of(&[("andrew", "abigail"), ("bill", "caroline"), ("chester", "betty")]);
    t.check(
        1,
        result == expected,
        &format!(
            "prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: {:?}, Got: {:?}",
            expected, result
        ),
    );

    let stable = all_stable_matchings(&guys, &gals);
    t.check(
        2,
        blocking_is_empty(&result, &guys, &gals) && stable.contains(&result),
        &format!(
            "no pair prefers each other to their partners, and exhaustive search agrees it is stable ({} stable matching(s) exist)",
            stable.len()
        ),
    );

    // A classic instance with two stable matchings: each side's favourites differ.
    let guys2 = prefs(&[vec!["a", "x", "y"], vec!["b", "y", "x"]]);
    let gals2 = prefs(&[vec!["x", "b", "a"], vec!["y", "a", "b"]]);
    let men_first = stable_matching(&guys2, &gals2).unwrap();
    let women_first = invert(&stable_matching(&gals2, &guys2).unwrap());
    let expected_men = map_of(&[("a", "x"), ("b", "y")]);
    let expected_women = map_of(&[("a", "y"), ("b", "x")]);
    t.check(
        3,
        men_first == expected_men
            && women_first == expected_women
            && all_stable_matchings(&guys2, &gals2).len() == 2,
        &format!(
            "with two stable matchings the proposing side gets its favourites (swap the roles to favour the women) | Men propose: {:?}, women propose: {:?}",
            men_first, women_first
        ),
    );

    let nobody = stable_matching(&Prefs::new(), &Prefs::new());
    t.check(
        4,
        match nobody {
            Ok(m) => m.is_empty(),
            Err(_) => false,
        },
        "nobody to pair",
    );
    let single = stable_matching(&prefs(&[vec!["a", "x"]]), &prefs(&[vec!["x", "a"]]));
    t.check(
        5,
        match single {
            Ok(m) => m == map_of(&[("a", "x")]),
            Err(_) => false,
        },
        "a single couple",
    );

    let bad_cases: Vec<(Vec<Vec<&str>>, Vec<Vec<&str>>)> = vec![
        // unequal sizes
        (
            vec![vec!["a", "x", "y"], vec!["b", "x", "y"]],
            vec![vec!["x", "a", "b"]],
        ),
        (
            vec![vec!["a", "x"]],
            vec![vec!["x", "a"], vec!["y", "a"]],
        ),
        // a man ranks only one woman
        (
            vec![vec!["a", "x"], vec!["b", "x", "y"]],
            vec![vec!["x", "a", "b"], vec!["y", "a", "b"]],
        ),
        // a repeated name
        (
            vec![vec!["a", "x", "x"], vec!["b", "y", "x"]],
            vec![vec!["x", "a", "b"], vec!["y", "a", "b"]],
        ),
        // an unknown woman
        (
            vec![vec!["a", "x", "z"], vec!["b", "y", "x"]],
            vec![vec!["x", "a", "b"], vec!["y", "a", "b"]],
        ),
        (
            vec![vec!["a", "x", "y"], vec!["b", "y", "x"]],
            vec![vec!["x", "a", "a"], vec!["y", "a", "b"]],
        ),
    ];
    let mut accepted = 0;
    for bad_case in bad_cases.iter() {
        let r = stable_matching(&prefs(&bad_case.0), &prefs(&bad_case.1));
        if r.is_ok() {
            accepted += 1;
        }
    }
    t.check(
        6,
        accepted == 0,
        &format!(
            "incomplete, mismatched or inconsistent preference lists are rejected with Err | Accepted: {}",
            accepted
        ),
    );

    let mut rng = Rng::new(140);
    let mut bad = 0;
    let mut multiple = 0;
    for _round in 0..400 {
        let n = 1 + rng.next_int(6);
        let men = names("m", n);
        let women = names("w", n);
        let g = random_preferences(&men, &women, &mut rng);
        let w = random_preferences(&women, &men, &mut rng);
        let matching = stable_matching(&g, &w).unwrap();
        let every = all_stable_matchings(&g, &w);
        if every.len() > 1 {
            multiple += 1;
        }
        let woman_to_man = invert(&matching);
        let mut man_optimal = true;
        let mut woman_pessimal = true;
        for other in every.iter() {
            let other_woman_to_man = invert(other);
            for m in men.iter() {
                let mine = index_of(g.get(m).unwrap(), matching.get(m).unwrap().as_str());
                let theirs = index_of(g.get(m).unwrap(), other.get(m).unwrap().as_str());
                man_optimal = man_optimal && mine <= theirs;
            }
            for x in women.iter() {
                let mine = index_of(w.get(x).unwrap(), woman_to_man.get(x).unwrap().as_str());
                let theirs = index_of(w.get(x).unwrap(), other_woman_to_man.get(x).unwrap().as_str());
                woman_pessimal = woman_pessimal && mine >= theirs;
            }
        }
        let keys: BTreeSet<String> = matching.keys().cloned().collect();
        let vals: BTreeSet<String> = matching.values().cloned().collect();
        let men_set: BTreeSet<String> = men.iter().cloned().collect();
        let women_set: BTreeSet<String> = women.iter().cloned().collect();
        if keys != men_set
            || vals != women_set
            || !blocking_is_empty(&matching, &g, &w)
            || !every.contains(&matching)
            || !man_optimal
            || !woman_pessimal
        {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0 && multiple > 30,
        &format!(
            "400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, best possible for every man and worst for every woman ({} markets have several stable matchings) | Bad: {}",
            multiple, bad
        ),
    );

    let n: usize = 300;
    let men = names("m", n);
    let women = names("w", n);
    let g = random_preferences(&men, &women, &mut rng);
    let w = random_preferences(&women, &men, &mut rng);
    let big = stable_matching(&g, &w).unwrap();
    t.check(
        8,
        big.len() == n && blocking_is_empty(&big, &g, &w),
        "300 men and 300 women: a stable matching of everyone in O(N^2)",
    );

    let mut worst_g = Prefs::new();
    let mut worst_w = Prefs::new();
    for i in 0..n {
        let mut guy_list: Vec<String> = Vec::new();
        let mut gal_list: Vec<String> = Vec::new();
        for j in 0..n {
            guy_list.push(format!("w{}", (i + j) % n));
            let back: i64 = (i as i64 - j as i64).rem_euclid(n as i64);
            gal_list.push(format!("m{}", back));
        }
        worst_g.put(&format!("m{}", i), guy_list);
        worst_w.put(&format!("w{}", i), gal_list);
    }
    let cyclic = stable_matching(&worst_g, &worst_w).unwrap();
    t.check(
        9,
        cyclic.len() == n && blocking_is_empty(&cyclic, &worst_g, &worst_w),
        "cyclic preferences (many proposals needed) are still resolved and stable",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
