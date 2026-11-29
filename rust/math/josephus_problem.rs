// This problem was asked by Bloomberg.
//
// There are N prisoners standing in a circle, waiting to be executed. The
// executions are carried out starting with the kth person, and removing
// every successive kth person going clockwise until there is no one left.
//
// Given N and k, write an algorithm to determine where a prisoner should
// stand in order to be the last survivor.
//
// For example, if N = 5 and k = 2, the order of executions would be
// [2, 4, 1, 5, 3], so you should return 3.
//
// Bonus: Find an O(log N) solution if k = 2

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The Josephus recurrence. With one prisoner the survivor is position 0 (counting from 0). After the first
/// execution of a circle of m, the count restarts k places further round with m - 1 people, so the survivor
/// of m, in the numbering of the larger circle, is (survivor of m - 1 + k) mod m. Build up from m = 1 to n,
/// then add 1 for the prompt's 1-based positions. (k is reduced mod m first so the sum cannot overflow an i64.)
///
/// Returns `Err` if n or k is below 1.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn last_survivor(n: i64, k: i64) -> Result<i64, String> {
    if n < 1 || k < 1 {
        return Err("n and k must be at least 1".to_string());
    }

    let mut survivor: i64 = 0;
    let mut people: i64 = 2;
    while people <= n {
        survivor = (survivor + k % people) % people;
        people += 1;
    }
    Ok(survivor + 1)
}

/// Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with 2^m the highest power of two not
/// above n and 0 <= L < 2^m; the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by one
/// place, moving the leading 1 to the end. (After the first L executions only 2^m people remain, and in such
/// a circle the person who started the counting always survives; that person is at position 2L + 1.)
///
/// Returns `Err` if n is below 1.
///
/// Time Complexity: O(log n)
/// Space Complexity: O(1)
pub fn last_survivor_k2(n: i64) -> Result<i64, String> {
    if n < 1 {
        return Err("n must be at least 1".to_string());
    }
    let highest_power: i64 = 1i64 << (63 - n.leading_zeros());
    Ok(2 * (n - highest_power) + 1)
}

/// Independent oracle: literally simulate the circle and record who is executed, in order.
/// Requires k >= 1.
pub fn execution_order(n: i32, k: i32) -> Vec<i32> {
    let mut people: Vec<i32> = Vec::new();
    for i in 1..=n {
        people.push(i);
    }
    let mut order: Vec<i32> = Vec::new();
    let mut index: usize = 0;
    while !people.is_empty() {
        index = (index + (k as usize) - 1) % people.len();
        let removed = people.remove(index);
        order.push(removed);
    }
    order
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

    let order: Vec<i32> = execution_order(5, 2);
    t.check(
        1,
        order == vec![2, 4, 1, 5, 3],
        &format!("simulated order for N=5, k=2 matches the prompt | Got: {:?}", order),
    );

    let result: i64 = last_survivor(5, 2).unwrap();
    t.check(2, result == 3, &format!("prompt example | Expected: 3, Got: {}", result));

    let test_cases: Vec<[i64; 3]> = vec![
        [1, 1, 1],
        [1, 7, 1],
        [2, 2, 1],
        [3, 2, 3],
        [7, 3, 4],
        [10, 2, 5],
        [41, 3, 31],
        [6, 1, 6],
    ];
    let mut number: u32 = 2;
    for test_case in test_cases.iter() {
        number += 1;
        let got: i64 = last_survivor(test_case[0], test_case[1]).unwrap();
        t.check(
            number,
            got == test_case[2],
            &format!("N={}, k={} | Expected: {}, Got: {}", test_case[0], test_case[1], test_case[2], got),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for n in 1..40i32 {
        for k in 1..12i32 {
            let simulated: Vec<i32> = execution_order(n, k);
            let survivor: i64 = last_survivor(n as i64, k as i64).unwrap();
            if survivor != simulated[simulated.len() - 1] as i64 {
                bad.push(format!("({}, {})", n, k));
            }
        }
    }
    let shown = if bad.len() < 3 { bad.len() } else { 3 };
    t.check(
        number,
        bad.is_empty(),
        &format!("every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: {:?}", &bad[..shown]),
    );

    number += 1;
    let mut bad_k2: Vec<i32> = Vec::new();
    for n in 1..2000i32 {
        let closed: i64 = last_survivor_k2(n as i64).unwrap();
        let linear: i64 = last_survivor(n as i64, 2).unwrap();
        if closed != linear {
            bad_k2.push(n);
        }
    }
    let shown_k2 = if bad_k2.len() < 3 { bad_k2.len() } else { 3 };
    t.check(
        number,
        bad_k2.is_empty(),
        &format!(
            "O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: {:?}",
            &bad_k2[..shown_k2]
        ),
    );

    number += 1;
    let big: i64 = 1_000_000_000_000_000_000;
    let big_result: i64 = last_survivor_k2(big).unwrap();
    let highest: i64 = 1i64 << (63 - big.leading_zeros());
    t.check(
        number,
        big_result == 2 * (big - highest) + 1 && 1 <= big_result && big_result <= big,
        &format!("N = 10^18 is instant with the closed form | Got: {}", big_result),
    );

    let invalid: Vec<[i64; 2]> = vec![[0, 2], [5, 0]];
    for args2 in invalid.iter() {
        number += 1;
        let raised = last_survivor(args2[0], args2[1]).is_err();
        t.check(
            number,
            raised,
            &format!("N={}, k={} raises an error (IllegalArgumentException)", args2[0], args2[1]),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
