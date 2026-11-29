// This problem was asked by Amazon.
//
// Given a linked list, remove all consecutive nodes that sum to zero. Print
// out the remaining nodes.
//
// For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
// In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
// only 5

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

/// Singly linked node stored in an arena (`List::nodes`); `next` is an index into the arena. Removing nodes
/// only relinks `next`, so the surviving nodes keep their identity (arena index).
pub struct ListNode {
    pub val: i64,
    pub next: Option<usize>,
}

pub struct List {
    pub nodes: Vec<ListNode>,
    pub head: Option<usize>,
}

pub fn from_list(values: &[i64]) -> List {
    let mut nodes: Vec<ListNode> = Vec::new();
    for i in 0..values.len() {
        let next: Option<usize> = if i + 1 < values.len() { Some(i + 1) } else { None };
        nodes.push(ListNode { val: values[i], next: next });
    }
    let head: Option<usize> = if values.is_empty() { None } else { Some(0) };
    List { nodes: nodes, head: head }
}

pub fn to_list(list: &List) -> Vec<i64> {
    let mut values: Vec<i64> = Vec::new();
    let mut cur: Option<usize> = list.head;
    while let Some(idx) = cur {
        values.push(list.nodes[idx].val);
        cur = list.nodes[idx].next;
    }
    values
}

/// Arena indices of the nodes in list order (node identity).
pub fn node_indices(list: &List) -> Vec<usize> {
    let mut ids: Vec<usize> = Vec::new();
    let mut cur: Option<usize> = list.head;
    while let Some(idx) = cur {
        ids.push(idx);
        cur = list.nodes[idx].next;
    }
    ids
}

/// Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
/// zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
/// - Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
///   occurrences overwrite earlier ones).
/// - Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
///   whose sum was s, which skips everything between.
///
/// Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
/// only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
/// the original nodes, in their original order.
///
/// The result contains no run of consecutive nodes that sums to zero. (When several different removal
/// orders are possible, the one chosen here is the leftmost-longest.) Running sums use i64 and are
/// exact as long as the total of absolute values fits in an i64. The new head is stored in `list.head`.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn remove_zero_sum_sublists(list: &mut List) -> Option<usize> {
    let dummy: usize = list.nodes.len();
    list.nodes.push(ListNode { val: 0, next: list.head });

    let mut last_with_sum: HashMap<i64, usize> = HashMap::new();
    let mut running: i64 = 0;
    let mut node: Option<usize> = Some(dummy);
    while let Some(n) = node {
        running += list.nodes[n].val;
        last_with_sum.insert(running, n);
        node = list.nodes[n].next;
    }

    running = 0;
    node = Some(dummy);
    while let Some(n) = node {
        running += list.nodes[n].val;
        let last: usize = *last_with_sum.get(&running).unwrap();
        let after: Option<usize> = list.nodes[last].next;
        list.nodes[n].next = after;
        node = after;
    }

    let new_head: Option<usize> = list.nodes[dummy].next;
    list.nodes.pop(); // discard the dummy (it is the last node of the arena)
    list.head = new_head;
    new_head
}

/// Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left.
pub fn remaining_text(list: &List) -> String {
    let values: Vec<i64> = to_list(list);
    if values.is_empty() {
        return "(empty)".to_string();
    }
    let mut sb: String = String::new();
    for i in 0..values.len() {
        if i > 0 {
            sb.push_str(" -> ");
        }
        sb.push_str(&values[i].to_string());
    }
    sb
}

/// Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left.
pub fn print_remaining(list: &List) {
    println!("{}", remaining_text(list));
}

pub fn has_zero_sum_run(values: &[i64]) -> bool {
    for i in 0..values.len() {
        let mut sum: i64 = 0;
        for j in i..values.len() {
            sum += values[j];
            if sum == 0 {
                return true;
            }
        }
    }
    false
}

/// Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
/// zero, until no such run remains. (Different deletion orders can end in different lists.)
pub fn reachable_results(values: &[i64]) -> HashSet<Vec<i64>> {
    let mut seen: HashSet<Vec<i64>> = HashSet::new();
    let mut finals: HashSet<Vec<i64>> = HashSet::new();
    let mut stack: Vec<Vec<i64>> = Vec::new();
    stack.push(values.to_vec());
    while let Some(current) = stack.pop() {
        if !seen.insert(current.clone()) {
            continue;
        }
        let mut any_move: bool = false;
        for i in 0..current.len() {
            let mut sum: i64 = 0;
            for j in i..current.len() {
                sum += current[j];
                if sum == 0 {
                    any_move = true;
                    let mut next: Vec<i64> = current[..i].to_vec();
                    next.extend_from_slice(&current[j + 1..]);
                    stack.push(next);
                }
            }
        }
        if !any_move {
            finals.insert(current);
        }
    }
    finals
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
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

fn main() {
    let mut t = Tester { failures: 0 };

    let mut first_list: List = from_list(&[3, 4, -7, 5, -6, 6]);
    remove_zero_sum_sublists(&mut first_list);
    let first: Vec<i64> = to_list(&first_list);
    t.check(1, first == vec![5i64], &format!("prompt example | Expected: [5], Got: {:?}", first));

    let inputs: Vec<Vec<i64>> = vec![
        vec![],
        vec![0],
        vec![1],
        vec![1, -1],
        vec![1, 2, 3],
        vec![1, 2, -3, 3, 1],
        vec![1, 2, 3, -3, 4],
        vec![1, 2, 3, -3, -2],
        vec![0, 0, 0],
        vec![5, -5, 7, -7, 9],
    ];
    let expecteds: Vec<Vec<i64>> = vec![
        vec![],
        vec![],
        vec![1],
        vec![],
        vec![1, 2, 3],
        vec![3, 1],
        vec![1, 2, 4],
        vec![1],
        vec![],
        vec![9],
    ];
    let mut number: u32 = 1;
    for i in 0..inputs.len() {
        number += 1;
        let mut list: List = from_list(&inputs[i]);
        remove_zero_sum_sublists(&mut list);
        let result: Vec<i64> = to_list(&list);
        let ok: bool = result == expecteds[i] && reachable_results(&inputs[i]).contains(&result);
        t.check(
            number,
            ok,
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    // Java captured System.out and compared the printed text; stdout cannot be captured in a single-file
    // std-only Rust program, so the same text is assembled from remaining_text (which print_remaining prints).
    number += 1;
    let mut list_a: List = from_list(&[3, 4, -7, 5, -6, 6, 2]);
    remove_zero_sum_sublists(&mut list_a);
    let mut list_b: List = from_list(&[1, -1]);
    remove_zero_sum_sublists(&mut list_b);
    let printed: String = format!("{}\n{}\n", remaining_text(&list_a), remaining_text(&list_b));
    t.check(
        number,
        printed == "5 -> 2\n(empty)\n",
        &format!("the remaining nodes are printed with arrows | Got: \"{}\"", printed.replace("\n", "\\n")),
    );

    number += 1;
    let mut list: List = from_list(&[1, 2, -3, 4, 5]);
    let original_nodes: Vec<usize> = node_indices(&list);
    remove_zero_sum_sublists(&mut list);
    let kept_nodes: Vec<usize> = node_indices(&list);
    t.check(
        number,
        kept_nodes.len() == 2 && kept_nodes[0] == original_nodes[3] && kept_nodes[1] == original_nodes[4],
        "the surviving nodes are the original node objects, in order",
    );

    number += 1;
    let mut rng = Rng::new(120);
    let mut bad: Vec<Vec<i64>> = Vec::new();
    let mut shrunk: u32 = 0;
    for _round in 0..1500 {
        let len: usize = rng.next_int(10) as usize;
        let mut values: Vec<i64> = Vec::new();
        for _i in 0..len {
            values.push(rng.next_int(7) as i64 - 3);
        }
        let mut list: List = from_list(&values);
        remove_zero_sum_sublists(&mut list);
        let result: Vec<i64> = to_list(&list);
        if result.len() < values.len() {
            shrunk += 1;
        }
        if has_zero_sum_run(&result) || !reachable_results(&values).contains(&result) {
            bad.push(values.clone());
        }
    }
    let shown: usize = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        number,
        bad.is_empty() && shrunk > 300,
        &format!(
            "1500 seeded random lists: no zero-sum run remains, and the result is one a sequence of removals can reach ({} lists shrank) | Bad: {:?}",
            shrunk,
            &bad[..shown]
        ),
    );

    number += 1;
    let mut big_values: Vec<i64> = vec![0; 100_001];
    for i in 0..50_000 {
        big_values[i] = 1;
        big_values[50_000 + i] = -1;
    }
    big_values[100_000] = 7;
    let mut big_list: List = from_list(&big_values);
    remove_zero_sum_sublists(&mut big_list);
    t.check(number, to_list(&big_list) == vec![7i64], "100001 nodes handled without recursion");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
