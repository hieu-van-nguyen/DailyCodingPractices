// This problem was asked by Google.
//
// Implement locking in a binary tree. A binary tree node can be locked or
// unlocked only if all of its descendants or ancestors are not locked.
//
// Design a binary tree node class with the following methods:
//
// is_locked, which returns whether the node is locked
// lock, which attempts to lock the node. If it cannot be locked, then it
//     should return false. Otherwise, it should lock it and return true.
// unlock, which unlocks the node. If it cannot be unlocked, then it should
//     return false. Otherwise, it should unlock it and return true.
//
// You may augment the node to add parent pointers or any other property you
// would like. You may assume the class is used in a single-threaded
// program, so there is no need for actual locks or mutexes. Each method
// should run in O(h), where h is the height of the tree.
//
// (Rust note: nodes live in an arena owned by `LockableTree`; a node is
// referred to by its `usize` id, which plays the role of the Java node
// reference, and parent pointers are ids.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A binary tree node that can be locked and unlocked under the ancestor/descendant rule.
struct LockableNode<T> {
    val: T,
    left: Option<usize>,
    right: Option<usize>,
    parent: Option<usize>,
    locked: bool,
    // Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
    // successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
    // scanning its whole subtree.
    locked_descendant_count: i32,
}

/// Arena that owns every node of a lockable binary tree.
struct LockableTree<T> {
    nodes: Vec<LockableNode<T>>,
}

impl<T> LockableTree<T> {
    fn new() -> Self {
        LockableTree { nodes: Vec::new() }
    }

    /// Adds a node with the given (already added) children and returns its id. Children get this
    /// node as their parent.
    fn add(&mut self, val: T, left: Option<usize>, right: Option<usize>) -> usize {
        let id = self.nodes.len();
        self.nodes.push(LockableNode {
            val: val,
            left: left,
            right: right,
            parent: None,
            locked: false,
            locked_descendant_count: 0,
        });
        if let Some(l) = left {
            self.nodes[l].parent = Some(id);
        }
        if let Some(r) = right {
            self.nodes[r].parent = Some(id);
        }
        id
    }

    fn val(&self, id: usize) -> &T {
        &self.nodes[id].val
    }

    fn left(&self, id: usize) -> Option<usize> {
        self.nodes[id].left
    }

    fn right(&self, id: usize) -> Option<usize> {
        self.nodes[id].right
    }

    fn parent(&self, id: usize) -> Option<usize> {
        self.nodes[id].parent
    }

    fn is_locked(&self, id: usize) -> bool {
        self.nodes[id].locked
    }

    /// Fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
    /// any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
    ///
    /// Time Complexity: O(h)
    /// Space Complexity: O(1)
    fn lock(&mut self, id: usize) -> bool {
        if self.nodes[id].locked || self.nodes[id].locked_descendant_count > 0 {
            return false;
        }

        let mut node: Option<usize> = self.nodes[id].parent;
        while let Some(p) = node {
            if self.nodes[p].locked {
                return false;
            }
            node = self.nodes[p].parent;
        }

        self.nodes[id].locked = true;
        let mut node: Option<usize> = self.nodes[id].parent;
        while let Some(p) = node {
            self.nodes[p].locked_descendant_count += 1;
            node = self.nodes[p].parent;
        }
        true
    }

    /// Fails if this node isn't locked. Otherwise clears the lock and decrements every ancestor's descendant
    /// count.
    ///
    /// Time Complexity: O(h)
    /// Space Complexity: O(1)
    fn unlock(&mut self, id: usize) -> bool {
        if !self.nodes[id].locked {
            return false;
        }

        self.nodes[id].locked = false;
        let mut node: Option<usize> = self.nodes[id].parent;
        while let Some(p) = node {
            self.nodes[p].locked_descendant_count -= 1;
            node = self.nodes[p].parent;
        }
        true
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

fn expect_desc(result: bool, expected: bool) -> String {
    format!("Expected: {}, Got: {}", expected, result)
}

fn main() {
    let mut t = Tester { failures: 0 };

    //       a
    //      / \
    //     b   c
    //    /
    //   d
    let mut tree: LockableTree<String> = LockableTree::new();
    let d = tree.add("d".to_string(), None, None);
    let b = tree.add("b".to_string(), Some(d), None);
    let c = tree.add("c".to_string(), None, None);
    let a = tree.add("a".to_string(), Some(b), Some(c));

    let r = tree.lock(d); // lock a leaf
    t.check(1, r == true, &expect_desc(r, true));
    let r = tree.lock(a); // ancestor of locked d, must fail
    t.check(2, r == false, &expect_desc(r, false));
    let r = tree.lock(b); // descendant (d) is locked, must fail
    t.check(3, r == false, &expect_desc(r, false));
    let r = tree.lock(c); // unrelated branch, unaffected
    t.check(4, r == true, &expect_desc(r, true));
    let r = tree.unlock(d); // unlock d
    t.check(5, r == true, &expect_desc(r, true));
    let r = tree.lock(b); // now b is free to lock
    t.check(6, r == true, &expect_desc(r, true));
    let r = tree.lock(d); // ancestor b is locked, must fail
    t.check(7, r == false, &expect_desc(r, false));
    let r = tree.unlock(c); // unlock unrelated c
    t.check(8, r == true, &expect_desc(r, true));
    let r = tree.lock(a); // descendant b still locked
    t.check(9, r == false, &expect_desc(r, false));
    let r = tree.unlock(b); // free everything up
    t.check(10, r == true, &expect_desc(r, true));
    let r = tree.lock(a); // now a can lock
    t.check(11, r == true, &expect_desc(r, true));
    let r = tree.is_locked(d);
    t.check(12, r == false, &expect_desc(r, false));
    let r = tree.is_locked(a);
    t.check(13, r == true, &expect_desc(r, true));
    let r = tree.unlock(a);
    t.check(14, r == true, &expect_desc(r, true));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
