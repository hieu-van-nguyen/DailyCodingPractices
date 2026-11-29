// This problem was asked by Palantir.
//
// In academia, the h-index is a metric used to calculate the impact of a
// researcher's papers. It is calculated as follows:
//
// A researcher has index h if at least h of her N papers have h citations
// each. If there are multiple h satisfying this formula, the maximum is
// chosen.
//
// For example, suppose N = 5, and the respective citations of each paper
// are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
// has 3 papers with at least 3 citations.
//
// Given a list of paper citations of a researcher, calculate their h-index
//
// This problem was asked by Google.
//
// The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
//
// A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
//
// Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
//
// For example, if the array was:
//
// [4, 0, 0, 2, 3]
// This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
//
// The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
//
// (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
// condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
///
/// Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
/// may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
/// N keeping a running total of papers with at least h citations; the first h where that total reaches h
/// is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
/// such h and is 0 when no paper has a citation.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn h_index(citations: &[i32]) -> i32 {
    let n: usize = citations.len();
    let mut buckets: Vec<i32> = vec![0; n + 1];
    for &count in citations {
        let capped: i32 = count.max(0).min(n as i32);
        buckets[capped as usize] += 1;
    }

    let mut papers_with_at_least: i32 = 0;
    for h in (1..=n).rev() {
        papers_with_at_least += buckets[h];
        if papers_with_at_least >= h as i32 {
            return h as i32;
        }
    }
    0
}

/// Independent oracle: test every h from N down to 1 against the definition.
pub fn h_index_brute_force(citations: &[i32]) -> i32 {
    for h in (1..=citations.len()).rev() {
        let mut at_least: usize = 0;
        for &c in citations {
            if c >= h as i32 {
                at_least += 1;
            }
        }
        if at_least >= h {
            return h as i32;
        }
    }
    0
}

/// Independent oracle for the second prompt: the largest h for which some h papers have at least h
/// citations each and the other N - h have at most h.
pub fn h_index_by_definition(citations: &[i32]) -> i32 {
    let mut ordered: Vec<i32> = citations.to_vec();
    ordered.sort(); // ascending; the top papers are at the end
    let n: usize = ordered.len();
    for h in (0..=n).rev() {
        let mut top_ok: bool = true;
        for i in (n - h)..n {
            top_ok &= ordered[i] >= h as i32;
        }
        let mut rest_ok: bool = true;
        for i in 0..(n - h) {
            rest_ok &= ordered[i] <= h as i32;
        }
        if top_ok && rest_ok {
            return h as i32;
        }
    }
    0
}

// --- Test Suite ---

/// Re-implementation of java.util.Random so the Java seeds give the same streams.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D_u64) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D_u64).wrapping_add(0xB_u64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        let mut r: i32 = self.next(31);
        let m: i32 = bound - 1;
        if (bound & m) == 0 {
            r = (((bound as i64) * (r as i64)) >> 31) as i32;
        } else {
            let mut u: i32 = r;
            loop {
                r = u % bound;
                if u.wrapping_sub(r).wrapping_add(m) >= 0 {
                    break;
                }
                u = self.next(31);
            }
        }
        r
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
        vec![4, 3, 0, 1, 5],
        vec![],
        vec![0],
        vec![0, 0, 0],
        vec![1],
        vec![100], // one paper can give at most h = 1
        vec![3, 3, 3],
        vec![10, 8, 5, 4, 3],
        vec![25, 8, 5, 3, 3],
        vec![1, 1, 1, 1],
        vec![5, 5, 5, 5, 5],
    ];
    let expected: Vec<i32> = vec![3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let snapshot: Vec<i32> = inputs[i].clone();
        let result: i32 = h_index(&inputs[i]);
        t.check(
            test_number,
            result == expected[i] && inputs[i] == snapshot,
            &format!("citations={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    test_number += 1;
    let mut rng = JavaRandom::new(61);
    let mut bad: i32 = 0;
    let mut first_bad: String = "[]".to_string();
    for round in 0..500 {
        let len: usize = rng.next_int(13) as usize;
        let mut citations: Vec<i32> = vec![0; len];
        for i in 0..len {
            citations[i] = rng.next_int(13);
        }
        if h_index(&citations) != h_index_brute_force(&citations) {
            if bad == 0 {
                first_bad = format!("{:?}", citations);
            }
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("500 seeded random lists match the definition checked directly | Bad: {}", first_bad),
    );

    let second: Vec<i32> = vec![4, 0, 0, 2, 3];
    let result: i32 = h_index(&second);
    t.check(
        test_number + 1,
        result == 2 && result == h_index_by_definition(&second),
        &format!(
            "second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: {}",
            result
        ),
    );

    rng = JavaRandom::new(375);
    bad = 0;
    first_bad = "[]".to_string();
    for round in 0..3000 {
        let len: usize = rng.next_int(11) as usize;
        let mut citations: Vec<i32> = vec![0; len];
        for i in 0..len {
            citations[i] = rng.next_int(10);
        }
        if h_index(&citations) != h_index_by_definition(&citations) {
            if bad == 0 {
                first_bad = format!("{:?}", citations);
            }
            bad += 1;
        }
    }
    test_number += 2;
    t.check(
        test_number,
        bad == 0,
        &format!(
            "3000 seeded random citation lists: hIndex equals the largest h satisfying both clauses of the definition | Bad: {}",
            first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
