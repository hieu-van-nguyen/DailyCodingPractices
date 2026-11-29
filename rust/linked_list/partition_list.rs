// This problem was asked by LinkedIn.
//
// Given a linked list of numbers and a pivot k, partition the linked list
// so that all nodes less than k come before nodes greater than or equal to
// k.
//
// For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
// solution could be 1 -> 0 -> 5 -> 8 -> 3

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

/// Build two chains while walking the list once: nodes with val < k go onto `before`, the rest onto
/// `after`, each appended at its tail, then the two chains are joined. Appending in order makes the
/// partition stable: nodes keep their original relative order inside each group, which gives exactly the
/// prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of `after` is cut so no
/// cycle is left behind (each node's `next` is detached as it is moved, so the last one ends with None).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn partition(head: Option<Box<ListNode>>, k: i32) -> Option<Box<ListNode>> {
    let mut before_head: Box<ListNode> = Box::new(ListNode::new(0)); // dummy heads
    let mut after_head: Box<ListNode> = Box::new(ListNode::new(0));
    {
        let mut before: &mut Box<ListNode> = &mut before_head;
        let mut after: &mut Box<ListNode> = &mut after_head;

        let mut node: Option<Box<ListNode>> = head;
        while let Some(mut n) = node {
            node = n.next.take();
            if n.val < k {
                before.next = Some(n);
                before = before.next.as_mut().unwrap();
            } else {
                after.next = Some(n);
                after = after.next.as_mut().unwrap();
            }
        }

        // Join the chains; `after` is no longer used, so its borrow of `after_head` has ended.
        before.next = after_head.next.take();
    }
    before_head.next.take()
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

/// Heap addresses of the nodes, in list order (identity of the node objects; moving a Box keeps its address).
fn node_ids(head: &Option<Box<ListNode>>) -> Vec<usize> {
    let mut ids: Vec<usize> = Vec::new();
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        let p: *const ListNode = &**node;
        ids.push(p as usize);
        cur = &node.next;
    }
    ids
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![5, 1, 8, 0, 3],
        vec![],
        vec![1, 2, 3],          // everything is smaller
        vec![4, 5, 6],          // nothing is smaller
        vec![3, 3, 3],          // equal to the pivot goes after
        vec![3, 1, 2],
        vec![1],
        vec![9, 1, 9, 1, 5, 0], // stable within each group
    ];
    let ks: Vec<i32> = vec![3, 3, 10, 1, 3, 3, 1, 5];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![1, 0, 5, 8, 3],
        vec![],
        vec![1, 2, 3],
        vec![4, 5, 6],
        vec![3, 3, 3],
        vec![1, 2, 3],
        vec![1],
        vec![1, 1, 0, 9, 9, 5],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: Vec<i32> = to_list(&partition(from_list(&inputs[i]), ks[i]));
        let expected: Vec<i32> = to_list(&from_list(&expecteds[i]));
        t.check(
            number,
            result == expected,
            &format!("{:?}, k={} | Expected: {:?}, Got: {:?}", inputs[i], ks[i], expected, result),
        );
    }

    number += 1;
    let head: Option<Box<ListNode>> = from_list(&[5, 1, 8, 0, 3]);
    let mut originals: Vec<usize> = node_ids(&head);
    originals.sort();
    let partitioned: Option<Box<ListNode>> = partition(head, 3);
    let mut result_ids: Vec<usize> = node_ids(&partitioned);
    result_ids.sort();
    let ok: bool = result_ids == originals && result_ids.len() == 5;
    t.check(number, ok, "the same node objects are relinked, none lost or duplicated");

    number += 1;
    let mut rng = Rng::new(34);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..300 {
        let len: usize = rng.next_int(11) as usize;
        let mut values: Vec<i32> = Vec::new();
        for _i in 0..len {
            values.push(rng.next_int(10) as i32);
        }
        let k: i32 = rng.next_int(11) as i32;
        let mut expected: Vec<i32> = Vec::new(); // stable oracle
        for i in 0..values.len() {
            if values[i] < k {
                expected.push(values[i]);
            }
        }
        for i in 0..values.len() {
            if values[i] >= k {
                expected.push(values[i]);
            }
        }
        if to_list(&partition(from_list(&values), k)) != expected {
            bad.push(format!("{:?}, k={}", values, k));
        }
    }
    let shown: usize = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        number,
        bad.is_empty(),
        &format!("300 seeded random lists match the stable-partition oracle | Bad: {:?}", &bad[..shown]),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
