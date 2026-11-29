// This problem was asked by Twitter.
//
// A classroom consists of N students, whose friendships can be represented in
// an adjacency list. For example, the following descibes a situation where 0
// is friends with 1 and 2, 3 is friends with 6, and so on.
//
// {0: [1, 2],
//  1: [0, 5],
//  2: [0],
//  3: [6],
//  4: [],
//  5: [1],
//  6: [3]}
//
// Each student can be placed in a friend group, which can be defined as the
// transitive closure of that student's friendship relations. In other words,
// this is the smallest set such that no student in the group has any friends
// outside this group. For the example above, the friend groups would be {0,
// 1, 2, 5}, {3, 6}, {4}.
//
// Given a friendship list such as the one above, determine the number of
// friend groups in the class.
//
// (In Rust the adjacency list is a slice of (student, Vec of friends) pairs.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

/// The groups are the connected components of the friendship graph, found with an iterative depth-first search
/// from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
/// appears only inside someone else's list is still a student and is included).
///
/// Returns a list of sets, ordered by their smallest member.
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn friend_groups<T: Ord + Clone>(friendships: &[(T, Vec<T>)]) -> Vec<BTreeSet<T>> {
    let mut neighbours: BTreeMap<T, BTreeSet<T>> = BTreeMap::new();
    for (student, friends) in friendships.iter() {
        neighbours.entry(student.clone()).or_insert_with(BTreeSet::new);
        for friend in friends.iter() {
            neighbours.entry(friend.clone()).or_insert_with(BTreeSet::new);
            neighbours.get_mut(student).unwrap().insert(friend.clone());
            neighbours.get_mut(friend).unwrap().insert(student.clone());
        }
    }

    let mut groups: Vec<BTreeSet<T>> = Vec::new();
    let mut placed: BTreeSet<T> = BTreeSet::new();
    // BTreeMap: sorted order
    for start in neighbours.keys() {
        if placed.contains(start) {
            continue;
        }
        let mut group: BTreeSet<T> = BTreeSet::new();
        group.insert(start.clone());
        let mut stack: Vec<T> = Vec::new();
        stack.push(start.clone());
        placed.insert(start.clone());
        while let Some(current) = stack.pop() {
            for friend in neighbours.get(&current).unwrap().iter() {
                if placed.insert(friend.clone()) {
                    group.insert(friend.clone());
                    stack.push(friend.clone());
                }
            }
        }
        groups.push(group);
    }
    groups
}

/// The number the prompt asks for.
pub fn count_friend_groups<T: Ord + Clone>(friendships: &[(T, Vec<T>)]) -> usize {
    friend_groups(friendships).len()
}

/// Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students.
pub fn friend_groups_by_closure<T: Ord + Clone>(friendships: &[(T, Vec<T>)]) -> Vec<BTreeSet<T>> {
    let mut student_set: BTreeSet<T> = BTreeSet::new();
    for (student, friends) in friendships.iter() {
        student_set.insert(student.clone());
        for f in friends.iter() {
            student_set.insert(f.clone());
        }
    }
    let students: Vec<T> = student_set.into_iter().collect();
    let mut index: BTreeMap<T, usize> = BTreeMap::new();
    for i in 0..students.len() {
        index.insert(students[i].clone(), i);
    }
    let n: usize = students.len();
    let mut reach: Vec<Vec<bool>> = vec![vec![false; n]; n];
    for i in 0..n {
        reach[i][i] = true;
    }
    for (student, friends) in friendships.iter() {
        for f in friends.iter() {
            let s: usize = *index.get(student).unwrap();
            let t: usize = *index.get(f).unwrap();
            reach[s][t] = true;
            reach[t][s] = true;
        }
    }
    for k in 0..n {
        for i in 0..n {
            if reach[i][k] {
                for j in 0..n {
                    if reach[k][j] {
                        reach[i][j] = true;
                    }
                }
            }
        }
    }
    let mut distinct: BTreeSet<BTreeSet<T>> = BTreeSet::new();
    for i in 0..n {
        let mut group: BTreeSet<T> = BTreeSet::new();
        for j in 0..n {
            if reach[i][j] {
                group.insert(students[j].clone());
            }
        }
        distinct.insert(group);
    }
    let mut groups: Vec<BTreeSet<T>> = distinct.into_iter().collect();
    groups.sort_by(|a, b| a.iter().next().unwrap().cmp(b.iter().next().unwrap()));
    groups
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

fn set_of(items: &[i32]) -> BTreeSet<i32> {
    let mut s: BTreeSet<i32> = BTreeSet::new();
    for &x in items.iter() {
        s.insert(x);
    }
    s
}

fn str_set(items: &[&str]) -> BTreeSet<String> {
    let mut s: BTreeSet<String> = BTreeSet::new();
    for x in items.iter() {
        s.insert(x.to_string());
    }
    s
}

fn main() {
    let mut t = Tester { failures: 0 };

    let classroom: Vec<(i32, Vec<i32>)> = vec![
        (0, vec![1, 2]),
        (1, vec![0, 5]),
        (2, vec![0]),
        (3, vec![6]),
        (4, vec![]),
        (5, vec![1]),
        (6, vec![3]),
    ];
    let mut result: Vec<BTreeSet<i32>> = friend_groups(&classroom);
    let expected1: Vec<BTreeSet<i32>> = vec![set_of(&[0, 1, 2, 5]), set_of(&[3, 6]), set_of(&[4])];
    t.check(
        1,
        result == expected1,
        &format!("prompt example | Expected: [{{0, 1, 2, 5}}, {{3, 6}}, {{4}}], Got: {:?}", result),
    );
    t.check(2, count_friend_groups(&classroom) == 3, "the prompt example has 3 groups");

    let empty: Vec<(i32, Vec<i32>)> = Vec::new();
    t.check(
        3,
        friend_groups(&empty).is_empty() && count_friend_groups(&empty) == 0,
        "empty class",
    );

    let alone: Vec<(i32, Vec<i32>)> = vec![(0, vec![]), (1, vec![]), (2, vec![])];
    t.check(4, count_friend_groups(&alone) == 3, "nobody has friends: every student is alone");

    let small_chain: Vec<(i32, Vec<i32>)> = vec![
        (0, vec![1]),
        (1, vec![2]),
        (2, vec![3]),
        (3, vec![4]),
        (4, vec![]),
    ];
    t.check(
        5,
        count_friend_groups(&small_chain) == 1,
        "a chain, each friendship listed one way only",
    );

    let only_friend: Vec<(i32, Vec<i32>)> = vec![(0, vec![9])];
    result = friend_groups(&only_friend);
    let expected6: Vec<BTreeSet<i32>> = vec![set_of(&[0, 9])];
    t.check(
        6,
        result == expected6,
        &format!("a student who appears only as someone's friend is included | Got: {:?}", result),
    );

    let names: Vec<(String, Vec<String>)> = vec![
        ("a".to_string(), vec!["b".to_string()]),
        ("b".to_string(), vec!["a".to_string()]),
        ("c".to_string(), vec!["c".to_string()]),
    ];
    let named: Vec<BTreeSet<String>> = friend_groups(&names);
    let expected7: Vec<BTreeSet<String>> = vec![str_set(&["a", "b"]), str_set(&["c"])];
    t.check(
        7,
        named == expected7,
        &format!("string names, and a student listed as their own friend | Got: {:?}", named),
    );

    let mut rng = Rng::new(102);
    let mut first_bad: Option<Vec<(i32, Vec<i32>)>> = None;
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let n: usize = rng.next_int(10);
        let mut friendships: Vec<(i32, Vec<i32>)> = Vec::new();
        for i in 0..n {
            let mut friends: Vec<i32> = Vec::new();
            let count: usize = rng.next_int(3);
            for _k in 0..count {
                friends.push(rng.next_int(n) as i32);
            }
            friendships.push((i as i32, friends));
        }
        if friend_groups(&friendships) != friend_groups_by_closure(&friendships) {
            bad += 1;
            if first_bad.is_none() {
                first_bad = Some(friendships);
            }
        }
    }
    t.check(
        8,
        bad == 0,
        &format!("500 seeded random classes match the transitive-closure oracle | Bad: {:?}", first_bad),
    );

    let mut chain: Vec<(i32, Vec<i32>)> = Vec::new();
    for i in 0..50000 {
        chain.push((i, vec![i + 1]));
    }
    t.check(9, count_friend_groups(&chain) == 1, "a 50000-student chain (no recursion)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
