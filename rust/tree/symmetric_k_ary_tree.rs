// This problem was asked by Amazon.
//
// A tree is symmetric if its data and shape remain unchanged when it is
// reflected about the root node. The following tree is an example:
//
//         4
//       / | \
//     3   5   3
//   /           \
// 9              9
//
// Given a k-ary tree, determine whether it is symmetric

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// A k-ary tree node: a value and an ordered list of children.
#[derive(Debug, Clone, PartialEq)]
pub struct Node {
    pub val: i32,
    pub children: Vec<Node>,
}

/// Reflecting a tree reverses the order of every node's children, at every level. The tree is symmetric when
/// that reflection gives back an equal tree, which means: the first child's subtree mirrors the last child's,
/// the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk matching pairs of
/// nodes with a stack: a pair must have the same value and the same number of children, and then child i of one
/// pairs with child (m - 1 - i) of the other. The root is paired with itself.
///
/// A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
/// (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
/// (None) is symmetric.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) worst case for the stack
pub fn is_symmetric(root: Option<&Node>) -> bool {
    let root_node: &Node = match root {
        None => return true,
        Some(r) => r,
    };

    let mut stack: Vec<(&Node, &Node)> = Vec::new();
    stack.push((root_node, root_node));
    while let Some((a, b)) = stack.pop() {
        if a.val != b.val || a.children.len() != b.children.len() {
            return false;
        }
        let count = a.children.len();
        for i in 0..count {
            stack.push((&a.children[i], &b.children[count - 1 - i]));
        }
    }
    true
}

/// Independent oracle: the reflected tree as a string, value(children reflected in reverse order).
pub fn mirror_shape(node: Option<&Node>) -> String {
    match node {
        None => "None".to_string(),
        Some(nd) => {
            let mut sb = String::new();
            sb.push('(');
            sb.push_str(&nd.val.to_string());
            sb.push_str(", (");
            for child in nd.children.iter().rev() {
                sb.push_str(&mirror_shape(Some(child)));
                sb.push(',');
            }
            sb.push_str("))");
            sb
        }
    }
}

pub fn plain_shape(node: Option<&Node>) -> String {
    match node {
        None => "None".to_string(),
        Some(nd) => {
            let mut sb = String::new();
            sb.push('(');
            sb.push_str(&nd.val.to_string());
            sb.push_str(", (");
            for child in nd.children.iter() {
                sb.push_str(&plain_shape(Some(child)));
                sb.push(',');
            }
            sb.push_str("))");
            sb
        }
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

/// Small deterministic RNG (splitmix64).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
    }
}

fn n(val: i32, kids: Vec<Node>) -> Node {
    Node { val, children: kids }
}

fn reflect(node: &Node) -> Node {
    let mut kids: Vec<Node> = Vec::new();
    for child in node.children.iter().rev() {
        kids.push(reflect(child));
    }
    Node { val: node.val, children: kids }
}

fn random_tree(rng: &mut Rng, depth: i32, symmetric: bool) -> Node {
    let count: usize = if depth > 0 { rng.next_int(4) } else { 0 };
    let mut kids: Vec<Node> = Vec::new();
    for _ in 0..count {
        kids.push(random_tree(rng, depth - 1, false));
    }
    if symmetric && !kids.is_empty() {
        let half: Vec<Node> = kids[0..kids.len() / 2].to_vec();
        let mut combined: Vec<Node> = half.clone();
        if kids.len() % 2 == 1 {
            let mid_val = rng.next_int(3) as i32;
            combined.push(Node { val: mid_val, children: Vec::new() });
        }
        for i in (0..half.len()).rev() {
            combined.push(reflect(&half[i]));
        }
        kids = combined;
    }
    let val = rng.next_int(3) as i32;
    Node { val, children: kids }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_tree = n(
        4,
        vec![n(3, vec![n(9, vec![])]), n(5, vec![]), n(3, vec![n(9, vec![])])],
    );
    t.check(1, is_symmetric(Some(&prompt_tree)), "prompt example | Expected: true");

    t.check(
        2,
        is_symmetric(None) && is_symmetric(Some(&n(1, vec![]))),
        "empty tree and a single node",
    );

    let different_value = n(
        4,
        vec![n(3, vec![n(9, vec![])]), n(5, vec![]), n(3, vec![n(8, vec![])])],
    );
    t.check(
        3,
        !is_symmetric(Some(&different_value)),
        "mirrored positions hold different data | Expected: false",
    );

    let different_shape = n(4, vec![n(3, vec![n(9, vec![])]), n(5, vec![]), n(3, vec![])]);
    t.check(
        4,
        !is_symmetric(Some(&different_shape)),
        "mirrored nodes have different shapes | Expected: false",
    );

    let sym_mid = n(
        4,
        vec![n(3, vec![]), n(5, vec![n(1, vec![]), n(1, vec![])]), n(3, vec![])],
    );
    let asym_mid = n(
        4,
        vec![n(3, vec![]), n(5, vec![n(1, vec![]), n(2, vec![])]), n(3, vec![])],
    );
    let ok = is_symmetric(Some(&sym_mid)) && !is_symmetric(Some(&asym_mid));
    t.check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)");

    let t6 = n(1, vec![n(2, vec![]), n(3, vec![])]);
    t.check(
        6,
        !is_symmetric(Some(&t6)),
        "children 2 and 3 do not mirror each other | Expected: false",
    );
    let t7 = n(1, vec![n(2, vec![]), n(2, vec![]), n(2, vec![]), n(2, vec![])]);
    t.check(7, is_symmetric(Some(&t7)), "four equal children | Expected: true");

    let mut chain = n(4999, vec![]);
    for i in (0..4999).rev() {
        chain = n(i, vec![chain]);
    }
    t.check(8, is_symmetric(Some(&chain)), "a 5000-deep chain of single children needs no recursion");

    let mut rng = Rng(56);
    let mut bad: Vec<String> = Vec::new();
    let mut outcomes: HashSet<bool> = HashSet::new();
    for round in 0..400 {
        let want_symmetric = rng.next_f64() < 0.5;
        let tree = random_tree(&mut rng, 3, want_symmetric);
        let result = is_symmetric(Some(&tree));
        outcomes.insert(result);
        let oracle = mirror_shape(Some(&tree)) == plain_shape(Some(&tree));
        if result != oracle {
            bad.push(plain_shape(Some(&tree)));
        }
    }
    let ok = bad.is_empty() && outcomes.len() == 2;
    let shown: Vec<String> = bad.iter().take(1).cloned().collect();
    t.check(
        9,
        ok,
        &format!(
            "400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
