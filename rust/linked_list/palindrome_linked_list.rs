// This problem was asked by Google.
//
// Determine whether a doubly linked list is a palindrome. What if it's
// singly linked?
//
// For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
// False

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Doubly linked node stored in an arena (`DList::nodes`); `prev`/`next` are indices into the arena.
pub struct DNode {
    pub val: i32,
    pub prev: Option<usize>,
    pub next: Option<usize>,
}

/// Doubly linked list: an arena of nodes plus the index of the head (None when empty).
pub struct DList {
    pub nodes: Vec<DNode>,
    pub head: Option<usize>,
}

/// Singly linked node with an owned `next`.
pub struct SNode {
    pub val: i32,
    pub next: Option<Box<SNode>>,
}

/// Walk to the tail, then move one pointer inward from each end, comparing values. Stop when the pointers
/// meet (odd length) or when the front pointer's next is the back pointer (even length).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn is_palindrome_doubly(list: &DList) -> bool {
    let head: usize = match list.head {
        None => return true,
        Some(h) => h,
    };

    let mut tail: usize = head;
    while let Some(nx) = list.nodes[tail].next {
        tail = nx;
    }

    let mut lo: usize = head;
    let mut hi: usize = tail;
    while lo != hi {
        if list.nodes[lo].val != list.nodes[hi].val {
            return false;
        }
        if list.nodes[lo].next == Some(hi) {
            break;
        }
        lo = list.nodes[lo].next.unwrap();
        hi = list.nodes[hi].prev.unwrap();
    }
    true
}

fn reverse(head: Option<Box<SNode>>) -> Option<Box<SNode>> {
    let mut prev: Option<Box<SNode>> = None;
    let mut cur: Option<Box<SNode>> = head;
    while let Some(mut node) = cur {
        cur = node.next.take();
        node.next = prev;
        prev = Some(node);
    }
    prev
}

fn length(head: &Option<Box<SNode>>) -> usize {
    let mut count: usize = 0;
    let mut cur: &Option<Box<SNode>> = head;
    while let Some(node) = cur {
        count += 1;
        cur = &node.next;
    }
    count
}

/// The `next` slot after `idx` nodes (idx = 0 is the head slot itself).
fn slot_at(head: &mut Option<Box<SNode>>, idx: usize) -> &mut Option<Box<SNode>> {
    let mut cur: &mut Option<Box<SNode>> = head;
    for _ in 0..idx {
        cur = &mut cur.as_mut().unwrap().next;
    }
    cur
}

/// No backward pointers, so find the middle, reverse the second half in place, compare it against the first
/// half, then reverse it back so the caller's list is left exactly as found. (Java used slow/fast pointers;
/// with owned links the length is counted first, which is the same O(n) time and O(1) space.) For odd length
/// the middle node stays with the first half and is skipped by the comparison.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn is_palindrome_singly(head: &mut Option<Box<SNode>>) -> bool {
    let n: usize = length(head);
    if n == 0 {
        return true;
    }

    // Index of the first node of the second half: n/2 for even n, n/2 + 1 for odd n.
    let second_idx: usize = (n + 1) / 2;
    let second_start: Option<Box<SNode>> = slot_at(head, second_idx).take();
    let reversed_head: Option<Box<SNode>> = reverse(second_start);

    let mut result: bool = true;
    {
        let mut first: &Option<Box<SNode>> = &*head;
        let mut second: &Option<Box<SNode>> = &reversed_head;
        while let Some(sn) = second {
            let fnode: &Box<SNode> = first.as_ref().unwrap();
            if fnode.val != sn.val {
                result = false;
                break;
            }
            first = &fnode.next;
            second = &sn.next;
        }
    }

    let restored: Option<Box<SNode>> = reverse(reversed_head); // restore the second half
    *slot_at(head, second_idx) = restored;
    result
}

pub fn build_singly(values: &[i32]) -> Option<Box<SNode>> {
    let mut head: Option<Box<SNode>> = None;
    for i in (0..values.len()).rev() {
        head = Some(Box::new(SNode { val: values[i], next: head }));
    }
    head
}

pub fn build_doubly(values: &[i32]) -> DList {
    let mut nodes: Vec<DNode> = Vec::new();
    let mut head: Option<usize> = None;
    let mut tail: Option<usize> = None;
    for i in 0..values.len() {
        let idx: usize = nodes.len();
        nodes.push(DNode { val: values[i], prev: tail, next: None });
        match tail {
            None => {
                head = Some(idx);
            }
            Some(t) => {
                nodes[t].next = Some(idx);
            }
        }
        tail = Some(idx);
    }
    DList { nodes: nodes, head: head }
}

pub fn singly_to_list(head: &Option<Box<SNode>>) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut cur: &Option<Box<SNode>> = head;
    while let Some(node) = cur {
        values.push(node.val);
        cur = &node.next;
    }
    values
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

fn main() {
    let mut t = Tester { failures: 0 };

    let value_sets: Vec<Vec<i32>> = vec![
        vec![1, 4, 3, 4, 1],
        vec![1, 4],
        vec![],
        vec![7],
        vec![1, 2, 2, 1],
        vec![1, 2, 3, 1],
    ];
    let expecteds: Vec<bool> = vec![true, false, true, true, true, false];

    let mut number: u32 = 0;
    for i in 0..value_sets.len() {
        let values: &Vec<i32> = &value_sets[i];
        number += 1;
        let doubly: bool = is_palindrome_doubly(&build_doubly(values));
        t.check(
            number,
            doubly == expecteds[i],
            &format!("doubly {:?} | Expected: {}, Got: {}", values, expecteds[i], doubly),
        );
        number += 1;
        let mut singly_list: Option<Box<SNode>> = build_singly(values);
        let singly: bool = is_palindrome_singly(&mut singly_list);
        t.check(
            number,
            singly == expecteds[i],
            &format!("singly {:?} | Expected: {}, Got: {}", values, expecteds[i], singly),
        );
    }

    // The singly-linked check temporarily reverses half the list; the caller's list must come back intact
    // for both outcomes.
    let restore_sets: Vec<Vec<i32>> = vec![vec![1, 2, 3, 2, 1], vec![1, 2, 3, 4]];
    for values in restore_sets.iter() {
        number += 1;
        let mut head: Option<Box<SNode>> = build_singly(values);
        is_palindrome_singly(&mut head);
        let restored: Vec<i32> = singly_to_list(&head);
        let expected: Vec<i32> = singly_to_list(&build_singly(values));
        t.check(
            number,
            restored == expected,
            &format!("singly list restored after check | Expected: {:?}, Got: {:?}", expected, restored),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
