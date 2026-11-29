// This problem was asked by Microsoft.
//
// Given a number in the form of a list of digits, return all possible
// permutations.
//
// For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
// [3,1,2],[3,2,1]].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Backtracking: build each permutation one position at a time, at each step choosing an unused digit (tracked
/// by a `used` array rather than removing from the input, so the original order is preserved for
/// choosing digits in input order) and recursing into the remaining positions. Choosing digits in their
/// original left-to-right order at every step produces the permutations in lexicographic order for free when
/// the input itself is already sorted. An empty input yields a list holding one empty permutation.
///
/// Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
/// Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
pub fn permutations<T: Clone>(digits: &[T]) -> Vec<Vec<T>> {
    let mut result: Vec<Vec<T>> = Vec::new();
    let mut current: Vec<T> = Vec::new();
    let mut used: Vec<bool> = vec![false; digits.len()];
    backtrack(digits, &mut current, &mut used, &mut result);
    result
}

fn backtrack<T: Clone>(digits: &[T], current: &mut Vec<T>, used: &mut Vec<bool>, result: &mut Vec<Vec<T>>) {
    if current.len() == digits.len() {
        result.push(current.clone());
        return;
    }
    for i in 0..digits.len() {
        if !used[i] {
            used[i] = true;
            current.push(digits[i].clone());
            backtrack(digits, current, used, result);
            current.pop();
            used[i] = false;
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

fn main() {
    let mut t = Tester { failures: 0 };

    let input1: Vec<i32> = vec![1, 2, 3];
    let result1: Vec<Vec<i32>> = permutations(&input1);
    let expected1: Vec<Vec<i32>> = vec![
        vec![1, 2, 3],
        vec![1, 3, 2],
        vec![2, 1, 3],
        vec![2, 3, 1],
        vec![3, 1, 2],
        vec![3, 2, 1],
    ];
    t.check(
        1,
        result1 == expected1,
        &format!("permutations([1,2,3]) | Expected: {:?}, Got: {:?}", expected1, result1),
    );

    let input2: Vec<i32> = Vec::new();
    let result2: Vec<Vec<i32>> = permutations(&input2);
    let expected2: Vec<Vec<i32>> = vec![Vec::new()];
    t.check(
        2,
        result2 == expected2,
        &format!("permutations([]) | Expected: [[]], Got: {:?}", result2),
    );

    let input3: Vec<i32> = vec![7];
    let result3: Vec<Vec<i32>> = permutations(&input3);
    let expected3: Vec<Vec<i32>> = vec![vec![7]];
    t.check(
        3,
        result3 == expected3,
        &format!("permutations([7]) | Expected: [[7]], Got: {:?}", result3),
    );

    let input4: Vec<i32> = vec![1, 2];
    let result4: Vec<Vec<i32>> = permutations(&input4);
    let expected4: Vec<Vec<i32>> = vec![vec![1, 2], vec![2, 1]];
    t.check(
        4,
        result4 == expected4,
        &format!("permutations([1,2]) | Expected: {:?}, Got: {:?}", expected4, result4),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
