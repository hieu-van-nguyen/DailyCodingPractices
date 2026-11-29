// This problem was asked by Twitter.
//
// Given a binary tree, find the lowest common ancestor (LCA) of two given
// nodes in the tree. Assume that each node in the tree also has a pointer
// to its parent.
//
// According to the definition of LCA on Wikipedia: "The lowest common
// ancestor is defined between two nodes v and w as the lowest node in T
// that has both v and w as descendants (where we allow a node to be a
// descendant of itself)."
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary tree with parent pointers, stored in an arena (nodes are `usize` indices). `add` wires the
/// children's parent pointers, like the Java constructor did. Nodes that were never joined under a common
/// parent form separate trees inside the same arena.
pub struct Tree<T> {
    pub vals: Vec<T>,
    pub left: Vec<Option<usize>>,
    pub right: Vec<Option<usize>>,
    pub parent: Vec<Option<usize>>,
}

impl<T> Tree<T> {
    pub fn new() -> Tree<T> {
        Tree {
            vals: Vec::new(),
            left: Vec::new(),
            right: Vec::new(),
            parent: Vec::new(),
        }
    }

    pub fn add(&mut self, val: T, left: Option<usize>, right: Option<usize>) -> usize {
        let index: usize = self.vals.len();
        self.vals.push(val);
        self.left.push(left);
        self.right.push(right);
        self.parent.push(None);
        if let Some(l) = left {
            self.parent[l] = Some(index);
        }
        if let Some(r) = right {
            self.parent[r] = Some(index);
        }
        index
    }

    pub fn leaf(&mut self, val: T) -> usize {
        self.add(val, None, None)
    }

    fn depth(&self, node: usize) -> usize {
        let mut depth: usize = 0;
        let mut current: usize = node;
        while let Some(p) = self.parent[current] {
            current = p;
            depth += 1;
        }
        depth
    }
}

/// The parent pointers make a subtree search unnecessary. Measure each node's depth, lift the deeper node
/// until both are at the same depth, then climb both one step at a time until they meet. That meeting node is
/// the lowest node that is an ancestor of (or equal to) both. If the nodes belong to different trees the climbs
/// run off the top together and None is returned.
///
/// Time Complexity: O(h)
/// Space Complexity: O(1)
pub fn lowest_common_ancestor<T>(tree: &Tree<T>, a: usize, b: usize) -> Option<usize> {
    let mut a: usize = a;
    let mut b: usize = b;
    let mut depth_a: usize = tree.depth(a);
    let mut depth_b: usize = tree.depth(b);
    while depth_a > depth_b {
        match tree.parent[a] {
            Some(p) => a = p,
            None => return None,
        }
        depth_a -= 1;
    }
    while depth_b > depth_a {
        match tree.parent[b] {
            Some(p) => b = p,
            None => return None,
        }
        depth_b -= 1;
    }

    while a != b {
        let pa: Option<usize> = tree.parent[a];
        let pb: Option<usize> = tree.parent[b];
        match (pa, pb) {
            (Some(x), Some(y)) => {
                a = x;
                b = y;
            }
            _ => return None,
        }
    }
    Some(a)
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

fn check_lca(t: &mut Tester, number: u32, tree: &Tree<i32>, a: usize, b: usize, expected: usize) {
    let result: Option<usize> = lowest_common_ancestor(tree, a, b);
    let got: Option<i32> = match result {
        Some(r) => Some(tree.vals[r]),
        None => None,
    };
    t.check(
        number,
        result == Some(expected),
        &format!(
            "LCA({}, {}) | Expected: {}, Got: {:?}",
            tree.vals[a], tree.vals[b], tree.vals[expected], got
        ),
    );
}

fn main() {
    let mut t = Tester { failures: 0 };

    //         3
    //       /   \
    //      5     1
    //     / \   / \
    //    6   2 0   8
    //       / \
    //      7   4
    let mut tree: Tree<i32> = Tree::new();
    let n7 = tree.leaf(7);
    let n4 = tree.leaf(4);
    let n6 = tree.leaf(6);
    let n2 = tree.add(2, Some(n7), Some(n4));
    let n5 = tree.add(5, Some(n6), Some(n2));
    let n0 = tree.leaf(0);
    let n8 = tree.leaf(8);
    let n1 = tree.add(1, Some(n0), Some(n8));
    let n3 = tree.add(3, Some(n5), Some(n1));

    check_lca(&mut t, 1, &tree, n5, n1, n3); // different subtrees -> root
    check_lca(&mut t, 2, &tree, n5, n4, n5); // one node is the ancestor of the other
    check_lca(&mut t, 3, &tree, n6, n4, n5);
    check_lca(&mut t, 4, &tree, n7, n4, n2); // siblings -> their parent
    check_lca(&mut t, 5, &tree, n6, n6, n6); // a node is its own descendant
    check_lca(&mut t, 6, &tree, n0, n8, n1);
    check_lca(&mut t, 7, &tree, n7, n8, n3);

    let other_tree_node = tree.leaf(100);
    let result: Option<usize> = lowest_common_ancestor(&tree, n6, other_tree_node);
    let result_val: Option<i32> = match result {
        Some(r) => Some(tree.vals[r]),
        None => None,
    };
    t.check(
        8,
        result.is_none(),
        &format!("Nodes in different trees | Expected: None, Got: {:?}", result_val),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
