// This problem was asked by Google.
//
// Given the root to a binary tree, implement serialize(root), which
// serializes the tree into a string, and deserialize(s), which deserializes
// the string back into the tree.
//
// For example, given the following Node struct (Rust version)
//
// pub struct Node {
//     pub val: String,
//     pub left: Option<Box<Node>>,
//     pub right: Option<Box<Node>>,
// }
//
// (Node::new(val, left, right) stores the string form of any ToString value)
//
// The following test should pass:
//
// let node = Node::new("root", Node::new("left", Node::new("left.left"), None), Node::new("right"));
// assert deserialize(serialize(node)).left.left.val == "left.left";

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;
use std::thread;

pub struct Node {
    /// Always the string form of the value passed in (like the Python Node, which stores str(val)).
    pub val: String,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn new<V: ToString>(val: V) -> Node {
        Node { val: val.to_string(), left: None, right: None }
    }

    pub fn with_children<V: ToString>(val: V, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Node {
        Node { val: val.to_string(), left, right }
    }
}

fn leaf<V: ToString>(val: V) -> Option<Box<Node>> {
    Some(Box::new(Node::new(val)))
}

fn mk<V: ToString>(val: V, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node::with_children(val, left, right)))
}

/// Encodes a tree to a single comma-separated string using a level-order (BFS) traversal, writing the literal
/// "None" for every missing child. The empty tree is "None". Values must not contain commas and must not be
/// the literal "None" (below the root), or they would be indistinguishable from the delimiter / the marker.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn serialize(root: &Option<Box<Node>>) -> String {
    let root_node: &Node = match root.as_deref() {
        None => return "None".to_string(),
        Some(n) => n,
    };

    let mut nodes: Vec<String> = Vec::new();
    let mut pending: Vec<Option<&Node>> = Vec::new(); // an indexed list is the queue (it holds the missing children)
    pending.push(Some(root_node));
    let mut head: usize = 0;
    while head < pending.len() {
        let item: Option<&Node> = pending[head];
        head += 1;
        match item {
            None => {
                nodes.push("None".to_string());
            }
            Some(node) => {
                nodes.push(node.val.clone());
                pending.push(node.left.as_deref());
                pending.push(node.right.as_deref());
            }
        }
    }
    nodes.join(",")
}

/// Decodes a string produced by `serialize` back into a binary tree. The first value is the root; then
/// nodes are processed in the same level-order, each consuming the next two values as its left and right child
/// ("None" meaning no child; running out of values also means no child). "None" and the empty string give an
/// empty tree (None). Empty fields between commas are ignored.
///
/// The nodes are first created in an index arena (children always get larger indices than their parent) and then
/// assembled into boxed nodes from the last index down to the root.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn deserialize(s: &str) -> Option<Box<Node>> {
    if s == "None" {
        return None;
    }

    let mut values: Vec<String> = Vec::new();
    for v in s.split(',') {
        if !v.is_empty() {
            values.push(v.to_string());
        }
    }
    if values.is_empty() {
        return None;
    }

    let mut next: usize = 0;
    let mut vals: Vec<String> = Vec::new();
    let mut lefts: Vec<Option<usize>> = Vec::new();
    let mut rights: Vec<Option<usize>> = Vec::new();

    vals.push(values[next].clone());
    next += 1;
    lefts.push(None);
    rights.push(None);
    let mut q: VecDeque<usize> = VecDeque::new();
    q.push_back(0);

    while let Some(idx) = q.pop_front() {
        let left_val: String = if next < values.len() {
            let v = values[next].clone();
            next += 1;
            v
        } else {
            "None".to_string()
        };
        if left_val != "None" {
            let id = vals.len();
            vals.push(left_val);
            lefts.push(None);
            rights.push(None);
            lefts[idx] = Some(id);
            q.push_back(id);
        }

        let right_val: String = if next < values.len() {
            let v = values[next].clone();
            next += 1;
            v
        } else {
            "None".to_string()
        };
        if right_val != "None" {
            let id = vals.len();
            vals.push(right_val);
            lefts.push(None);
            rights.push(None);
            rights[idx] = Some(id);
            q.push_back(id);
        }
    }

    // Assemble bottom-up: every child has a larger index than its parent.
    let count = vals.len();
    let mut slots: Vec<Option<Box<Node>>> = Vec::new();
    for _ in 0..count {
        slots.push(None);
    }
    let mut i = count;
    while i > 0 {
        i -= 1;
        let left: Option<Box<Node>> = match lefts[i] {
            Some(j) => slots[j].take(),
            None => None,
        };
        let right: Option<Box<Node>> = match rights[i] {
            Some(j) => slots[j].take(),
            None => None,
        };
        slots[i] = Some(Box::new(Node { val: vals[i].clone(), left, right }));
    }
    slots[0].take()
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

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

/// Iterative structural equality (values and shape).
fn same_tree(a: &Option<Box<Node>>, b: &Option<Box<Node>>) -> bool {
    let mut stack: Vec<(Option<&Node>, Option<&Node>)> = Vec::new();
    stack.push((a.as_deref(), b.as_deref()));
    while let Some((x, y)) = stack.pop() {
        match (x, y) {
            (None, None) => {
                continue;
            }
            (Some(p), Some(q)) => {
                if p.val != q.val {
                    return false;
                }
                stack.push((p.left.as_deref(), q.left.as_deref()));
                stack.push((p.right.as_deref(), q.right.as_deref()));
            }
            _ => {
                return false;
            }
        }
    }
    true
}

fn random_tree(rng: &mut Rng, depth: i32) -> Option<Box<Node>> {
    if depth == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    let val: i32 = rng.next_int(100) - 50;
    let left = random_tree(rng, depth - 1);
    let right = random_tree(rng, depth - 1);
    mk(val, left, right)
}

/// Follows a path of 'L' / 'R' steps from the root and returns the value there (None if the path leaves the tree).
fn val_at(root: &Option<Box<Node>>, path: &str) -> Option<String> {
    let mut cur: &Option<Box<Node>> = root;
    for c in path.chars() {
        match cur {
            None => return None,
            Some(n) => {
                cur = if c == 'L' { &n.left } else { &n.right };
            }
        }
    }
    match cur {
        None => None,
        Some(n) => Some(n.val.clone()),
    }
}

fn run() -> u32 {
    let mut t = Tester { failures: 0 };

    // Test case 1: the prompt example.
    let node1 = mk("root", mk("left", leaf("left.left"), None), leaf("right"));
    let s1 = serialize(&node1);
    let rebuilt1 = deserialize(&s1);
    t.check(
        1,
        s1 == "root,left,right,left.left,None,None,None,None,None",
        &format!(
            "Serialized string (BFS order: root, left, right, left.left, then None placeholders): {}",
            s1
        ),
    );
    let ok2 = val_at(&rebuilt1, "") == Some("root".to_string())
        && val_at(&rebuilt1, "L") == Some("left".to_string())
        && val_at(&rebuilt1, "R") == Some("right".to_string())
        && val_at(&rebuilt1, "LL") == Some("left.left".to_string());
    t.check(
        2,
        ok2,
        "Reconstructed tree matches expected structure (deserialize(serialize(node)).left.left.val is left.left)",
    );

    // Test case 2: simple single node (a non-string value is stored as its string form).
    let rebuilt2 = deserialize(&serialize(&leaf(1)));
    t.check(
        3,
        val_at(&rebuilt2, "") == Some("1".to_string())
            && val_at(&rebuilt2, "L").is_none()
            && val_at(&rebuilt2, "R").is_none(),
        "Single node serialization/deserialization works",
    );

    // Test case 3: empty tree.
    let s3 = serialize(&None);
    t.check(4, deserialize(&s3).is_none() && s3 == "None", "Empty tree handled correctly");

    // Extras.
    t.check(
        5,
        deserialize("").is_none() && deserialize(",,").is_none(),
        "empty / delimiter-only strings give an empty tree",
    );

    let mut rng = Rng::new(21);
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let tree = random_tree(&mut rng, 6);
        if !same_tree(&tree, &deserialize(&serialize(&tree))) {
            bad += 1;
        }
    }
    t.check(
        6,
        bad == 0,
        &format!("500 seeded random trees survive a serialize/deserialize round trip | Bad: {}", bad),
    );

    let mut chain: Option<Box<Node>> = None;
    for i in 0..100_000 {
        chain = mk(i, chain, None);
    }
    t.check(
        7,
        same_tree(&chain, &deserialize(&serialize(&chain))),
        "100000-deep chain round trips (iterative)",
    );

    t.failures
}

fn main() {
    // Dropping the 100000-deep chain is recursive, so run everything on a big-stack thread.
    let handle = thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(run)
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
