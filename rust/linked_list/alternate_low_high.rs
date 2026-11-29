// This problem was asked by Fitbit.
//
// Given a linked list, rearrange the node values such that they appear in
// alternating low -> high -> low -> high ... form. For example, given
// 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    pub fn new(val: i32) -> ListNode {
        ListNode { val: val, next: None }
    }
}

/// One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
/// must be <= their successor, nodes at odd positions >= their successor. When a pair is the wrong way
/// round, swap the two values. A swap never breaks the pair before it: if position i is odd and was <= its
/// successor but we swap them, the new value at i is the larger one, still >= the node before it (that
/// node, at an even position, was <= the old value, and the new value is larger still). Only the node
/// values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
///
/// For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
/// allowed (non-strict).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn alternate_low_high(mut head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
    {
        let mut node: Option<&mut Box<ListNode>> = head.as_mut();
        let mut position: usize = 0;
        while let Some(n) = node {
            let next_val: i32 = match n.next.as_ref() {
                Some(x) => x.val,
                None => break,
            };
            let out_of_order = if position % 2 == 0 { n.val > next_val } else { n.val < next_val };
            if out_of_order {
                let tmp = n.val;
                n.val = next_val;
                if let Some(x) = n.next.as_mut() {
                    x.val = tmp;
                }
            }
            node = n.next.as_mut();
            position += 1;
        }
    }
    head
}

pub fn from_list(values: &[i32]) -> Option<Box<ListNode>> {
    let mut head: Option<Box<ListNode>> = None;
    for i in (0..values.len()).rev() {
        head = Some(Box::new(ListNode { val: values[i], next: head }));
    }
    head
}

pub fn to_list(head: &Option<Box<ListNode>>) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        values.push(node.val);
        cur = &node.next;
    }
    values
}

/// Addresses of the nodes in list order (used to check that the same node objects stay in place).
fn node_addrs(head: &Option<Box<ListNode>>) -> Vec<usize> {
    let mut addrs: Vec<usize> = Vec::new();
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        let p: *const ListNode = &**node;
        addrs.push(p as usize);
        cur = &node.next;
    }
    addrs
}

pub fn is_alternating(values: &[i32]) -> bool {
    let mut i: usize = 0;
    while i + 1 < values.len() {
        let a = values[i];
        let b = values[i + 1];
        let bad = if i % 2 == 0 { a > b } else { a < b };
        if bad {
            return false;
        }
        i += 1;
    }
    true
}

fn sorted(values: &[i32]) -> Vec<i32> {
    let mut copy: Vec<i32> = values.to_vec();
    copy.sort();
    copy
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

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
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

    let head = from_list(&[1, 2, 3, 4, 5]);
    let mut result = to_list(&alternate_low_high(head));
    t.check(
        1,
        result == vec![1, 3, 2, 5, 4],
        &format!("prompt example | Expected: [1, 3, 2, 5, 4], Got: {:?}", result),
    );

    let head = from_list(&[]);
    t.check(2, alternate_low_high(head).is_none(), "empty list");
    t.check(3, to_list(&alternate_low_high(from_list(&[7]))) == vec![7], "single node");

    result = to_list(&alternate_low_high(from_list(&[5, 4, 3, 2, 1])));
    t.check(
        4,
        is_alternating(&result) && sorted(&result) == vec![1, 2, 3, 4, 5],
        &format!("descending input | Got: {:?}", result),
    );

    result = to_list(&alternate_low_high(from_list(&[2, 2, 2, 2])));
    t.check(5, result == vec![2, 2, 2, 2], &format!("equal values are fine | Got: {:?}", result));

    let head = from_list(&[3, 1, 2]);
    let addrs_before = node_addrs(&head);
    let returned = alternate_low_high(head);
    let addrs_after = node_addrs(&returned);
    let ok = addrs_before.len() == 3 && addrs_before == addrs_after && is_alternating(&to_list(&returned));
    t.check(
        6,
        ok,
        &format!(
            "only values move: same head and same node objects in the same order | Got: {:?}",
            to_list(&returned)
        ),
    );

    let mut rng = Rng(75);
    let mut bad: Vec<Vec<i32>> = Vec::new();
    for _round in 0..500 {
        let len = rng.next_int(13) as usize;
        let mut values: Vec<i32> = Vec::new();
        for _i in 0..len {
            values.push(rng.next_int(10) as i32);
        }
        let original = to_list(&from_list(&values));
        let out = to_list(&alternate_low_high(from_list(&values)));
        if !is_alternating(&out) || sorted(&out) != sorted(&original) {
            bad.push(original);
        }
    }
    let shown = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        7,
        bad.is_empty(),
        &format!(
            "500 seeded random lists end low-high-low-high with the same values | Bad: {:?}",
            &bad[..shown]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
