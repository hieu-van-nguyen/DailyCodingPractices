// This problem was asked by Amazon.
//
// At a popular bar, each customer has a set of favorite drinks, and will
// happily accept any drink among this set. For example, in the following
// situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
//
// preferences = {
//     0: [0, 1, 3, 6],
//     1: [1, 4, 7],
//     2: [2, 4, 7, 5],
//     3: [3, 2, 5],
//     4: [5, 8]
// }
//
// A lazy bartender working at this bar is trying to reduce his effort by
// limiting the drink recipes he must memorize. Given a dictionary input such
// as the one above, return the fewest number of drinks he must learn in order
// to satisfy all customers.
//
// For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
// everyone.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeMap;
use std::collections::BTreeSet;
use std::fmt::Display;

/// Minimum set cover: choose the fewest drinks so every customer likes at least one chosen drink. The problem
/// is NP-hard in general, so this is an exact branch-and-bound search that is fast on realistic bar sizes.
/// - Take the uncovered customer with the FEWEST liked drinks: some drink they like must be chosen, so
///   branch over exactly those drinks (a small branching factor). Choosing one covers every customer who likes
///   it.
/// - Prune a branch when it cannot beat the best answer found so far: even if every further drink covered as
///   many customers as the best single drink can, the customers still uncovered would need at least
///   ceil(uncovered / best single coverage) more drinks.
/// - The search starts from a greedy cover, which supplies a good bound immediately.
///
/// `preferences` is a slice of (customer, liked drinks) pairs (Java's Map; customers are distinct).
/// Returns the chosen drinks as a list sorted by their natural order (one optimal choice; its size is the
/// answer). With no customers it is the empty list. Returns `Err` if some customer likes no drink at all,
/// since nobody can satisfy them. Customers may be any type with a sensible `Display` (it breaks ties between
/// equally picky customers); drinks must be totally ordered.
///
/// Time Complexity: exponential in the worst case, O(d^k) for answer size k
/// Space Complexity: O(customers + drinks)
pub fn fewest_drinks<C: Display, D: Ord + Clone>(preferences: &[(C, Vec<D>)]) -> Result<Vec<D>, String> {
    let num_customers: usize = preferences.len();

    // Sorted distinct drinks, and for every drink the customers who like it.
    let mut drink_set: BTreeSet<D> = BTreeSet::new();
    for i in 0..num_customers {
        if preferences[i].1.is_empty() {
            return Err(format!("customer {} has no favorite drinks", preferences[i].0));
        }
        for drink in preferences[i].1.iter() {
            drink_set.insert(drink.clone());
        }
    }
    let drinks: Vec<D> = drink_set.into_iter().collect();
    let mut customers_of: Vec<Vec<usize>> = vec![Vec::new(); drinks.len()];
    let mut pref_ids: Vec<Vec<usize>> = Vec::new();
    let mut pref_len: Vec<usize> = Vec::new();
    let mut labels: Vec<String> = Vec::new();
    for i in 0..num_customers {
        let mut ids: Vec<usize> = Vec::new();
        for drink in preferences[i].1.iter() {
            let id: usize = drinks.binary_search(drink).unwrap();
            ids.push(id);
            if !customers_of[id].contains(&i) {
                customers_of[id].push(i);
            }
        }
        ids.sort();
        ids.dedup();
        pref_ids.push(ids);
        pref_len.push(preferences[i].1.len());
        labels.push(preferences[i].0.to_string());
    }
    let mut most_coverage: usize = 1;
    for id in 0..customers_of.len() {
        if customers_of[id].len() > most_coverage {
            most_coverage = customers_of[id].len();
        }
    }

    let greedy_cover: Vec<usize> = greedy(num_customers, &customers_of);
    let mut search = Search {
        pref_ids: pref_ids,
        pref_len: pref_len,
        labels: labels,
        customers_of: customers_of,
        most_coverage: most_coverage,
        best: greedy_cover,
    };
    let all_customers: Vec<usize> = (0..num_customers).collect();
    let mut chosen: Vec<usize> = Vec::new();
    search.run(&all_customers, &mut chosen);
    let mut ids: Vec<usize> = search.best.clone();
    ids.sort();
    let mut answer: Vec<D> = Vec::new();
    for id in ids {
        answer.push(drinks[id].clone());
    }
    Ok(answer)
}

fn greedy(num_customers: usize, customers_of: &Vec<Vec<usize>>) -> Vec<usize> {
    let mut remaining: Vec<bool> = vec![true; num_customers];
    let mut chosen: Vec<usize> = Vec::new();
    loop {
        let mut any_left = false;
        for c in 0..num_customers {
            if remaining[c] {
                any_left = true;
            }
        }
        if !any_left {
            break;
        }
        let mut best_drink: usize = 0;
        let mut best_count: i64 = -1;
        for drink in 0..customers_of.len() {
            // sorted drinks; first maximum wins
            let mut count: i64 = 0;
            for &customer in customers_of[drink].iter() {
                if remaining[customer] {
                    count += 1;
                }
            }
            if count > best_count {
                best_count = count;
                best_drink = drink;
            }
        }
        chosen.push(best_drink);
        for &customer in customers_of[best_drink].iter() {
            remaining[customer] = false;
        }
    }
    chosen
}

struct Search {
    pref_ids: Vec<Vec<usize>>,
    pref_len: Vec<usize>,
    labels: Vec<String>,
    customers_of: Vec<Vec<usize>>,
    most_coverage: usize,
    best: Vec<usize>,
}

impl Search {
    fn run(&mut self, uncovered: &Vec<usize>, chosen: &mut Vec<usize>) {
        if uncovered.is_empty() {
            if chosen.len() < self.best.len() {
                self.best = chosen.clone();
            }
            return;
        }
        let needed_more: usize = (uncovered.len() + self.most_coverage - 1) / self.most_coverage;
        if chosen.len() + needed_more >= self.best.len() {
            return;
        }
        // The most constrained customer: fewest liked drinks, ties by label.
        let mut pivot: usize = uncovered[0];
        for &c in uncovered.iter() {
            let better: bool = if self.pref_len[c] != self.pref_len[pivot] {
                self.pref_len[c] < self.pref_len[pivot]
            } else {
                self.labels[c] < self.labels[pivot]
            };
            if better {
                pivot = c;
            }
        }
        let options: Vec<usize> = self.pref_ids[pivot].clone();
        for drink in options {
            chosen.push(drink);
            let mut covered: Vec<bool> = vec![false; self.pref_ids.len()];
            for &c in self.customers_of[drink].iter() {
                covered[c] = true;
            }
            let mut still_uncovered: Vec<usize> = Vec::new();
            for &c in uncovered.iter() {
                if !covered[c] {
                    still_uncovered.push(c);
                }
            }
            self.run(&still_uncovered, chosen);
            chosen.pop();
        }
    }
}

/// Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works.
pub fn fewest_drinks_by_combinations<C, D: Ord + Clone>(preferences: &[(C, Vec<D>)]) -> Result<usize, String> {
    let mut all: BTreeSet<D> = BTreeSet::new();
    for i in 0..preferences.len() {
        for drink in preferences[i].1.iter() {
            all.insert(drink.clone());
        }
    }
    let drinks: Vec<D> = all.into_iter().collect();
    for size in 0..=drinks.len() {
        let mut chosen: Vec<D> = Vec::new();
        if any_group_works(preferences, &drinks, size, 0, &mut chosen) {
            return Ok(size);
        }
    }
    Err("unsatisfiable".to_string())
}

fn any_group_works<C, D: Ord + Clone>(
    preferences: &[(C, Vec<D>)],
    drinks: &Vec<D>,
    size: usize,
    from: usize,
    chosen: &mut Vec<D>,
) -> bool {
    if chosen.len() == size {
        for i in 0..preferences.len() {
            let mut hit = false;
            for drink in preferences[i].1.iter() {
                if chosen.contains(drink) {
                    hit = true;
                    break;
                }
            }
            if !hit {
                return false;
            }
        }
        return true;
    }
    for i in from..drinks.len() {
        chosen.push(drinks[i].clone());
        let works: bool = any_group_works(preferences, drinks, size, i + 1, chosen);
        chosen.pop();
        if works {
            return true;
        }
    }
    false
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

    fn shuffle(&mut self, v: &mut Vec<i32>) {
        let mut i: usize = v.len();
        while i > 1 {
            let j: usize = self.next_int(i);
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

fn satisfies_all<C, D: PartialEq>(preferences: &[(C, Vec<D>)], chosen: &[D]) -> bool {
    for i in 0..preferences.len() {
        let mut hit = false;
        for drink in preferences[i].1.iter() {
            if chosen.contains(drink) {
                hit = true;
                break;
            }
        }
        if !hit {
            return false;
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let preferences: Vec<(i32, Vec<i32>)> = vec![
        (0, vec![0, 1, 3, 6]),
        (1, vec![1, 4, 7]),
        (2, vec![2, 4, 7, 5]),
        (3, vec![3, 2, 5]),
        (4, vec![5, 8]),
    ];
    let result: Vec<i32> = fewest_drinks(&preferences).unwrap();
    t.check(
        1,
        result.len() == 2,
        &format!("prompt example: two drinks suffice | Expected: 2 drinks, Got: {:?}", result),
    );

    t.check(
        2,
        satisfies_all(&preferences, &result) && result == vec![1, 5],
        &format!("the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: {:?}", result),
    );

    let empty: Vec<(i32, Vec<i32>)> = Vec::new();
    let empty_answer: Vec<i32> = fewest_drinks(&empty).unwrap();
    t.check(3, empty_answer.is_empty(), "no customers, no drinks to learn");

    let shared: Vec<(i32, Vec<i32>)> = vec![(0, vec![4]), (1, vec![4]), (2, vec![4, 9])];
    t.check(
        4,
        fewest_drinks(&shared).unwrap().len() == 1,
        "one drink everyone likes",
    );
    let disjoint: Vec<(i32, Vec<i32>)> = vec![(0, vec![1]), (1, vec![2]), (2, vec![3])];
    t.check(
        5,
        fewest_drinks(&disjoint).unwrap().len() == 3,
        "nobody shares a favorite",
    );

    // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
    // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
    let tricky: Vec<(i32, Vec<&str>)> = vec![
        (1, vec!["A", "B"]),
        (2, vec!["A", "C"]),
        (3, vec!["A", "B"]),
        (4, vec!["A", "C"]),
        (5, vec!["B"]),
        (6, vec!["C"]),
    ];
    let tricky_result: Vec<&str> = fewest_drinks(&tricky).unwrap();
    t.check(
        6,
        tricky_result == vec!["B", "C"] && fewest_drinks_by_combinations(&tricky) == Ok(2),
        &format!("a case where the greedy choice (A first) is not optimal | Got: {:?}", tricky_result),
    );

    let hopeless: Vec<(i32, Vec<i32>)> = vec![(0, vec![1]), (1, Vec::new())];
    let raised: bool = fewest_drinks(&hopeless).is_err();
    t.check(
        7,
        raised,
        "a customer with no favorite drinks returns an error (Java: IllegalArgumentException)",
    );

    let named_prefs: Vec<(&str, Vec<&str>)> = vec![
        ("ann", vec!["tea", "milk"]),
        ("bob", vec!["milk"]),
        ("cy", vec!["tea"]),
    ];
    let named: Vec<&str> = fewest_drinks(&named_prefs).unwrap();
    t.check(
        8,
        named == vec!["milk", "tea"],
        &format!("string names | Got: {:?}", named),
    );

    let mut rng = Rng(115);
    let mut bad: Vec<String> = Vec::new();
    let mut sizes: BTreeSet<usize> = BTreeSet::new();
    for round in 0..600 {
        let drinks: usize = 1 + rng.next_int(8);
        let customers: usize = rng.next_int(9);
        let mut data: Vec<(i32, Vec<i32>)> = Vec::new();
        for c in 0..customers {
            let mut pool: Vec<i32> = Vec::new();
            for d in 0..drinks {
                pool.push(d as i32);
            }
            rng.shuffle(&mut pool);
            let count: usize = 1 + rng.next_int(std::cmp::min(drinks, 4));
            data.push((c as i32, pool[..count].to_vec()));
        }
        let chosen: Vec<i32> = fewest_drinks(&data).unwrap();
        sizes.insert(chosen.len());
        let oracle: usize = fewest_drinks_by_combinations(&data).unwrap();
        if chosen.len() != oracle || !satisfies_all(&data, &chosen) {
            bad.push(format!("{:?}", data));
        }
    }
    let ok: bool = bad.is_empty() && sizes.len() >= 3;
    let shown: usize = std::cmp::min(1, bad.len());
    t.check(
        9,
        ok,
        &format!(
            "600 seeded random bars: the answer is optimal (equals trying every group) and satisfies everyone; answer sizes seen: {:?} | Bad: {:?}",
            sizes,
            &bad[..shown]
        ),
    );

    let mut bar: Vec<(i32, Vec<i32>)> = Vec::new();
    for c in 0..60i32 {
        bar.push((c, vec![c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12]));
    }
    let result10: Vec<i32> = fewest_drinks(&bar).unwrap();
    t.check(
        10,
        result10.len() == fewest_drinks_by_combinations(&bar).unwrap() && satisfies_all(&bar, &result10),
        &format!("a 60-customer, 12-drink bar is still solved exactly | Got: {:?}", result10),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
