// This problem was asked by Microsoft.
//
// You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
//
// For example, given the following jobs (there is no guarantee that jobs will be sorted):
//
// [(0, 6),
// (1, 4),
// (3, 5),
// (3, 8),
// (4, 7),
// (5, 9),
// (6, 10),
// (8, 11)]
//
// (In Rust: a slice of (i64, i64) tuples [(0, 6), (1, 4), (3, 5), (3, 8), (4, 7), (5, 9), (6, 10), (8, 11)],
// one (start, end) pair per job.)
//
// Return:
//
// [(1, 4),
// (4, 7),
// (8, 11)]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
/// what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
/// first job of any optimal schedule by the earliest-finishing one never makes it worse).
///
/// 1. Sort jobs by end time (ties by start time).
/// 2. Scan; take a job if it starts at or after the end of the last job taken.
///
/// Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
/// (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
/// is an Err (Java: IllegalArgumentException, Python: ValueError). Several optimal subsets can exist; this
/// returns the one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn max_compatible_jobs(jobs: &[(i64, i64)]) -> Result<Vec<(i64, i64)>, String> {
    for job in jobs.iter() {
        if job.0 > job.1 {
            return Err(format!("job ({}, {}) ends before it starts", job.0, job.1));
        }
    }
    let mut sorted: Vec<(i64, i64)> = jobs.to_vec();
    sorted.sort_by_key(|job| (job.1, job.0));
    let mut chosen: Vec<(i64, i64)> = Vec::new();
    let mut have_last: bool = false;
    let mut last_end: i64 = 0;
    for job in sorted.iter() {
        if !have_last || job.0 >= last_end {
            chosen.push((job.0, job.1));
            last_end = job.1;
            have_last = true;
        }
    }
    Ok(chosen)
}

/// Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
/// next job that starts after it ends' (memoised on the position and the last job taken).
pub fn max_compatible_count_by_dp(jobs: &[(i64, i64)]) -> i32 {
    let mut ordered: Vec<(i64, i64)> = jobs.to_vec();
    ordered.sort_by_key(|job| (job.0, job.1));
    let n: usize = ordered.len();
    let mut memo: Vec<Vec<i32>> = vec![vec![-1; n + 1]; n + 1];
    best(&ordered, 0, -1, &mut memo)
}

/// Best count from jobs[index..] when the last job taken is `last` (-1 for none, i.e. free from -inf).
fn best(ordered: &[(i64, i64)], index: usize, last: i64, memo: &mut Vec<Vec<i32>>) -> i32 {
    if index == ordered.len() {
        return 0;
    }
    let slot: usize = (last + 1) as usize;
    if memo[index][slot] >= 0 {
        return memo[index][slot];
    }
    let mut result: i32 = best(ordered, index + 1, last, memo);
    if last < 0 || ordered[index].0 >= ordered[last as usize].1 {
        let taken: i32 = 1 + best(ordered, index + 1, index as i64, memo);
        if taken > result {
            result = taken;
        }
    }
    memo[index][slot] = result;
    result
}

/// True if no two of the jobs overlap (touching is fine).
pub fn are_compatible(jobs: &[(i64, i64)]) -> bool {
    let mut ordered: Vec<(i64, i64)> = jobs.to_vec();
    ordered.sort_by_key(|job| (job.0, job.1));
    let mut i: usize = 0;
    while i + 1 < ordered.len() {
        if ordered[i].1 > ordered[i + 1].0 {
            return false;
        }
        i += 1;
    }
    true
}

// --- Test Suite ---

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

    fn shuffle<T>(&mut self, v: &mut [T]) {
        let n: usize = v.len();
        if n < 2 {
            return;
        }
        let mut i: usize = n - 1;
        while i > 0 {
            let j: usize = self.next_int(i + 1);
            v.swap(i, j);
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

fn show(jobs: &[(i64, i64)]) -> String {
    format!("{:?}", jobs)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let jobs: Vec<(i64, i64)> = vec![(0, 6), (1, 4), (3, 5), (3, 8), (4, 7), (5, 9), (6, 10), (8, 11)];
    let mut result: Vec<(i64, i64)> = max_compatible_jobs(&jobs).unwrap();
    t.check(
        1,
        result == vec![(1, 4), (4, 7), (8, 11)],
        &format!("prompt example | Got: {}", show(&result)),
    );

    let mut shuffled: Vec<(i64, i64)> = jobs.clone();
    let mut shuffle_rng = Rng(5);
    shuffle_rng.shuffle(&mut shuffled);
    t.check(
        2,
        max_compatible_jobs(&shuffled).unwrap() == result,
        "the order of the input does not matter",
    );

    let inputs: Vec<Vec<(i64, i64)>> = vec![
        vec![],
        vec![(1, 2)],
        vec![(1, 5), (2, 3), (4, 6)],
        vec![(1, 3), (3, 5)],
        vec![(1, 10), (2, 3), (4, 5), (6, 7)],
        vec![(1, 4), (2, 5), (3, 6)],
        vec![(2, 2), (2, 2)],
        vec![(0, 100)],
    ];
    let expecteds: Vec<Vec<(i64, i64)>> = vec![
        vec![],
        vec![(1, 2)],
        vec![(2, 3), (4, 6)],
        vec![(1, 3), (3, 5)],
        vec![(2, 3), (4, 5), (6, 7)],
        vec![(1, 4)],
        vec![(2, 2), (2, 2)],
        vec![(0, 100)],
    ];
    let mut test_number: u32 = 2;
    for i in 0..inputs.len() {
        test_number += 1;
        result = max_compatible_jobs(&inputs[i]).unwrap();
        t.check(
            test_number,
            result == expecteds[i] && result.len() as i32 == max_compatible_count_by_dp(&inputs[i]),
            &format!(
                "{} | Expected: {}, Got: {}",
                show(&inputs[i]),
                show(&expecteds[i]),
                show(&result)
            ),
        );
    }

    test_number += 1;
    let threw: bool = max_compatible_jobs(&[(5, 1)]).is_err();
    t.check(test_number, threw, "a job that ends before it starts is an error (Java: IllegalArgumentException)");

    test_number += 1;
    let mut rng = Rng(197);
    let mut bad: Vec<Vec<(i64, i64)>> = Vec::new();
    for _round in 0..1500 {
        let count: usize = rng.next_int(11);
        let mut items: Vec<(i64, i64)> = Vec::new();
        for _ in 0..count {
            let start: i64 = rng.next_int(21) as i64;
            let end: i64 = start + rng.next_int(9) as i64;
            items.push((start, end));
        }
        let chosen: Vec<(i64, i64)> = max_compatible_jobs(&items).unwrap();
        let mut remaining: Vec<(i64, i64)> = items.clone();
        let mut subset_ok: bool = true;
        for job in chosen.iter() {
            let mut found: i64 = -1;
            for i in 0..remaining.len() {
                if remaining[i] == *job {
                    found = i as i64;
                    break;
                }
            }
            if found >= 0 {
                remaining.remove(found as usize);
            } else {
                subset_ok = false;
            }
        }
        if !subset_ok || !are_compatible(&chosen) || chosen.len() as i32 != max_compatible_count_by_dp(&items) {
            bad.push(items);
        }
    }
    let first_bad: String = if bad.is_empty() { "[]".to_string() } else { show(&bad[0]) };
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the DP optimum | Bad: {}",
            first_bad
        ),
    );

    test_number += 1;
    let mut big: Vec<(i64, i64)> = Vec::new();
    for i in 0..300_000i64 {
        big.push((i, i + 3));
    }
    t.check(
        test_number,
        max_compatible_jobs(&big).unwrap().len() == 100_000,
        "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
