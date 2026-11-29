// This problem was asked by Google.
//
// Given a singly linked list and an integer k, remove the kth last element
// from the list. k is guaranteed to be smaller than the length of the list.
//
// The list is very long, so making more than one pass is prohibitively
// expensive.
//
// Do this in constant space and in one pass.
//
// This problem was asked by Amazon.
//
// Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
//
// k is guaranteed to be smaller than the length of the list.
//
// Do this in one pass.
//
// (The second prompt guarantees k is smaller than the length, so the head is never removed there, but remove_kth_from_end also handles k equal to the length.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Singly linked node living in an arena (`List::nodes`); `next` is an index into the arena. An arena is used
/// so that the two pointers (`fast` and `slow`) can walk the same list at once, exactly like the Java version.
pub struct Node {
    pub val: i32,
    pub next: Option<usize>,
}

pub struct List {
    pub nodes: Vec<Node>,
    pub head: Option<usize>,
}

/// Two pointers separated by a k-node gap: advance `fast` k steps ahead first, then move `fast` and `slow`
/// together until `fast` falls off the end. `slow` then sits just before the node to remove. A dummy node in
/// front of `head` lets this handle removing the head itself (k equal to the list length) without a special
/// case. Precondition (as in the prompts): 1 <= k <= length; otherwise an `Err` is returned (the Java version
/// threw a NullPointerException, like the AttributeError in the Python version). Returns the new head index
/// (also stored in `list.head`).
///
/// Time Complexity: O(n), single pass
/// Space Complexity: O(1)
pub fn remove_kth_from_end(list: &mut List, k: usize) -> Result<Option<usize>, String> {
    let dummy: usize = list.nodes.len();
    list.nodes.push(Node { val: 0, next: list.head });

    let mut fast: usize = dummy;
    for _ in 0..k {
        match list.nodes[fast].next {
            Some(nx) => {
                fast = nx;
            }
            None => {
                list.nodes.pop();
                return Err(format!("k={} is larger than the list length", k));
            }
        }
    }

    let mut slow: usize = dummy;
    while let Some(nx) = list.nodes[fast].next {
        fast = nx;
        slow = list.nodes[slow].next.unwrap();
    }

    let target: usize = match list.nodes[slow].next {
        Some(x) => x,
        None => {
            list.nodes.pop();
            return Err("k must be at least 1".to_string());
        }
    };
    let after: Option<usize> = list.nodes[target].next;
    list.nodes[slow].next = after;

    let new_head: Option<usize> = list.nodes[dummy].next;
    list.nodes.pop(); // discard the dummy (it is the last node of the arena)
    list.head = new_head;
    Ok(new_head)
}

pub fn to_list(list: &List) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut cur: Option<usize> = list.head;
    while let Some(idx) = cur {
        values.push(list.nodes[idx].val);
        cur = list.nodes[idx].next;
    }
    values
}

pub fn from_list(values: &[i32]) -> List {
    let mut nodes: Vec<Node> = Vec::new();
    for i in 0..values.len() {
        let next: Option<usize> = if i + 1 < values.len() { Some(i + 1) } else { None };
        nodes.push(Node { val: values[i], next: next });
    }
    let head: Option<usize> = if values.is_empty() { None } else { Some(0) };
    List { nodes: nodes, head: head }
}

/// Independent oracle: copy the values to a list, delete the element k from the end, and rebuild.
pub fn remove_kth_from_end_by_listing(list: &List, k: usize) -> List {
    let mut values: Vec<i32> = to_list(list);
    let pos: usize = values.len() - k;
    values.remove(pos);
    from_list(&values)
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
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5],
        vec![1],
        vec![1, 2],
    ];
    let ks: Vec<usize> = vec![2, 1, 5, 1, 2];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 5], // remove 4 (2nd from end)
        vec![1, 2, 3, 4], // remove tail
        vec![2, 3, 4, 5], // remove head
        vec![],           // remove the only node
        vec![2],          // remove head of a 2-node list
    ];

    for i in 0..inputs.len() {
        let mut list: List = from_list(&inputs[i]);
        let result_head: Result<Option<usize>, String> = remove_kth_from_end(&mut list, ks[i]);
        let result: Vec<i32> = to_list(&list);
        let expected: Vec<i32> = expecteds[i].clone();
        t.check(
            (i + 1) as u32,
            result_head.is_ok() && result == expected,
            &format!("Input: {:?}, k={} | Expected: {:?}, Got: {:?}", inputs[i], ks[i], expected, result),
        );
    }

    // --- second prompt: return the head after removing the k-th node from the end ---
    let mut list: List = from_list(&[1, 2, 3, 4, 5]);
    let old_head: Option<usize> = list.head;
    let new_head: Option<usize> = remove_kth_from_end(&mut list, 3).unwrap();
    t.check(
        6,
        to_list(&list) == vec![1, 2, 4, 5] && new_head == old_head,
        &format!(
            "second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: {:?}",
            to_list(&list)
        ),
    );

    let mut rng = Rng::new(398);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1000 {
        let len: usize = 2 + rng.next_int(11) as usize;
        let mut values: Vec<i32> = Vec::new();
        for _i in 0..len {
            values.push(rng.next_int(10) as i32);
        }
        let k: usize = 1 + rng.next_int((len - 1) as u64) as usize; // smaller than the length, as the second prompt guarantees
        let mut list: List = from_list(&values);
        let removed: Result<Option<usize>, String> = remove_kth_from_end(&mut list, k);
        let got: Vec<i32> = to_list(&list);
        let want: Vec<i32> = to_list(&remove_kth_from_end_by_listing(&from_list(&values), k));
        if removed.is_err() || got != want {
            bad.push(format!("{:?}, k={}", values, k));
        }
    }
    let shown: usize = if bad.len() < 1 { bad.len() } else { 1 };
    t.check(
        7,
        bad.is_empty(),
        &format!("1000 seeded random lists and k values match deleting from a list | Bad: {:?}", &bad[..shown]),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
