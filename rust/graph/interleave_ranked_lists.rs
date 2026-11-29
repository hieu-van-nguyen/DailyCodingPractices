// This problem was asked by Spotify.
//
// You have access to ranked lists of songs for various users. Each song is
// represented as an integer, and more preferred songs appear earlier in each
// list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
// best, followed by songs 1 and 7.
//
// Given a set of these ranked lists, interleave them to create a playlist that
// satisfies everyone's priorities.
//
// For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
// this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BTreeSet, BinaryHeap, HashMap, HashSet};

/// A playlist satisfies everyone when, for every user, their songs appear in the playlist in the same relative
/// order as in their list. That is a topological ordering problem: each consecutive pair (a, b) in a list is an
/// edge a -> b ("a before b"), and consecutive pairs are enough because the order is transitive.
///
/// 1. Build the edge set and the in-degrees (duplicate edges from different users are counted once).
/// 2. Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A min-heap picks the smallest song
///    number among the ready ones, so the answer is deterministic and is the lexicographically smallest valid
///    playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].
/// 3. If songs remain when no song is ready, the users disagree in a cycle (one wants a before b, another b
///    before a, possibly through other songs): no playlist exists, so an `Err` is returned.
///
/// Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
/// cannot be ranked and yields an `Err`. Songs are integers (they need an ordering for the tie-break).
///
/// Time Complexity: O(S log S + L) for S distinct songs and L total list length
/// Space Complexity: O(S + L)
pub fn build_playlist(ranked_lists: &[Vec<i32>]) -> Result<Vec<i32>, String> {
    let mut successors: HashMap<i32, HashSet<i32>> = HashMap::new();
    let mut in_degree: HashMap<i32, i32> = HashMap::new();
    for ranking in ranked_lists.iter() {
        let unique: HashSet<i32> = ranking.iter().cloned().collect();
        if unique.len() != ranking.len() {
            return Err(format!("a ranked list repeats a song: {:?}", ranking));
        }
        for &song in ranking.iter() {
            successors.entry(song).or_insert_with(HashSet::new);
            in_degree.entry(song).or_insert(0);
        }
        for i in 0..ranking.len().saturating_sub(1) {
            let earlier = ranking[i];
            let later = ranking[i + 1];
            let added = successors.get_mut(&earlier).unwrap().insert(later);
            if added {
                *in_degree.entry(later).or_insert(0) += 1;
            }
        }
    }

    let mut ready: BinaryHeap<Reverse<i32>> = BinaryHeap::new();
    for (&song, &degree) in in_degree.iter() {
        if degree == 0 {
            ready.push(Reverse(song));
        }
    }
    let mut playlist: Vec<i32> = Vec::new();
    while let Some(Reverse(song)) = ready.pop() {
        playlist.push(song);
        let nexts: Vec<i32> = successors.get(&song).unwrap().iter().cloned().collect();
        for later in nexts {
            let degree = in_degree.get_mut(&later).unwrap();
            *degree -= 1;
            if *degree == 0 {
                ready.push(Reverse(later));
            }
        }
    }
    if playlist.len() != in_degree.len() {
        return Err("the ranked lists contradict each other: no playlist satisfies everyone".to_string());
    }
    Ok(playlist)
}

/// True if the playlist holds every song once and keeps each user's songs in their order.
pub fn satisfies_everyone(playlist: &[i32], ranked_lists: &[Vec<i32>]) -> bool {
    let mut songs: HashSet<i32> = HashSet::new();
    for ranking in ranked_lists.iter() {
        for &s in ranking.iter() {
            songs.insert(s);
        }
    }
    let playlist_set: HashSet<i32> = playlist.iter().cloned().collect();
    if playlist.len() != playlist_set.len() || playlist_set != songs {
        return false;
    }
    let mut position: HashMap<i32, usize> = HashMap::new();
    for (i, &song) in playlist.iter().enumerate() {
        position.insert(song, i);
    }
    for ranking in ranked_lists.iter() {
        for i in 0..ranking.len().saturating_sub(1) {
            let first = position[&ranking[i]];
            let second = position[&ranking[i + 1]];
            if first >= second {
                return false;
            }
        }
    }
    true
}

/// Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or None.
pub fn best_playlist_by_brute_force(ranked_lists: &[Vec<i32>]) -> Option<Vec<i32>> {
    let mut sorted: BTreeSet<i32> = BTreeSet::new();
    for ranking in ranked_lists.iter() {
        for &s in ranking.iter() {
            sorted.insert(s);
        }
    }
    let songs: Vec<i32> = sorted.iter().cloned().collect();
    let mut prefix: Vec<i32> = Vec::new();
    let mut used: Vec<bool> = vec![false; songs.len()];
    search(&songs, &mut prefix, &mut used, ranked_lists)
}

/// Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins.
fn search(
    songs: &[i32],
    prefix: &mut Vec<i32>,
    used: &mut Vec<bool>,
    ranked_lists: &[Vec<i32>],
) -> Option<Vec<i32>> {
    if prefix.len() == songs.len() {
        return if satisfies_everyone(&prefix[..], ranked_lists) {
            Some(prefix.clone())
        } else {
            None
        };
    }
    for i in 0..songs.len() {
        if used[i] {
            continue;
        }
        used[i] = true;
        prefix.push(songs[i]);
        let found = search(songs, prefix, used, ranked_lists);
        prefix.pop();
        used[i] = false;
        if found.is_some() {
            return found;
        }
    }
    None
}

// --- Test Suite ---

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
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
    }

    fn shuffle(&mut self, v: &mut Vec<i32>) {
        let mut i = v.len();
        while i > 1 {
            let j = self.next_int(i);
            v.swap(i - 1, j);
            i -= 1;
        }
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

    let prompt: Vec<Vec<i32>> = vec![vec![1, 7, 3], vec![2, 1, 6, 7, 9], vec![3, 9, 5]];
    let result: Vec<i32> = build_playlist(&prompt).unwrap_or_else(|_| Vec::new());
    t.check(
        1,
        result == vec![2, 1, 6, 7, 3, 9, 5] && satisfies_everyone(&result, &prompt),
        &format!("prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: {:?}", result),
    );

    t.check(
        2,
        satisfies_everyone(&[2, 1, 6, 7, 3, 9, 5], &prompt)
            && !satisfies_everyone(&[1, 2, 6, 7, 3, 9, 5], &prompt)
            && !satisfies_everyone(&[2, 1, 6, 7, 3, 9], &prompt),
        "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second list; dropping 5 loses a song)",
    );

    let mut inputs: Vec<Vec<Vec<i32>>> = Vec::new();
    let mut expecteds: Vec<Vec<i32>> = Vec::new();
    inputs.push(vec![]);
    expecteds.push(vec![]);
    inputs.push(vec![vec![]]);
    expecteds.push(vec![]);
    inputs.push(vec![vec![4, 1, 7]]);
    expecteds.push(vec![4, 1, 7]);
    inputs.push(vec![vec![3, 2, 1], vec![5, 4]]);
    expecteds.push(vec![3, 2, 1, 5, 4]); // independent lists: smallest ready song first
    inputs.push(vec![vec![1, 2], vec![1, 2]]);
    expecteds.push(vec![1, 2]); // identical users
    inputs.push(vec![vec![1, 3], vec![2, 3]]);
    expecteds.push(vec![1, 2, 3]);
    inputs.push(vec![vec![3, 1], vec![3, 2]]);
    expecteds.push(vec![3, 1, 2]);
    inputs.push(vec![vec![9], vec![8], vec![7]]);
    expecteds.push(vec![7, 8, 9]);
    inputs.push(vec![vec![1, 2, 3], vec![3, 4], vec![2, 4]]);
    expecteds.push(vec![1, 2, 3, 4]);
    let mut test_number: u32 = 2;
    for i in 0..inputs.len() {
        test_number += 1;
        let got: Vec<i32> = build_playlist(&inputs[i]).unwrap_or_else(|_| vec![-1]);
        let oracle: Vec<i32> = match best_playlist_by_brute_force(&inputs[i]) {
            Some(v) => v,
            None => Vec::new(),
        };
        t.check(
            test_number,
            got == expecteds[i] && expecteds[i] == oracle,
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], got),
        );
    }

    let conflicts: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![1, 2], vec![2, 1]],
        vec![vec![1, 2], vec![2, 3], vec![3, 1]],
        vec![vec![1, 2, 3], vec![3, 1]],
        vec![vec![1, 1]],
        vec![vec![1, 2, 1]],
    ];
    test_number += 1;
    let mut accepted: Vec<Vec<Vec<i32>>> = Vec::new();
    for ranked in conflicts.iter() {
        if build_playlist(ranked).is_ok() {
            accepted.push(ranked.clone());
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!(
            "contradicting users (direct, three-way and long cycles) and a list that repeats a song are rejected | Accepted: {:?}",
            accepted
        ),
    );

    test_number += 1;
    let mut rng = Rng(164);
    let mut first_bad: Option<Vec<Vec<i32>>> = None;
    let mut bad: u32 = 0;
    let mut solved: u32 = 0;
    let mut impossible: u32 = 0;
    for _round in 0..1200 {
        let mut pool: Vec<i32> = Vec::new();
        for s in 1..30 {
            pool.push(s);
        }
        rng.shuffle(&mut pool);
        let universe_size = 1 + rng.next_int(7);
        let universe: Vec<i32> = pool[0..universe_size].to_vec();
        let mut ranked: Vec<Vec<i32>> = Vec::new();
        if rng.next_f64() < 0.6 {
            // users' tastes are consistent with one hidden order
            let mut hidden: Vec<i32> = universe.clone();
            rng.shuffle(&mut hidden);
            let users = 1 + rng.next_int(4);
            for _u in 0..users {
                let mut ranking: Vec<i32> = Vec::new();
                for &s in hidden.iter() {
                    if rng.next_f64() < 0.6 {
                        ranking.push(s);
                    }
                }
                ranked.push(ranking);
            }
        } else {
            let users = 1 + rng.next_int(4);
            for _u in 0..users {
                let mut copy: Vec<i32> = universe.clone();
                rng.shuffle(&mut copy);
                let take = rng.next_int(universe.len() + 1);
                ranked.push(copy[0..take].to_vec());
            }
        }
        let expected: Option<Vec<i32>> = best_playlist_by_brute_force(&ranked);
        let got: Option<Vec<i32>> = build_playlist(&ranked).ok();
        if got != expected {
            bad += 1;
            if first_bad.is_none() {
                first_bad = Some(ranked.clone());
            }
        }
        let got_non_empty = match &got {
            Some(v) => !v.is_empty(),
            None => false,
        };
        if got_non_empty {
            solved += 1;
        }
        if got.is_none() {
            impossible += 1;
        }
    }
    t.check(
        test_number,
        bad == 0 && solved > 300 && impossible > 100,
        &format!(
            "1200 seeded random inputs ({} solvable, {} contradictory): result and failure both equal the lexicographically smallest valid permutation from brute force | Bad: {:?}",
            solved, impossible, first_bad
        ),
    );

    test_number += 1;
    let n: i32 = 50_000;
    let mut evens: Vec<i32> = Vec::new();
    let mut odds: Vec<i32> = Vec::new();
    for i in 0..(n / 2) {
        evens.push(2 * i);
        odds.push(2 * i + 1);
    }
    let big: Vec<Vec<i32>> = vec![evens, odds, vec![0, 1], vec![n - 2, n - 1]];
    let big_result: Vec<i32> = build_playlist(&big).unwrap_or_else(|_| Vec::new());
    t.check(
        test_number,
        big_result.len() == n as usize && satisfies_everyone(&big_result, &big),
        &format!("{} songs across four lists in near-linear time, result satisfies everyone", n),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
