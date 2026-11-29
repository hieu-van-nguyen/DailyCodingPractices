// This problem was asked by Apple.
//
// Given a linked list, uniformly shuffle the nodes. What if we want to
// prioritize space over time?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

/// Seeded pseudo-random generator (splitmix64); stands in for java.util.Random.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    pub fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    /// Uniform-enough integer in 0..bound (bound > 0).
    pub fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
    }
}

/// Singly linked node stored in an arena (`List::nodes`); `next` is an index into the arena. The shuffles only
/// relink `next`, so the node identity (arena index) is preserved, like reusing the Java node objects.
pub struct ListNode {
    pub val: i32,
    pub next: Option<usize>,
}

pub struct List {
    pub nodes: Vec<ListNode>,
    pub head: Option<usize>,
}

pub fn from_list(values: &[i32]) -> List {
    let mut nodes: Vec<ListNode> = Vec::new();
    for i in 0..values.len() {
        let next: Option<usize> = if i + 1 < values.len() { Some(i + 1) } else { None };
        nodes.push(ListNode { val: values[i], next: next });
    }
    let head: Option<usize> = if values.is_empty() { None } else { Some(0) };
    List { nodes: nodes, head: head }
}

pub fn to_list(list: &List) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut cur: Option<usize> = list.head;
    while let Some(idx) = cur {
        values.push(list.nodes[idx].val);
        cur = list.nodes[idx].next;
        if values.len() > list.nodes.len() {
            break; // a cycle would otherwise loop forever
        }
    }
    values
}

/// Time first: copy the node references into an array, run a Fisher-Yates shuffle (for i from the end, swap
/// with a uniformly random index 0..i), and relink the nodes in the new order. Every one of the n! orders is
/// equally likely. The nodes themselves are reused, not copied. Returns the new head (also stored in
/// `list.head`).
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the array of nodes
pub fn shuffle_fast(list: &mut List, rng: &mut Rng) -> Option<usize> {
    let mut order: Vec<usize> = Vec::new();
    let mut cur: Option<usize> = list.head;
    while let Some(idx) = cur {
        order.push(idx);
        cur = list.nodes[idx].next;
    }
    let mut i: usize = order.len();
    while i > 1 {
        i -= 1;
        let j: usize = rng.next_int((i + 1) as u64) as usize;
        order.swap(i, j);
    }
    for i in 0..order.len() {
        if i + 1 < order.len() {
            let nx: usize = order[i + 1];
            list.nodes[order[i]].next = Some(nx);
        } else {
            list.nodes[order[i]].next = None;
        }
    }
    let new_head: Option<usize> = if order.is_empty() { None } else { Some(order[0]) };
    list.head = new_head;
    new_head
}

fn length(list: &List, head: Option<usize>) -> usize {
    let mut count: usize = 0;
    let mut cur: Option<usize> = head;
    while let Some(idx) = cur {
        count += 1;
        cur = list.nodes[idx].next;
    }
    count
}

/// Cuts the list after `count` nodes (count at least 1); returns the head of the remainder.
fn split(list: &mut List, head: usize, count: usize) -> Option<usize> {
    let mut h: usize = head;
    for _ in 0..(count - 1) {
        h = list.nodes[h].next.unwrap();
    }
    let rest: Option<usize> = list.nodes[h].next;
    list.nodes[h].next = None;
    rest
}

/// Interleaves two lists uniformly at random: take the next node from `a` with probability (nodes left
/// in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then equally
/// likely.
fn random_merge(
    list: &mut List,
    a_head: Option<usize>,
    b_head: Option<usize>,
    length_a: usize,
    length_b: usize,
    rng: &mut Rng,
) -> Option<usize> {
    let mut a: Option<usize> = a_head;
    let mut b: Option<usize> = b_head;
    let mut la: usize = length_a;
    let mut lb: usize = length_b;
    let mut result_head: Option<usize> = None;
    let mut tail: Option<usize> = None;

    while la > 0 && lb > 0 {
        let take_a: bool = rng.next_int((la + lb) as u64) < (la as u64);
        let x: usize;
        if take_a {
            x = a.unwrap();
            a = list.nodes[x].next;
            la -= 1;
        } else {
            x = b.unwrap();
            b = list.nodes[x].next;
            lb -= 1;
        }
        match tail {
            None => {
                result_head = Some(x);
            }
            Some(t) => {
                list.nodes[t].next = Some(x);
            }
        }
        tail = Some(x);
    }

    let rest: Option<usize> = if la > 0 { a } else { b };
    match tail {
        None => {
            result_head = rest;
        }
        Some(t) => {
            list.nodes[t].next = rest;
        }
    }
    result_head
}

fn shuffle_sized(list: &mut List, head: Option<usize>, len: usize, rng: &mut Rng) -> Option<usize> {
    if len < 2 {
        return head;
    }
    let half: usize = len / 2;
    let rest: Option<usize> = split(list, head.unwrap(), half);
    let left: Option<usize> = shuffle_sized(list, head, half, rng);
    let right: Option<usize> = shuffle_sized(list, rest, len - half, rng);
    random_merge(list, left, right, half, len - half, rng)
}

/// Space first: no array. Shuffle like a merge sort, a "random riffle": split the list in half, shuffle each
/// half recursively, then merge the two halves by choosing the next node from the left half with probability
/// leftRemaining / (leftRemaining + rightRemaining). This is uniform: by induction each half is a uniformly
/// random order of its own nodes, the merge is a uniformly random interleaving, and every final order arises
/// from exactly one (split, orders, interleaving) combination, so all n! orders have equal probability.
///
/// Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
/// at the price of O(n log n) time. Returns the new head (also stored in `list.head`).
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(log n) for the recursion
pub fn shuffle_low_space(list: &mut List, rng: &mut Rng) -> Option<usize> {
    let head: Option<usize> = list.head;
    let n: usize = length(list, head);
    let new_head: Option<usize> = shuffle_sized(list, head, n, rng);
    list.head = new_head;
    new_head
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

/// Dispatches to the shuffle under test: 0 = fast, 1 = low-space (Java used a list of method references).
fn run_shuffle(which: usize, list: &mut List, rng: &mut Rng) -> Option<usize> {
    if which == 0 {
        shuffle_fast(list, rng)
    } else {
        shuffle_low_space(list, rng)
    }
}

fn factorial(n: usize) -> i64 {
    let mut result: i64 = 1;
    for i in 2..=n {
        result *= i as i64;
    }
    result
}

fn permute(current: &mut Vec<i32>, used: &mut Vec<bool>, n: usize, out: &mut HashSet<Vec<i32>>) {
    if current.len() == n {
        out.insert(current.clone());
        return;
    }
    for i in 0..n {
        if !used[i] {
            used[i] = true;
            current.push(i as i32);
            permute(current, used, n, out);
            current.pop();
            used[i] = false;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let names: Vec<&str> = vec!["fast", "low-space"];

    for s in 0..2usize {
        let mut rng = Rng::new(144);
        let mut values: Vec<i32> = Vec::new();
        for i in 0..10 {
            values.push(i);
        }
        let mut list: List = from_list(&values);
        let result: Option<usize> = run_shuffle(s, &mut list, &mut rng);

        // Walk the shuffled list by node identity (arena index); stop after 1000 steps so a cycle fails
        // the check instead of hanging.
        let mut walked: Vec<usize> = Vec::new();
        let mut cur: Option<usize> = result;
        while let Some(idx) = cur {
            walked.push(idx);
            cur = list.nodes[idx].next;
            if walked.len() >= 1000 {
                break;
            }
        }
        let count: usize = walked.len();
        let last_ends: bool = match walked.last() {
            None => false,
            Some(l) => list.nodes[*l].next.is_none(),
        };
        let mut shuffled_nodes: Vec<usize> = walked.clone();
        shuffled_nodes.sort();
        let all_nodes: Vec<usize> = (0..10).collect();

        let mut sorted: Vec<i32> = to_list(&list);
        sorted.sort();
        let ok: bool = sorted == values && count == 10 && shuffled_nodes == all_nodes && last_ends;
        t.check(
            (s + 1) as u32,
            ok,
            &format!(
                "{}: the same ten nodes come back, each exactly once, ending with null | Got: {:?}",
                names[s],
                to_list(&list)
            ),
        );
    }

    let mut number: u32 = 2;
    for s in 0..2usize {
        number += 1;
        let mut empty: List = from_list(&[]);
        let empty_ok: bool = run_shuffle(s, &mut empty, &mut Rng::new(1)).is_none();
        let mut single: List = from_list(&[7]);
        run_shuffle(s, &mut single, &mut Rng::new(1));
        let ok: bool = empty_ok && to_list(&single) == vec![7];
        t.check(number, ok, &format!("{}: empty and single-node lists", names[s]));
    }

    for s in 0..2usize {
        for n in 3..=5usize {
            number += 1;
            let mut rng = Rng::new(145 + n as u64);
            let mut base: Vec<i32> = Vec::new();
            for i in 0..n {
                base.push(i as i32);
            }
            let fact: i64 = factorial(n);
            let trials: i64 = 3000 * fact;
            let mut counts: HashMap<Vec<i32>, i64> = HashMap::new();
            for _trial in 0..trials {
                let mut list: List = from_list(&base);
                run_shuffle(s, &mut list, &mut rng);
                let key: Vec<i32> = to_list(&list);
                let entry = counts.entry(key).or_insert(0);
                *entry += 1;
            }
            let expected: f64 = (trials as f64) / (fact as f64);
            let mut worst: f64 = 0.0;
            for (_key, c) in counts.iter() {
                let dev: f64 = ((*c as f64) - expected).abs() / expected;
                if dev > worst {
                    worst = dev;
                }
            }
            let mut permutations: HashSet<Vec<i32>> = HashSet::new();
            let mut current: Vec<i32> = Vec::new();
            let mut used: Vec<bool> = vec![false; n];
            permute(&mut current, &mut used, n, &mut permutations);
            let mut key_set: HashSet<Vec<i32>> = HashSet::new();
            for key in counts.keys() {
                key_set.insert(key.clone());
            }
            let ok: bool = (counts.len() as i64) == fact && key_set == permutations && worst < 0.12;
            t.check(
                number,
                ok,
                &format!(
                    "{}: n = {}, all {} orders occur, each within 12% of {} of {} shuffles (worst deviation {:.1}%)",
                    names[s],
                    n,
                    fact,
                    expected as i64,
                    trials,
                    worst * 100.0
                ),
            );
        }
    }

    number += 1;
    let mut big_values: Vec<i32> = Vec::new();
    for i in 0..100_000 {
        big_values.push(i);
    }
    let mut big_list: List = from_list(&big_values);
    shuffle_low_space(&mut big_list, &mut Rng::new(1));
    let mut sorted: Vec<i32> = to_list(&big_list);
    sorted.sort();
    let mut ok: bool = sorted.len() == big_values.len();
    let mut i: usize = 0;
    while ok && i < big_values.len() {
        ok = sorted[i] == big_values[i];
        i += 1;
    }
    t.check(number, ok, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
