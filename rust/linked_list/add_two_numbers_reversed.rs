// This problem was asked by Microsoft.
//
// Let's represent an integer in a linked list format by having each node
// represent a digit in the number. The nodes make up the number in
// reversed order.
//
// For example, the following linked list:
//
// 1 -> 2 -> 3 -> 4 -> 5
//
// is the number 54321.
//
// Given two linked lists in this format, return their sum in the same
// linked list format.
//
// For example, given
//
// 9 -> 9
// 5 -> 2
//
// return 124 (99 + 25) as:
//
// 4 -> 2 -> 1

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

/// Because the least significant digit comes first, the lists can be added exactly like grade-school
/// addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
/// rest. Keep going while either list has digits left or a carry remains, so a final carry becomes a
/// new most-significant node. A list that runs out early just contributes 0. Inputs are not modified (they are
/// only borrowed); the result is built from fresh nodes.
///
/// Time Complexity: O(max(n, m))
/// Space Complexity: O(max(n, m)) for the result
pub fn add_two_numbers(a: &Option<Box<ListNode>>, b: &Option<Box<ListNode>>) -> Option<Box<ListNode>> {
    let mut digits: Vec<i32> = Vec::new();
    let mut pa: &Option<Box<ListNode>> = a;
    let mut pb: &Option<Box<ListNode>> = b;
    let mut carry: i32 = 0;

    while pa.is_some() || pb.is_some() || carry != 0 {
        let mut total = carry;
        if let Some(node) = pa {
            total += node.val;
            pa = &node.next;
        }
        if let Some(node) = pb {
            total += node.val;
            pb = &node.next;
        }
        carry = total / 10;
        let digit = total % 10;
        digits.push(digit);
    }

    from_list(&digits)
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

    let list_as: Vec<Vec<i32>> = vec![
        vec![9, 9],
        vec![1, 2, 3, 4, 5],
        vec![5],
        vec![9, 9, 9],
        vec![0],
        vec![],
        vec![],
    ];
    let list_bs: Vec<Vec<i32>> = vec![
        vec![5, 2],
        vec![0],
        vec![5],
        vec![1],
        vec![0],
        vec![],
        vec![3, 4],
    ];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![4, 2, 1],          // 99 + 25 = 124
        vec![1, 2, 3, 4, 5],    // 54321 + 0
        vec![0, 1],             // carry creates a new digit
        vec![0, 0, 0, 1],       // carry ripples past the shorter list
        vec![0],
        vec![],
        vec![3, 4],             // one empty list acts as 0
    ];

    let mut number: u32 = 0;
    for i in 0..list_as.len() {
        number += 1;
        let result = to_list(&add_two_numbers(&from_list(&list_as[i]), &from_list(&list_bs[i])));
        let expected = to_list(&from_list(&expecteds[i]));
        t.check(
            number,
            result == expected,
            &format!("{:?} + {:?} | Expected: {:?}, Got: {:?}", list_as[i], list_bs[i], expected, result),
        );
    }

    number += 1;
    let a = from_list(&[9, 9]);
    let b = from_list(&[5, 2]);
    add_two_numbers(&a, &b);
    let ok = to_list(&a) == vec![9, 9] && to_list(&b) == vec![5, 2];
    t.check(number, ok, "input lists are not modified");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
