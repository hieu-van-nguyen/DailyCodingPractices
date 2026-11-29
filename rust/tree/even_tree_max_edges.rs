// This problem was asked by Adobe.
//
// You are given a tree with an even number of nodes. Consider each connection
// between a parent and child node to be an "edge". You would like to remove
// some of these edges, such that the disconnected subtrees that remain each
// have an even number of nodes.
//
// For example, suppose your input was the following tree:
//
//    1
//   / \
//  2   3
//     / \
//    4   5
//  / | \
// 6  7  8
//
// In this case, removing the edge (3, 4) satisfies our requirement.
//
// Write a function that returns the maximum number of edges you can remove
// while still satisfying this requirement.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Arena-backed tree whose nodes have any number of children (the prompt's node 4 has three). A node is an
/// index into the vectors, so node identity is index equality.
pub struct Tree {
    val: Vec<i32>,
    children: Vec<Vec<usize>>,
}

impl Tree {
    pub fn new() -> Tree {
        Tree { val: Vec::new(), children: Vec::new() }
    }

    /// Adds a node with the given children and returns its id.
    pub fn add(&mut self, val: i32, children: &[usize]) -> usize {
        self.val.push(val);
        self.children.push(children.to_vec());
        self.val.len() - 1
    }

    pub fn leaf(&mut self, val: i32) -> usize {
        self.add(val, &[])
    }
}

/// Removing the edge between a node and its parent cuts off that node's entire subtree, so the piece is even
/// exactly when the subtree size is even. The remaining part is then even too (the total is even), and the
/// argument repeats inside each piece. So an edge may be removed exactly when the subtree below it has an even
/// number of nodes, and ALL such edges can be removed together: every piece left is the subtree of an "even"
/// node minus the subtrees of the even nodes beneath it, which is even minus even. The answer is therefore the
/// number of non-root nodes with an even subtree size.
///
/// Subtree sizes come from one iterative post-order pass. Returns `Err` if the tree has an odd number of
/// nodes (no valid removal exists at all). An empty tree (`None`) has 0 removable edges.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn max_removable_edges(tree: &Tree, root: Option<usize>) -> Result<i32, String> {
    let root_id: usize = match root {
        Some(r) => r,
        None => return Ok(0),
    };
    let mut order: Vec<usize> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    stack.push(root_id);
    while let Some(node) = stack.pop() {
        order.push(node);
        for &child in tree.children[node].iter() {
            stack.push(child);
        }
    }
    let mut size: Vec<i32> = vec![0; tree.val.len()];
    for k in (0..order.len()).rev() {
        // children before parents
        let node = order[k];
        let mut total: i32 = 1;
        for &child in tree.children[node].iter() {
            total += size[child];
        }
        size[node] = total;
    }
    if size[root_id] % 2 != 0 {
        return Err("the tree must have an even number of nodes".to_string());
    }
    let mut count: i32 = 0;
    for &node in order.iter() {
        if node != root_id && size[node] % 2 == 0 {
            count += 1;
        }
    }
    Ok(count)
}

/// Independent oracle for small trees: try every subset of edges to remove and keep the biggest one for which
/// every remaining piece has an even number of nodes.
pub fn max_removable_edges_by_subsets(tree: &Tree, root: Option<usize>) -> Result<i32, String> {
    let mut nodes: Vec<usize> = Vec::new();
    let mut edges: Vec<(usize, usize)> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    if let Some(r) = root {
        stack.push(r);
    }
    while let Some(node) = stack.pop() {
        nodes.push(node);
        for &child in tree.children[node].iter() {
            edges.push((node, child));
            stack.push(child);
        }
    }
    if nodes.len() % 2 != 0 {
        return Err("odd".to_string());
    }
    let mut index: Vec<usize> = vec![0; tree.val.len()];
    for i in 0..nodes.len() {
        index[nodes[i]] = i;
    }
    let mut best: i32 = 0;
    let total_masks: u64 = 1u64 << (edges.len() as u32);
    let mut mask: u64 = 0;
    while mask < total_masks {
        let mut parent: Vec<usize> = Vec::new();
        for i in 0..nodes.len() {
            parent.push(i);
        }
        for i in 0..edges.len() {
            if ((mask >> (i as u32)) & 1) == 0 {
                // edge kept
                let ra = find(&mut parent, index[edges[i].0]);
                let rb = find(&mut parent, index[edges[i].1]);
                parent[ra] = rb;
            }
        }
        let mut pieces: Vec<i32> = vec![0; nodes.len()];
        for i in 0..nodes.len() {
            let r = find(&mut parent, i);
            pieces[r] += 1;
        }
        let mut all_even = true;
        for &count in pieces.iter() {
            if count % 2 != 0 {
                all_even = false;
                break;
            }
        }
        if all_even {
            let removed = mask.count_ones() as i32;
            if removed > best {
                best = removed;
            }
        }
        mask += 1;
    }
    Ok(best)
}

fn find(parent: &mut Vec<usize>, x: usize) -> usize {
    let mut current = x;
    while parent[current] != current {
        let grandparent = parent[parent[current]];
        parent[current] = grandparent;
        current = parent[current];
    }
    current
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

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Result as a plain number for comparisons: an `Err` becomes -1, which no test expects.
fn count_or_neg(result: Result<i32, String>) -> i32 {
    match result {
        Ok(c) => c,
        Err(_) => -1,
    }
}

/// Random tree of `size` nodes (node 0 is the root); returns the arena and the root.
fn random_tree(rng: &mut Rng, size: usize) -> (Tree, usize) {
    let mut tree = Tree::new();
    let mut nodes: Vec<usize> = Vec::new();
    let first = tree.leaf(0);
    nodes.push(first);
    for value in 1..size {
        let child = tree.leaf(value as i32);
        let parent = nodes[rng.next_int(nodes.len())];
        tree.children[parent].push(child);
        nodes.push(child);
    }
    (tree, nodes[0])
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut tree = Tree::new();
    let n6 = tree.leaf(6);
    let n7 = tree.leaf(7);
    let n8 = tree.leaf(8);
    let n4 = tree.add(4, &[n6, n7, n8]);
    let n5 = tree.leaf(5);
    let n2 = tree.leaf(2);
    let n3 = tree.add(3, &[n4, n5]);
    let root = tree.add(1, &[n2, n3]);
    let result = count_or_neg(max_removable_edges(&tree, Some(root)));
    t.check(
        1,
        result == 2 && count_or_neg(max_removable_edges_by_subsets(&tree, Some(root))) == 2,
        &format!(
            "prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first) | Expected: 2, Got: {}",
            result
        ),
    );

    let mut pair = Tree::new();
    let pair_child = pair.leaf(2);
    let pair_root = pair.add(1, &[pair_child]);
    t.check(
        2,
        count_or_neg(max_removable_edges(&pair, Some(pair_root))) == 0,
        "two nodes: the single edge would leave two odd pieces",
    );
    t.check(3, count_or_neg(max_removable_edges(&pair, None)) == 0, "empty tree");

    let mut path = Tree::new();
    let p4 = path.leaf(4);
    let p3 = path.add(3, &[p4]);
    let p2 = path.add(2, &[p3]);
    let p1 = path.add(1, &[p2]);
    t.check(
        4,
        count_or_neg(max_removable_edges(&path, Some(p1))) == 1
            && count_or_neg(max_removable_edges_by_subsets(&path, Some(p1))) == 1,
        "a path of four: cut it in the middle",
    );

    let mut star = Tree::new();
    let mut leaves: Vec<usize> = Vec::new();
    for i in 1..=5 {
        let leaf = star.leaf(i);
        leaves.push(leaf);
    }
    let star_root = star.add(0, &leaves);
    t.check(
        5,
        count_or_neg(max_removable_edges(&star, Some(star_root))) == 0,
        "a star with five leaves (6 nodes): no edge leaves two even pieces",
    );

    let mut odd = Tree::new();
    let odd_a = odd.leaf(2);
    let odd_b = odd.leaf(3);
    let odd_root = odd.add(1, &[odd_a, odd_b]);
    let rejected = max_removable_edges(&odd, Some(odd_root)).is_err();
    t.check(6, rejected, "an odd number of nodes throws IllegalArgumentException");

    let mut rng = Rng::new(151);
    let sizes: [usize; 5] = [2, 4, 6, 8, 10];
    let mut bad: Vec<i32> = Vec::new();
    let mut positive: u32 = 0;
    for round in 0..300 {
        let size = sizes[rng.next_int(sizes.len())];
        let (random, random_root) = random_tree(&mut rng, size);
        let got = count_or_neg(max_removable_edges(&random, Some(random_root)));
        if got > 0 {
            positive += 1;
        }
        if got != count_or_neg(max_removable_edges_by_subsets(&random, Some(random_root))) {
            bad.push(got);
        }
    }
    let bad_head = &bad[..bad.len().min(3)];
    t.check(
        7,
        bad.is_empty() && positive > 100,
        &format!(
            "300 seeded random trees of 2-10 nodes match trying every subset of edges ({} allow at least one removal) | Bad: {:?}",
            positive, bad_head
        ),
    );

    let mut deep = Tree::new();
    let deep_root = deep.leaf(0);
    let mut walker = deep_root;
    for value in 1..100_000 {
        let next = deep.leaf(value);
        deep.children[walker].push(next);
        walker = next;
    }
    let deep_result = count_or_neg(max_removable_edges(&deep, Some(deep_root)));
    t.check(
        8,
        deep_result == 49_999,
        &format!("a 100000-node chain (no recursion): every second edge, 49999 of them | Got: {}", deep_result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
