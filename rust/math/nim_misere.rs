// This problem was asked by Google.
//
// The game of Nim is played as follows. Starting with three heaps, each
// containing a variable number of items, two players take turns removing one
// or more items from a single pile. The player who eventually is forced to
// take the last stone loses. For example, if the initial heap sizes are 3, 4,
// and 5, a game could be played as shown below:
//
//   A  |  B  |  C
// -----------------
//   3  |  4  |  5
//   3  |  1  |  3
//   3  |  1  |  3
//   0  |  1  |  3
//   0  |  1  |  0
//   0  |  0  |  0
//
// In other words, to start, the first player takes three items from pile B.
// The second player responds by removing two stones from pile C. The game
// continues in this way until player one takes last stone and loses.
//
// Given a list of non-zero starting values [a, b, c], and assuming optimal
// play, determine whether the first player has a forced win.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
/// Sprague-Grundy result with one exception:
/// - if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
///   XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
///   single-stone heaps);
/// - if every heap has at most one stone, the players are forced to alternate taking single stones, so the
///   player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
///   last stone).
///
/// An all-empty position counts as a win for the player to move, because the previous player just took the
/// last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
/// heap size returns `Err` (the Python non-integer checks have no Rust counterpart).
///
/// Time Complexity: O(number of heaps)
/// Space Complexity: O(1)
pub fn first_player_wins(heaps: &[i32]) -> Result<bool, String> {
    for &h in heaps.iter() {
        if h < 0 {
            return Err("heap sizes must be non-negative integers".to_string());
        }
    }
    let mut all_at_most_one: bool = true;
    let mut sum: i64 = 0;
    for &h in heaps.iter() {
        if h > 1 {
            all_at_most_one = false;
        }
        sum += h as i64;
    }
    if all_at_most_one {
        return Ok(sum % 2 == 0);
    }
    let mut xor: i32 = 0;
    for &h in heaps.iter() {
        xor ^= h;
    }
    Ok(xor != 0)
}

/// Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored).
pub fn first_player_wins_by_search(heaps: &[i32]) -> bool {
    let mut memo: HashMap<Vec<i32>, bool> = HashMap::new();
    let key: Vec<i32> = sorted_key(heaps);
    wins(&key, &mut memo)
}

fn sorted_key(heaps: &[i32]) -> Vec<i32> {
    let mut copy: Vec<i32> = heaps.to_vec();
    copy.sort();
    copy
}

fn wins(state: &Vec<i32>, memo: &mut HashMap<Vec<i32>, bool>) -> bool {
    if let Some(&cached) = memo.get(state) {
        return cached;
    }
    let mut result: bool;
    let mut total: i32 = 0;
    for &h in state.iter() {
        total += h;
    }
    if total == 0 {
        result = true; // the opponent just took the last stone
    } else {
        result = false;
        'outer: for i in 0..state.len() {
            let size: i32 = state[i];
            for take in 1..=size {
                let mut after: Vec<i32> = state.clone();
                after[i] = size - take;
                let key: Vec<i32> = sorted_key(&after);
                if !wins(&key, memo) {
                    result = true;
                    break 'outer;
                }
            }
        }
    }
    memo.insert(state.clone(), result);
    result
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

/// Calls `visit` for every heap vector of the given length with entries in [0, max_size].
fn for_each_position<F: FnMut(Vec<i32>)>(length: usize, max_size: i32, mut visit: F) {
    let mut heaps: Vec<i32> = vec![0; length];
    loop {
        visit(heaps.clone());
        let mut i: i64 = length as i64 - 1;
        while i >= 0 && heaps[i as usize] == max_size {
            heaps[i as usize] = 0;
            i -= 1;
        }
        if i < 0 {
            return;
        }
        heaps[i as usize] += 1;
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let first: bool = first_player_wins(&[3, 4, 5]).unwrap();
    t.check(
        1,
        first,
        &format!("the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: {}", first),
    );

    let test_cases: Vec<(Vec<i32>, bool)> = vec![
        (vec![1], false),          // forced to take the only (last) stone
        (vec![2], true),           // take one, leaving the opponent the last stone
        (vec![1, 1], true),        // take one; the opponent must take the last
        (vec![1, 1, 1], false),
        (vec![2, 2], false),       // XOR 0
        (vec![1, 2], true),
        (vec![1, 1, 2], true),     // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
        (vec![3, 3], false),
        (vec![1, 2, 3], false),
        (vec![4, 5, 6], true),
        (vec![7], true),
        (vec![2, 1, 1], true),
    ];
    let mut number: u32 = 1;
    for (heaps, expected) in test_cases.iter() {
        number += 1;
        let result: bool = first_player_wins(heaps).unwrap();
        let oracle: bool = first_player_wins_by_search(heaps);
        t.check(
            number,
            result == *expected && oracle == *expected,
            &format!(
                "heaps={:?} | Expected: {}, Got: {}, search says: {}",
                heaps, expected, result, oracle
            ),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for count in 1..5usize {
        for_each_position(count, 4, |heaps: Vec<i32>| {
            if first_player_wins(&heaps).unwrap() != first_player_wins_by_search(&heaps) {
                bad.push(format!("{:?}", heaps));
            }
        });
    }
    let bad_head: usize = std::cmp::min(3, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: {:?}",
            &bad[..bad_head]
        ),
    );

    number += 1;
    let mut bad7: Vec<String> = Vec::new();
    for_each_position(7, 2, |heaps: Vec<i32>| {
        if first_player_wins(&heaps).unwrap() != first_player_wins_by_search(&heaps) {
            bad7.push(format!("{:?}", heaps));
        }
    });
    let bad7_head: usize = std::cmp::min(3, bad7.len());
    t.check(
        number,
        bad7.is_empty(),
        &format!(
            "every position of 7 heaps of size 0-2, where the single-stone rule matters most | Bad: {:?}",
            &bad7[..bad7_head]
        ),
    );

    number += 1;
    let mut bad_order: Vec<String> = Vec::new();
    let order_cases: Vec<Vec<i32>> = vec![vec![3, 4, 5], vec![1, 2, 3], vec![5, 5, 1], vec![0, 0, 6]];
    for h in order_cases.iter() {
        let mut reversed: Vec<i32> = h.clone();
        reversed.reverse();
        if first_player_wins(h).unwrap() != first_player_wins(&reversed).unwrap() {
            bad_order.push(format!("{:?}", h));
        }
    }
    t.check(
        number,
        bad_order.is_empty(),
        &format!("the order of the heaps does not matter | Bad: {:?}", bad_order),
    );

    // Python checks that negative, fractional and non-numeric sizes raise ValueError; Rust's i32 slice type rules
    // out the latter two, so only the negative sizes are checked here.
    number += 1;
    let mut errors: Vec<String> = Vec::new();
    let error_cases: Vec<Vec<i32>> = vec![vec![-1, 2], vec![2, -1], vec![i32::MIN]];
    for heaps in error_cases.iter() {
        if first_player_wins(heaps).is_ok() {
            errors.push(format!("{:?}", heaps));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!("negative sizes return an error | Accepted: {:?}", errors),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
