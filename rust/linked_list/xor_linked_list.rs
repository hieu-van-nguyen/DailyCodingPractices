// This problem was asked by Google.
//
// An XOR linked list is a more memory efficient doubly linked list. Instead
// of each node holding next and prev fields, it holds a field named both,
// which is an XOR of the next node and the previous node. Implement an XOR
// linked list; it has an add(element) which adds the element to the end, and
// a get(index) which returns the node at index.
//
// If using a language that has no pointers (such as Rust), you can assume
// you have access to get_pointer and dereference_pointer functions that
// convert between nodes and memory addresses.
//
// Safe Rust has no real pointers/addresses to XOR, so get_pointer/dereference_pointer
// are simulated here with an integer "address" table that holds a strong
// reference (Rc) to each node. Node identity is the Rc allocation, so a node
// keeps one stable address for as long as it lives in the table.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;

/// A list node: the value plus the XOR of the previous and next node addresses.
pub struct Node<T> {
    pub val: T,
    pub both: usize, // XOR of prev address and next address
}

impl<T> Node<T> {
    pub fn new(val: T) -> Node<T> {
        Node { val: val, both: 0 }
    }
}

pub type NodeRef<T> = Rc<RefCell<Node<T>>>;

pub struct XorLinkedList<T> {
    table: Vec<Option<NodeRef<T>>>,            // simulated memory: address -> Node (slot 0 is null)
    reverse: HashMap<*const RefCell<Node<T>>, usize>, // node identity -> address, keeps get_pointer a bijection
    next_addr: usize,                          // address 0 is reserved for "null"
    head_addr: usize,
    tail_addr: usize,
}

impl<T: Clone> XorLinkedList<T> {
    pub fn new() -> XorLinkedList<T> {
        let mut table: Vec<Option<NodeRef<T>>> = Vec::new();
        table.push(None); // slot 0 is the null address
        XorLinkedList {
            table: table,
            reverse: HashMap::new(),
            next_addr: 1,
            head_addr: 0,
            tail_addr: 0,
        }
    }

    pub fn head_addr(&self) -> usize {
        self.head_addr
    }

    pub fn tail_addr(&self) -> usize {
        self.tail_addr
    }

    /// Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
    /// object returns the same address, matching the real pointer semantics the prompt implies.
    pub fn get_pointer(&mut self, node: Option<&NodeRef<T>>) -> usize {
        let node_ref = match node {
            None => return 0,
            Some(n) => n,
        };
        let key: *const RefCell<Node<T>> = Rc::as_ptr(node_ref);
        if let Some(existing) = self.reverse.get(&key) {
            return *existing;
        }
        let addr = self.next_addr;
        self.next_addr += 1;
        self.table.push(Some(Rc::clone(node_ref))); // index == addr
        self.reverse.insert(key, addr);
        addr
    }

    /// Returns the node stored at a simulated address (None if 0 or unknown).
    pub fn dereference_pointer(&self, addr: usize) -> Option<NodeRef<T>> {
        if addr == 0 || addr >= self.table.len() {
            return None;
        }
        match &self.table[addr] {
            Some(n) => Some(Rc::clone(n)),
            None => None,
        }
    }

    /// Appends element to the end of the list.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1) per call (amortized over the list, O(n) total)
    pub fn add(&mut self, element: T) {
        let new_node: NodeRef<T> = Rc::new(RefCell::new(Node::new(element)));
        let new_addr = self.get_pointer(Some(&new_node));

        if self.head_addr == 0 {
            self.head_addr = new_addr;
            self.tail_addr = new_addr;
            new_node.borrow_mut().both = 0;
            return;
        }

        let tail_node = self.dereference_pointer(self.tail_addr).unwrap();
        // tail_node currently has next = 0, so XOR-ing in new_addr flips its next from 0 -> new_addr while
        // leaving its prev untouched.
        tail_node.borrow_mut().both ^= new_addr;
        // new_node's prev is the old tail, its next is 0 (it's now last).
        new_node.borrow_mut().both = self.tail_addr;
        self.tail_addr = new_addr;
    }

    /// Returns the value at index by walking from head, recovering each "next" address as both XOR prev.
    /// Returns Err for a negative or too-large index.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    pub fn get(&self, index: i64) -> Result<T, String> {
        if index < 0 {
            return Err("index out of range".to_string());
        }

        let mut prev: usize = 0;
        let mut cur: usize = self.head_addr;
        for _ in 0..index {
            if cur == 0 {
                return Err("index out of range".to_string());
            }
            let node = match self.dereference_pointer(cur) {
                Some(n) => n,
                None => return Err("index out of range".to_string()),
            };
            let nxt = node.borrow().both ^ prev;
            prev = cur;
            cur = nxt;
        }

        if cur == 0 {
            return Err("index out of range".to_string());
        }

        let node = match self.dereference_pointer(cur) {
            Some(n) => n,
            None => return Err("index out of range".to_string()),
        };
        let value: T = node.borrow().val.clone();
        Ok(value)
    }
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

    // Test 1: basic add + get in order
    let mut lst: XorLinkedList<String> = XorLinkedList::new();
    for element in ["a", "b", "c", "d"].iter() {
        lst.add(element.to_string());
    }
    let mut result: Vec<String> = Vec::new();
    for i in 0..4 {
        result.push(lst.get(i).unwrap());
    }
    let expected1: Vec<String> = vec!["a".to_string(), "b".to_string(), "c".to_string(), "d".to_string()];
    t.check(1, result == expected1, &format!("basic add + get in order | Got: {:?}", result));

    // Test 2: single element
    let mut single: XorLinkedList<i32> = XorLinkedList::new();
    single.add(42);
    t.check(2, single.get(0) == Ok(42), "single element");

    // Test 3: out-of-range index raises
    let raised = single.get(5).is_err();
    t.check(3, raised, "out-of-range index raises (Err: index out of range)");

    // Test 4: larger list, spot-check a few indices
    let mut big: XorLinkedList<i32> = XorLinkedList::new();
    for n in 0..20 {
        big.add(n);
    }
    t.check(
        4,
        big.get(0) == Ok(0) && big.get(10) == Ok(10) && big.get(19) == Ok(19),
        "larger list, spot-check indices 0, 10, 19",
    );

    // Extra Java-side checks (the Python suite has only the four above).
    let negative_raises = big.get(-1).is_err();
    let empty: XorLinkedList<i32> = XorLinkedList::new();
    let empty_raises = empty.get(0).is_err();
    t.check(
        5,
        negative_raises && empty_raises && big.get(19) == Ok(19),
        "negative index and any index on an empty list raise",
    );

    let mut pointers: XorLinkedList<String> = XorLinkedList::new();
    let loose: NodeRef<String> = Rc::new(RefCell::new(Node::new("x".to_string())));
    let first = pointers.get_pointer(Some(&loose));
    let again = pointers.get_pointer(Some(&loose));
    let round_trip = match pointers.dereference_pointer(first) {
        Some(n) => Rc::ptr_eq(&n, &loose),
        None => false,
    };
    let null_ptr = pointers.get_pointer(None);
    let stable = first != 0
        && again == first
        && round_trip
        && null_ptr == 0
        && pointers.dereference_pointer(0).is_none()
        && pointers.dereference_pointer(99).is_none();
    t.check(6, stable, "get_pointer is stable per node, 0 means null, and dereference_pointer round-trips");

    let mut thousand: XorLinkedList<i32> = XorLinkedList::new();
    for n in 0..1000 {
        thousand.add(n * 3);
    }
    let mut all = true;
    for n in 0..1000 {
        all = all && thousand.get(n as i64) == Ok(n * 3);
    }
    // Java null elements map to None in an Option payload.
    let mut with_null: XorLinkedList<Option<String>> = XorLinkedList::new();
    with_null.add(None);
    with_null.add(Some("after".to_string()));
    t.check(
        7,
        all && with_null.get(0) == Ok(None) && with_null.get(1) == Ok(Some("after".to_string())),
        "1000 elements read back in order; null elements are allowed",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
