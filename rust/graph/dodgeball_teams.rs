// This problem was asked by Twitter.
//
// A teacher must divide a class of students into two teams to play dodgeball.
// Unfortunately, not all the kids get along, and several refuse to be put on
// the same team as that of their enemies.
//
// Given an adjacency list of students and their enemies, write an algorithm
// that finds a satisfactory pair of teams, or returns False if none exists.
//
// For example, given the following enemy graph you should return the teams
// {0, 1, 4, 5} and {2, 3}.
//
// students = {
//     0: [3],
//     1: [2],
//     2: [1, 4],
//     3: [0, 4, 5],
//     4: [2, 3],
//     5: [3]
// }
//
// On the other hand, given the input below, you should return False.
//
// students = {
//     0: [3],
//     1: [2],
//     2: [1, 3, 4],
//     3: [0, 2, 4, 5],
//     4: [2, 3],
//     5: [3]
// }
//
// (In Rust the students are a slice of (student, Vec of their enemies) pairs in insertion order, and "False" is
// represented by returning None from split_into_teams.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashMap, VecDeque};
use std::fmt::Debug;

/// The two teams of a valid split.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Teams<T: Ord> {
    pub team_a: BTreeSet<T>,
    pub team_b: BTreeSet<T>,
}

/// Two teams with no enemies inside a team exist exactly when the enemy graph is bipartite. Colour it with a
/// breadth-first search: put the first student of each connected group on team A, every enemy of a team-A
/// student on team B and vice versa; if some enemy turns out to be on the same team already, there is an odd
/// cycle and no valid split.
///
/// Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
/// someone's list is included). Groups are started from the smallest student first, and the first student of
/// each group goes to team A, so the result is deterministic; for the prompt's first graph it is
/// ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: None. A
/// student with no enemies is placed on team A. An empty class gives two empty teams.
///
/// Returns the two teams (sorted sets), or None when no split exists.
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn split_into_teams<T: Ord + Clone>(students: &[(T, Vec<T>)]) -> Option<Teams<T>> {
    let mut enemies: BTreeMap<T, BTreeSet<T>> = BTreeMap::new();
    for (student, listed) in students.iter() {
        enemies.entry(student.clone()).or_insert_with(BTreeSet::new);
        for enemy in listed.iter() {
            enemies.entry(enemy.clone()).or_insert_with(BTreeSet::new);
            enemies.get_mut(student).unwrap().insert(enemy.clone());
            enemies.get_mut(enemy).unwrap().insert(student.clone());
        }
    }

    let mut team: BTreeMap<T, i32> = BTreeMap::new();
    for start in enemies.keys() {
        if team.contains_key(start) {
            continue;
        }
        team.insert(start.clone(), 0);
        let mut queue: VecDeque<T> = VecDeque::new();
        queue.push_back(start.clone());
        while let Some(current) = queue.pop_front() {
            let current_side: i32 = *team.get(&current).unwrap();
            for enemy in enemies.get(&current).unwrap().iter() {
                let known: Option<i32> = team.get(enemy).copied();
                match known {
                    None => {
                        team.insert(enemy.clone(), 1 - current_side);
                        queue.push_back(enemy.clone());
                    }
                    Some(side) => {
                        if side == current_side {
                            return None;
                        }
                    }
                }
            }
        }
    }
    let mut team_a: BTreeSet<T> = BTreeSet::new();
    let mut team_b: BTreeSet<T> = BTreeSet::new();
    for (student, side) in team.iter() {
        if *side == 0 {
            team_a.insert(student.clone());
        } else {
            team_b.insert(student.clone());
        }
    }
    Some(Teams { team_a, team_b })
}

fn everyone<T: Ord + Clone>(students: &[(T, Vec<T>)]) -> BTreeSet<T> {
    let mut names: BTreeSet<T> = BTreeSet::new();
    for (student, listed) in students.iter() {
        names.insert(student.clone());
        for e in listed.iter() {
            names.insert(e.clone());
        }
    }
    names
}

/// Independent oracle: try every assignment of students to two teams.
pub fn teams_exist_by_brute_force<T: Ord + Clone>(students: &[(T, Vec<T>)]) -> bool {
    let names: Vec<T> = everyone(students).into_iter().collect();
    let mut index: BTreeMap<T, usize> = BTreeMap::new();
    for i in 0..names.len() {
        index.insert(names[i].clone(), i);
    }
    let mut pairs: Vec<(usize, usize)> = Vec::new();
    for (student, listed) in students.iter() {
        for enemy in listed.iter() {
            let a: usize = *index.get(student).unwrap();
            let b: usize = *index.get(enemy).unwrap();
            pairs.push((a, b));
        }
    }
    let total: u64 = 1u64 << names.len();
    let mut mask: u64 = 0;
    while mask < total {
        let mut ok = true;
        for &(a, b) in pairs.iter() {
            if ((mask >> a) & 1) == ((mask >> b) & 1) {
                ok = false;
                break;
            }
        }
        if ok {
            return true;
        }
        mask += 1;
    }
    false
}

/// True if the teams partition every student and no enemy pair shares a team.
pub fn is_valid_split<T: Ord + Clone>(students: &[(T, Vec<T>)], teams: &Teams<T>) -> bool {
    let team_a = &teams.team_a;
    let team_b = &teams.team_b;
    let all: BTreeSet<T> = everyone(students);
    for s in team_a.iter() {
        if team_b.contains(s) {
            return false;
        }
    }
    let mut union: BTreeSet<T> = team_a.clone();
    for s in team_b.iter() {
        union.insert(s.clone());
    }
    if union != all {
        return false;
    }
    for (s, listed) in students.iter() {
        for e in listed.iter() {
            if (team_a.contains(s) && team_a.contains(e)) || (team_b.contains(s) && team_b.contains(e)) {
                return false;
            }
        }
    }
    true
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

fn graph(adjacency: &[&[i32]]) -> Vec<(i32, Vec<i32>)> {
    let mut g: Vec<(i32, Vec<i32>)> = Vec::new();
    for i in 0..adjacency.len() {
        g.push((i as i32, adjacency[i].to_vec()));
    }
    g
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

    let students: Vec<(i32, Vec<i32>)> = graph(&[&[3], &[2], &[1, 4], &[0, 4, 5], &[2, 3], &[3]]);
    let mut result: Option<Teams<i32>> = split_into_teams(&students);
    let expected1: Option<Teams<i32>> = Some(Teams { team_a: set_of(&[0, 1, 4, 5]), team_b: set_of(&[2, 3]) });
    t.check(
        1,
        expected1 == result,
        &format!("prompt example | Expected: ({{0, 1, 4, 5}}, {{2, 3}}), Got: {:?}", result),
    );

    let impossible: Vec<(i32, Vec<i32>)> = graph(&[&[3], &[2], &[1, 3, 4], &[0, 2, 4, 5], &[2, 3], &[3]]);
    result = split_into_teams(&impossible);
    t.check(
        2,
        result.is_none(),
        &format!("prompt example with the 2-3-4 triangle | Expected: False, Got: {:?}", result),
    );

    let empty: Vec<(i32, Vec<i32>)> = Vec::new();
    result = split_into_teams(&empty);
    let expected3: Option<Teams<i32>> = Some(Teams { team_a: set_of(&[]), team_b: set_of(&[]) });
    t.check(3, expected3 == result, &format!("empty class | Got: {:?}", result));

    result = split_into_teams(&graph(&[&[], &[], &[]]));
    let expected4: Option<Teams<i32>> = Some(Teams { team_a: set_of(&[0, 1, 2]), team_b: set_of(&[]) });
    t.check(
        4,
        expected4 == result,
        &format!("nobody has enemies: all on team A | Got: {:?}", result),
    );

    let one_way: Vec<(i32, Vec<i32>)> = vec![(0, vec![1])];
    result = split_into_teams(&one_way);
    let expected5: Option<Teams<i32>> = Some(Teams { team_a: set_of(&[0]), team_b: set_of(&[1]) });
    t.check(
        5,
        expected5 == result,
        &format!("an enemy listed one way only still separates them | Got: {:?}", result),
    );

    let own: Vec<(i32, Vec<i32>)> = vec![(0, vec![0])];
    result = split_into_teams(&own);
    t.check(
        6,
        result.is_none(),
        &format!("a student who is their own enemy cannot be placed | Got: {:?}", result),
    );

    result = split_into_teams(&graph(&[&[1], &[2], &[3], &[0]]));
    let expected7: Option<Teams<i32>> = Some(Teams { team_a: set_of(&[0, 2]), team_b: set_of(&[1, 3]) });
    t.check(7, expected7 == result, &format!("an even cycle splits | Got: {:?}", result));

    result = split_into_teams(&graph(&[&[1], &[2], &[0]]));
    t.check(8, result.is_none(), &format!("an odd cycle cannot | Got: {:?}", result));

    let named: Vec<(String, Vec<String>)> = vec![
        ("ann".to_string(), vec!["bob".to_string()]),
        ("cy".to_string(), vec!["dee".to_string()]),
        ("dee".to_string(), vec!["eve".to_string()]),
    ];
    let named_result: Option<Teams<String>> = split_into_teams(&named);
    let expected9: Option<Teams<String>> = Some(Teams {
        team_a: str_set(&["ann", "cy", "eve"]),
        team_b: str_set(&["bob", "dee"]),
    });
    t.check(
        9,
        expected9 == named_result,
        &format!("two separate groups, string names | Got: {:?}", named_result),
    );

    let mut rng = Rng::new(112);
    let mut bad: Vec<Vec<(i32, Vec<i32>)>> = Vec::new();
    let mut possible: u32 = 0;
    let mut impossible_count: u32 = 0;
    for _round in 0..1000 {
        let n: usize = rng.next_int(9);
        let mut data: Vec<(i32, Vec<i32>)> = Vec::new();
        for i in 0..n {
            let mut listed: Vec<i32> = Vec::new();
            let count: usize = rng.next_int(3);
            for _k in 0..count {
                listed.push(rng.next_int(n) as i32);
            }
            data.push((i as i32, listed));
        }
        let split: Option<Teams<i32>> = split_into_teams(&data);
        let exists: bool = teams_exist_by_brute_force(&data);
        if exists {
            possible += 1;
        } else {
            impossible_count += 1;
        }
        let mismatch: bool = split.is_some() != exists;
        let invalid: bool = match &split {
            Some(s) => !is_valid_split(&data, s),
            None => false,
        };
        if mismatch || invalid {
            bad.push(data);
        }
    }
    let ok: bool = bad.is_empty() && possible > 100 && impossible_count > 100;
    let first_bad: String = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        10,
        ok,
        &format!(
            "1000 seeded random classes: a split is found exactly when one exists, and it is valid ({} possible, {} not) | Bad: {}",
            possible, impossible_count, first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
