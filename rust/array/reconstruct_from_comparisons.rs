// This problem was asked by Pinterest.
//
// The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
// for its order is an array representing whether each number is larger or
// smaller than the last. Given this information, reconstruct an array that
// is consistent with it. For example, given [None, +, +, -, +], you could
// return [1, 2, 3, 0, 4]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Keep the pool of unused numbers as the range lo..hi. For each position look at the sign of the NEXT comparison:
/// if the next number must be larger, this position takes the smallest unused number (lo), leaving everything
/// bigger available; if the next must be smaller, it takes the largest unused number (hi). That keeps the choice
/// for the next position always possible, and the final position gets the single number left (lo == hi). The
/// input uses `None` (Python's None) for the first position (nothing to compare with) and '+' (larger than
/// the previous) or '-' (smaller) afterwards.
///
/// Any consistent array is accepted by the prompt; this returns one, and not necessarily the prompt's
/// [1, 2, 3, 0, 4] (for that input it gives [0, 1, 4, 2, 3]). A consistent answer always exists. An empty array,
/// a non-None first entry, or any later entry other than '+' / '-' (including None) returns Err.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the result
pub fn reconstruct(signs: &[Option<char>]) -> Result<Vec<i32>, String> {
    let msg = "expected [None, then '+' or '-' for every later position]";
    if signs.is_empty() || signs[0].is_some() {
        return Err(msg.to_string());
    }
    for i in 1..signs.len() {
        if signs[i] != Some('+') && signs[i] != Some('-') {
            return Err(msg.to_string());
        }
    }

    let mut low: i32 = 0;
    let mut high: i32 = (signs.len() as i32) - 1;
    let mut result: Vec<i32> = vec![0; signs.len()];
    for i in 1..signs.len() {
        if signs[i] == Some('+') {
            result[i - 1] = low;
            low += 1;
        } else {
            result[i - 1] = high;
            high -= 1;
        }
    }
    result[signs.len() - 1] = low; // low == high: the last unused number
    Ok(result)
}

/// Independent check: a permutation of 0..N whose neighbours agree with every sign.
pub fn is_consistent(signs: &[Option<char>], arrangement: &[i32]) -> bool {
    let mut sorted: Vec<i32> = arrangement.to_vec();
    sorted.sort();
    if sorted.len() != signs.len() {
        return false;
    }
    for i in 0..sorted.len() {
        if sorted[i] != (i as i32) {
            return false;
        }
    }
    for i in 1..signs.len() {
        let a = arrangement[i - 1];
        let b = arrangement[i];
        let good = if signs[i] == Some('+') { b > a } else { b < a };
        if !good {
            return false;
        }
    }
    true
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

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 32) % (bound as u64)) as u32
    }

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 63) == 1
    }
}

/// Builds [None, c1, c2, ...] from the characters of `rest`.
fn make_signs(rest: &str) -> Vec<Option<char>> {
    let mut out: Vec<Option<char>> = vec![None];
    for c in rest.chars() {
        out.push(Some(c));
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let signs = make_signs("++-+");
    let result = reconstruct(&signs).unwrap();
    t.check(
        1,
        is_consistent(&signs, &result),
        &format!("prompt example gives a valid array | Got: {:?}", result),
    );
    t.check(
        2,
        is_consistent(&signs, &[1, 2, 3, 0, 4]),
        "the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker",
    );
    t.check(
        3,
        result == vec![0, 1, 4, 2, 3],
        &format!(
            "the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: {:?}",
            result
        ),
    );

    t.check(4, reconstruct(&make_signs("")).unwrap() == vec![0], "one element");
    let single = reconstruct(&make_signs("-")).unwrap();
    t.check(
        5,
        single == vec![1, 0],
        &format!("a single decrease | Got: {:?}", single),
    );
    let ups = reconstruct(&make_signs("+++")).unwrap();
    t.check(
        6,
        ups == vec![0, 1, 2, 3],
        &format!("all increases | Got: {:?}", ups),
    );
    let downs = reconstruct(&make_signs("---")).unwrap();
    t.check(
        7,
        downs == vec![3, 2, 1, 0],
        &format!("all decreases | Got: {:?}", downs),
    );

    let mut errors: Vec<String> = Vec::new();
    let names: Vec<&str> = vec!["empty", "first not null", "bad symbol", "null in the middle"];
    let bad_inputs: Vec<Vec<Option<char>>> = vec![
        vec![],
        vec![Some('+'), Some('+')],
        vec![None, Some('+'), Some('x')],
        vec![None, Some('+'), None],
    ];
    for i in 0..bad_inputs.len() {
        if reconstruct(&bad_inputs[i]).is_ok() {
            errors.push(names[i].to_string());
        }
    }
    t.check(
        8,
        errors.is_empty(),
        &format!("malformed input returns Err | Not rejected: {:?}", errors),
    );

    let mut rng = Rng(79);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..500 {
        let mut rest = String::new();
        let len = rng.next_int(13);
        for _ in 0..len {
            rest.push(if rng.next_bool() { '+' } else { '-' });
        }
        let random_signs = make_signs(&rest);
        let built = reconstruct(&random_signs).unwrap();
        if !is_consistent(&random_signs, &built) {
            bad.push(rest.clone());
        }
    }
    let shown = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        9,
        bad.is_empty(),
        &format!(
            "500 seeded random sign lists: the result is a permutation of 0..N that agrees with every sign | Bad: {:?}",
            &bad[..shown]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
