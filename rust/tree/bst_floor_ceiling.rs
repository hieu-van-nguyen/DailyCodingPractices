// This problem was asked by Oracle.
//
// Given a binary search tree, find the floor and ceiling of a given integer.
// The floor is the highest element in the tree less than or equal to an
// integer, while the ceiling is the lowest element in the tree greater than
// or equal to an integer.
//
// If either value does not exist, return None.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct TreeNode {
    pub val: i32,
    pub left: Option<Box<TreeNode>>,
    pub right: Option<Box<TreeNode>>,
}

impl TreeNode {
    pub fn new(val: i32) -> TreeNode {
        TreeNode { val, left: None, right: None }
    }
}

/// The (floor, ceiling) pair; either component is None if no such element exists.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FloorCeiling {
    pub floor: Option<i32>,
    pub ceiling: Option<i32>,
}

/// Walk down from the root once, remembering the best candidate seen. For the floor (the largest value
/// <= x): at a node with val <= x, the node is a candidate, and anything better must be larger, so go
/// right; at a node with val > x, the node is too big, so go left. The ceiling is the mirror image. Both
/// searches share the same descent, so one pass finds both, and an exact match ends it early
/// (floor = ceiling = x).
///
/// Returns (floor, ceiling); either is None if no such element exists. The query may be any f64 (the
/// tree holds ints, so a non-integral x simply has no exact match).
///
/// Time Complexity: O(h), h = height of the tree
/// Space Complexity: O(1)
pub fn floor_and_ceiling(root: &Option<Box<TreeNode>>, x: f64) -> FloorCeiling {
    let mut floor: Option<i32> = None;
    let mut ceiling: Option<i32> = None;
    let mut node: Option<&TreeNode> = root.as_deref();
    while let Some(n) = node {
        let v = n.val as f64;
        if v == x {
            return FloorCeiling { floor: Some(n.val), ceiling: Some(n.val) };
        }
        if v < x {
            floor = Some(n.val);
            node = n.right.as_deref();
        } else {
            ceiling = Some(n.val);
            node = n.left.as_deref();
        }
    }
    FloorCeiling { floor, ceiling }
}

/// Plain BST insertion (used to build test trees); duplicates are ignored. Takes and returns the root by
/// value (the test trees are small, so the recursion is shallow).
pub fn insert(root: Option<Box<TreeNode>>, value: i32) -> Option<Box<TreeNode>> {
    match root {
        None => Some(Box::new(TreeNode::new(value))),
        Some(mut n) => {
            if value == n.val {
                Some(n)
            } else if value < n.val {
                let l = n.left.take();
                n.left = insert(l, value);
                Some(n)
            } else {
                let r = n.right.take();
                n.right = insert(r, value);
                Some(n)
            }
        }
    }
}

/// Independent oracle: flatten the tree in order and scan the sorted values.
pub fn floor_and_ceiling_by_sorting(root: &Option<Box<TreeNode>>, x: f64) -> FloorCeiling {
    let mut values: Vec<i32> = Vec::new();
    let mut stack: Vec<&TreeNode> = Vec::new();
    let mut node: Option<&TreeNode> = root.as_deref();
    while !stack.is_empty() || node.is_some() {
        while let Some(n) = node {
            stack.push(n);
            node = n.left.as_deref();
        }
        let top = stack.pop().unwrap();
        values.push(top.val);
        node = top.right.as_deref();
    }
    let mut below: Option<i32> = None;
    let mut above: Option<i32> = None;
    for v in values.iter() {
        let v = *v;
        let vf = v as f64;
        if vf <= x {
            let better = match below {
                None => true,
                Some(b) => v > b,
            };
            if better {
                below = Some(v);
            }
        }
        if vf >= x {
            let better = match above {
                None => true,
                Some(a) => v < a,
            };
            if better {
                above = Some(v);
            }
        }
    }
    FloorCeiling { floor: below, ceiling: above }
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

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn shuffle(items: &mut Vec<i32>, rng: &mut Rng) {
    let mut i: usize = items.len();
    while i > 1 {
        let j = rng.next_int(i);
        items.swap(i - 1, j);
        i -= 1;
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

fn fc(floor: Option<i32>, ceiling: Option<i32>) -> FloorCeiling {
    FloorCeiling { floor, ceiling }
}

fn run_tests() -> u32 {
    let mut t = Tester { failures: 0 };

    let mut root: Option<Box<TreeNode>> = None;
    for value in [8, 3, 10, 1, 6, 14, 4, 7, 13].iter() {
        root = insert(root, *value);
    }

    let xs: Vec<i32> = vec![8, 5, 2, 0, 15, 11, 14, 1, -100, 9];
    let expecteds: Vec<FloorCeiling> = vec![
        fc(Some(8), Some(8)),   // exact match
        fc(Some(4), Some(6)),
        fc(Some(1), Some(3)),
        fc(None, Some(1)),      // below everything: no floor
        fc(Some(14), None),     // above everything: no ceiling
        fc(Some(10), Some(13)),
        fc(Some(14), Some(14)),
        fc(Some(1), Some(1)),
        fc(None, Some(1)),
        fc(Some(8), Some(10)),
    ];
    let mut test_number: u32 = 0;
    for i in 0..xs.len() {
        test_number += 1;
        let result = floor_and_ceiling(&root, xs[i] as f64);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("x={} | Expected: {:?}, Got: {:?}", xs[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let empty: Option<Box<TreeNode>> = None;
    t.check(test_number, floor_and_ceiling(&empty, 5.0) == fc(None, None), "empty tree");
    test_number += 1;
    let single: Option<Box<TreeNode>> = Some(Box::new(TreeNode::new(5)));
    let ok = floor_and_ceiling(&single, 5.0) == fc(Some(5), Some(5))
        && floor_and_ceiling(&single, 4.0) == fc(None, Some(5))
        && floor_and_ceiling(&single, 6.0) == fc(Some(5), None);
    t.check(test_number, ok, "single-node tree");

    test_number += 1;
    let mut rng = Rng::new(122);
    let mut bad: Vec<i32> = Vec::new();
    for _round in 0..300 {
        let mut tree: Option<Box<TreeNode>> = None;
        let mut pool: Vec<i32> = Vec::new();
        for v in -20..40 {
            pool.push(v);
        }
        shuffle(&mut pool, &mut rng);
        let count = rng.next_int(16);
        for i in 0..count {
            tree = insert(tree, pool[i]);
        }
        for x in -23..43 {
            if floor_and_ceiling(&tree, x as f64) != floor_and_ceiling_by_sorting(&tree, x as f64) {
                bad.push(x);
            }
        }
    }
    let shown: Vec<i32> = bad.iter().take(3).cloned().collect();
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: {:?}",
            shown
        ),
    );

    test_number += 1;
    let mut deep: Option<Box<TreeNode>> = None;
    let mut value: i32 = 99_999;
    while value >= 0 {
        deep = Some(Box::new(TreeNode { val: value, left: None, right: deep }));
        value -= 1;
    }
    t.check(
        test_number,
        floor_and_ceiling(&deep, 77_777.5) == fc(Some(77_777), Some(77_778)),
        "a 100000-node degenerate (linked-list shaped) tree is searched without recursion",
    );

    t.failures
}

fn main() {
    // Dropping the 100000-deep chain recurses, so run on a thread with a big stack.
    let handle = std::thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(move || run_tests())
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
