// This problem was asked by Netflix.
//
// Given a sorted list of integers of length N, determine if an element x is
// in the list without performing any multiplication, division, or bit-shift
// operations.
//
// Do this in O(log N) time

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Fibonacci search: like binary search, but the probe positions come from Fibonacci numbers, so the interval
/// is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
/// or a shift to find the middle).
///
/// Let F(k) be the smallest Fibonacci number >= N. Keep three consecutive ones (fib_m = F(k), fib1 = F(k-1),
/// fib2 = F(k-2)) and `offset`, the last index known to be smaller than x. Probe index offset + fib2:
/// - value < x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
///   window down by one, offset = probe;
/// - value > x: the target lies before the probe, in F(k-2) slots: step the window down by two;
/// - equal: found.
///
/// The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
/// probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
/// (offset + 1), so it is tested separately.
///
/// Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
/// and - on integers.
///
/// Time Complexity: O(log N)
/// Space Complexity: O(1)
pub fn fibonacci_search(sorted_list: &[i32], x: i32) -> i32 {
    let mut at = |i: i64| -> i32 { sorted_list[i as usize] };
    fibonacci_search_with(sorted_list.len(), &mut at, x)
}

/// Same search over a read-only view: `at` returns the element at an index in [0, length). It lets the
/// tests count how many elements are read.
pub fn fibonacci_search_with(length: usize, at: &mut dyn FnMut(i64) -> i32, x: i32) -> i32 {
    let n: i64 = length as i64;
    if n == 0 {
        return -1;
    }

    let mut fib2: i64 = 0;
    let mut fib1: i64 = 1;
    let mut fib_m: i64 = fib2 + fib1;
    while fib_m < n {
        fib2 = fib1;
        fib1 = fib_m;
        fib_m = fib2 + fib1;
    }

    let mut offset: i64 = -1;
    while fib_m > 1 {
        let probe: i64 = std::cmp::min(offset + fib2, n - 1);
        let value: i32 = at(probe);
        if value < x {
            fib_m = fib1;
            fib1 = fib2;
            fib2 = fib_m - fib1;
            offset = probe;
        } else if value > x {
            fib_m = fib2;
            fib1 = fib1 - fib2;
            fib2 = fib_m - fib1;
        } else {
            return probe as i32;
        }
    }

    if fib1 != 0 && offset + 1 < n && at(offset + 1) == x {
        return (offset + 1) as i32;
    }
    -1
}

/// The yes/no answer the prompt asks for.
pub fn contains(sorted_list: &[i32], x: i32) -> bool {
    fibonacci_search(sorted_list, x) != -1
}

/// The yes/no answer over a read-only view (see `fibonacci_search_with`).
pub fn contains_with(length: usize, at: &mut dyn FnMut(i64) -> i32, x: i32) -> bool {
    fibonacci_search_with(length, at, x) != -1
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

fn linear_contains(values: &[i32], x: i32) -> bool {
    for &v in values.iter() {
        if v == x {
            return true;
        }
    }
    false
}

fn main() {
    let mut t = Tester { failures: 0 };

    let data: Vec<i32> = vec![2, 3, 5, 8, 13, 21, 34, 55, 89];
    t.check(1, contains(&data, 21), "present element | Expected: true");
    t.check(2, !contains(&data, 22), "absent element | Expected: false");
    let empty: Vec<i32> = Vec::new();
    t.check(3, !contains(&empty, 5), "empty list");
    t.check(4, contains(&[7], 7) && !contains(&[7], 8), "single element");
    t.check(
        5,
        contains(&data, 2) && contains(&data, 89) && !contains(&data, 1) && !contains(&data, 90),
        "both ends and values outside the range",
    );

    let mut ok = true;
    for &v in data.iter() {
        let index = fibonacci_search(&data, v);
        ok &= index >= 0 && data[index as usize] == v;
    }
    t.check(6, ok, "the returned index really holds the value");

    let mut rng = Rng(98);
    let mut bad_count: u32 = 0;
    let mut first_bad = String::from("none");
    for n in 0..60usize {
        for _rep in 0..8 {
            let mut values: Vec<i32> = Vec::new();
            for _i in 0..n {
                values.push(rng.next_int(2 * n + 1) as i32); // duplicates allowed
            }
            values.sort();
            let upper: i32 = 2 * (n as i32) + 3;
            let mut x: i32 = -2;
            while x < upper {
                let index = fibonacci_search(&values, x);
                if (index != -1) != linear_contains(&values, x)
                    || (index != -1 && values[index as usize] != x)
                {
                    if bad_count == 0 {
                        first_bad = format!("{:?} x={} index={}", values, x, index);
                    }
                    bad_count += 1;
                }
                x += 1;
            }
        }
    }
    t.check(
        7,
        bad_count == 0,
        &format!(
            "every size 0..59, random lists with duplicates, every query value: agrees with a linear scan | Bad: {} (first: {})",
            bad_count, first_bad
        ),
    );

    let n: usize = 100_000;
    let mut big: Vec<i32> = Vec::new();
    for i in 0..n {
        big.push(3 * (i as i32));
    }
    let bit_length: u32 = 32 - (n as u32).leading_zeros();
    let limit: u32 = 2 * bit_length + 4;
    let mut worst: u32 = 0;
    let mut wrong: u32 = 0;
    let n_i32: i32 = n as i32;
    let mut queries: Vec<i32> = vec![
        0,
        3,
        3 * (n_i32 - 1),
        1,
        3 * n_i32,
        -5,
        3 * (n_i32 / 2),
        99_999,
        150_000,
        149_997,
    ];
    while queries.len() < 310 {
        let q: i32 = -5 + rng.next_int(3 * n + 10) as i32;
        queries.push(q);
    }
    for &x in queries.iter() {
        let mut reads: u32 = 0;
        let mut out_of_bounds = false;
        let found: bool = {
            let mut view = |index: i64| -> i32 {
                if index < 0 || index >= n as i64 {
                    out_of_bounds = true;
                    return 0;
                }
                reads += 1;
                big[index as usize]
            };
            contains_with(n, &mut view, x)
        };
        if reads > worst {
            worst = reads;
        }
        if out_of_bounds || found != (x % 3 == 0 && 0 <= x && x < 3 * n_i32) {
            wrong += 1;
        }
    }
    t.check(
        8,
        wrong == 0 && worst <= limit,
        &format!(
            "N = {}: correct answers and at most {} reads (limit {}, log2 N = {}) | Wrong: {}",
            n, worst, limit, bit_length, wrong
        ),
    );

    // The Python test 9 inspects the function's AST for forbidden operators; Rust has no equivalent in a
    // single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
    // i32 values (the Fibonacci window is tracked in i64, so nothing overflows) and for duplicate runs.
    let extreme: Vec<i32> = vec![i32::MIN, -5, 0, 7, i32::MAX - 1, i32::MAX];
    let mut extreme_ok = true;
    for &v in extreme.iter() {
        let index = fibonacci_search(&extreme, v);
        extreme_ok &= index >= 0 && extreme[index as usize] == v;
    }
    extreme_ok &= !contains(&extreme, 1)
        && !contains(&extreme, i32::MIN + 1)
        && !contains(&extreme, i32::MAX - 2);
    t.check(
        9,
        extreme_ok,
        "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not",
    );

    let runs: Vec<i32> = vec![1, 1, 1, 4, 4, 4, 4, 9, 9];
    let mut runs_ok = true;
    for &v in [1, 4, 9].iter() {
        let index = fibonacci_search(&runs, v);
        runs_ok &= index >= 0 && runs[index as usize] == v;
    }
    runs_ok &= !contains(&runs, 0) && !contains(&runs, 5) && !contains(&runs, 10);
    t.check(
        10,
        runs_ok,
        "duplicate runs: any index holding the value is returned, absent values are rejected",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
