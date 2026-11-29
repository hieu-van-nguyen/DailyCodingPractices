// This problem was asked by Quantcast.
//
// You are presented with an array representing a Boolean expression. The
// elements are of two kinds:
//
// T and F, representing the values True and False.
// &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
// Determine the number of ways to group the array elements using parentheses
// so that the entire expression evaluates to True.
//
// For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
// there are two acceptable groupings: (F | T) & T and F | (T & T)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Validates the token slice and returns (operands, operators): operands as booleans (true for "T") and
/// operators as the chars '&', '|', '^'.
fn split(tokens: &[&str]) -> Result<(Vec<bool>, Vec<char>), String> {
    let message: &str = "expected operands T/F alternating with operators &, |, ^";
    if tokens.len() % 2 == 0 {
        return Err(message.to_string());
    }
    let mut operands: Vec<bool> = Vec::new();
    let mut operators: Vec<char> = Vec::new();
    for i in 0..tokens.len() {
        let tok: &str = tokens[i];
        if i % 2 == 0 {
            if tok == "T" {
                operands.push(true);
            } else if tok == "F" {
                operands.push(false);
            } else {
                return Err(message.to_string());
            }
        } else if tok == "&" {
            operators.push('&');
        } else if tok == "|" {
            operators.push('|');
        } else if tok == "^" {
            operators.push('^');
        } else {
            return Err(message.to_string());
        }
    }
    Ok((operands, operators))
}

/// Interval DP. For the operands i..j (a contiguous part of the expression) let true[i][j] and false[i][j] be
/// the number of ways to parenthesise just that part so it evaluates to True / to False. The LAST operator
/// applied in any grouping of i..j is some operator k splitting it into i..k and k+1..j, each grouped
/// independently. With (lt, lf) and (rt, rf) the counts of the two halves and
/// total = (lt + lf) * (rt + rf) the number of combined groupings:
/// - `&` is True when both sides are True: lt * rt
/// - `|` is True unless both are False: total - lf * rf
/// - `^` is True when exactly one side is True: lt * rf + lf * rt
///
/// and the rest of total evaluate to False. A single operand has exactly one way: T counts as (1 true,
/// 0 false) and F as (0, 1).
///
/// `tokens` is a slice like ["F", "|", "T", "&", "T"] of operands and operators alternating,
/// starting and ending with an operand (otherwise Err; so an empty slice is also
/// an error). Counts can be huge (the number of groupings is a Catalan number), so they are i128 here
/// (Catalan(40) is about 2.6e21, far below the i128 limit of about 1.7e38). A Java null token is modelled by
/// an empty string, which is equally invalid.
///
/// Time Complexity: O(n^3), n = number of operands
/// Space Complexity: O(n^2)
pub fn count_true_groupings(tokens: &[&str]) -> Result<i128, String> {
    let (operands, operators) = split(tokens)?;
    let n: usize = operands.len();
    let mut true_ways: Vec<Vec<i128>> = vec![vec![0i128; n]; n];
    let mut false_ways: Vec<Vec<i128>> = vec![vec![0i128; n]; n];
    for i in 0..n {
        let is_true: bool = operands[i];
        true_ways[i][i] = if is_true { 1 } else { 0 };
        false_ways[i][i] = if is_true { 0 } else { 1 };
    }

    for length in 2..=n {
        for i in 0..(n - length + 1) {
            let j: usize = i + length - 1;
            for k in i..j {
                let lt: i128 = true_ways[i][k];
                let lf: i128 = false_ways[i][k];
                let rt: i128 = true_ways[k + 1][j];
                let rf: i128 = false_ways[k + 1][j];
                let total: i128 = (lt + lf) * (rt + rf);
                let operator: char = operators[k];
                let ways_true: i128;
                if operator == '&' {
                    ways_true = lt * rt;
                } else if operator == '|' {
                    ways_true = total - lf * rf;
                } else {
                    ways_true = lt * rf + lf * rt;
                }
                true_ways[i][j] += ways_true;
                false_ways[i][j] += total - ways_true;
            }
        }
    }
    Ok(true_ways[0][n - 1])
}

/// Independent oracle: literally build every grouping, evaluate it with Rust's own boolean operators, and
/// return the list of results (one entry per grouping, so its length is a Catalan number).
pub fn values_of_all_groupings(tokens: &[&str]) -> Result<Vec<bool>, String> {
    let (operands, operators) = split(tokens)?;
    let last: usize = operands.len() - 1;
    Ok(evaluate(&operands, &operators, 0, last))
}

fn evaluate(values: &[bool], operators: &[char], i: usize, j: usize) -> Vec<bool> {
    let mut results: Vec<bool> = Vec::new();
    if i == j {
        results.push(values[i]);
        return results;
    }
    for k in i..j {
        let lefts: Vec<bool> = evaluate(values, operators, i, k);
        let rights: Vec<bool> = evaluate(values, operators, k + 1, j);
        for &left in lefts.iter() {
            for &right in rights.iter() {
                let operator: char = operators[k];
                let value: bool = if operator == '&' {
                    left & right
                } else if operator == '|' {
                    left | right
                } else {
                    left ^ right
                };
                results.push(value);
            }
        }
    }
    results
}

fn count_true(values: &[bool]) -> i128 {
    let mut count: i128 = 0;
    for &v in values.iter() {
        if v {
            count += 1;
        }
    }
    count
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
    }

    fn next_bool(&mut self) -> bool {
        ((self.next_u64() >> 33) & 1) == 1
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

    let result: i128 = count_true_groupings(&["F", "|", "T", "&", "T"]).unwrap();
    t.check(
        1,
        result == 2,
        &format!("prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: {}", result),
    );

    let single_true: i128 = count_true_groupings(&["T"]).unwrap();
    let single_false: i128 = count_true_groupings(&["F"]).unwrap();
    t.check(2, single_true == 1 && single_false == 0, "a single operand");

    let test_tokens: Vec<Vec<&str>> = vec![
        vec!["T", "&", "F"],
        vec!["T", "|", "F"],
        vec!["T", "^", "T"],
        vec!["T", "^", "F"],
        vec!["T", "^", "T", "^", "T"],
        vec!["F", "^", "F", "^", "F"],
        vec!["T", "|", "T", "|", "T"],
        vec!["F", "&", "T", "^", "T"],
    ];
    let test_expected: Vec<i128> = vec![0, 1, 0, 1, 2, 0, 2, 1];
    let mut test_number: u32 = 2;
    for c in 0..test_tokens.len() {
        test_number += 1;
        let got: i128 = count_true_groupings(&test_tokens[c]).unwrap();
        let oracle: i128 = count_true(&values_of_all_groupings(&test_tokens[c]).unwrap());
        t.check(
            test_number,
            got == test_expected[c] && oracle == test_expected[c],
            &format!(
                "{} | Expected: {}, Got: {}, enumeration: {}",
                test_tokens[c].join(" "),
                test_expected[c],
                got,
                oracle
            ),
        );
    }

    test_number += 1;
    // A Java null token is modelled by an empty string (also invalid).
    let malformed: Vec<Vec<&str>> = vec![
        vec![],
        vec!["T", "&"],
        vec!["&", "T"],
        vec!["T", "T"],
        vec!["T", "+", "F"],
        vec!["T", "&", "X"],
        vec!["T", "&", "F", "|"],
        vec![""],
        vec!["T", "", "F"],
    ];
    let mut accepted: Vec<String> = Vec::new();
    for bad in malformed.iter() {
        if count_true_groupings(bad).is_ok() {
            accepted.push(format!("{:?}", bad));
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!("malformed expressions are rejected with an error | Accepted: {:?}", accepted),
    );

    test_number += 1;
    let mut rng = Rng(123);
    let mut bad_count: i32 = 0;
    let ops: [&str; 3] = ["&", "|", "^"];
    for _round in 0..600 {
        let operand_count: usize = 1 + (rng.next_int(8) as usize);
        let mut tokens: Vec<&str> = vec![""; 2 * operand_count - 1];
        tokens[0] = if rng.next_bool() { "T" } else { "F" };
        for i in 1..operand_count {
            tokens[2 * i - 1] = ops[rng.next_int(3) as usize];
            tokens[2 * i] = if rng.next_bool() { "T" } else { "F" };
        }
        let got: i128 = count_true_groupings(&tokens).unwrap();
        let oracle: i128 = count_true(&values_of_all_groupings(&tokens).unwrap());
        if got != oracle {
            bad_count += 1;
        }
    }
    t.check(
        test_number,
        bad_count == 0,
        &format!(
            "600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: {}",
            bad_count
        ),
    );

    test_number += 1;
    let catalan5: i128 = 42; // C(10, 5) / 6
    let six_operands: Vec<&str> = vec!["T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T"];
    let true_ways: i128 = count_true_groupings(&six_operands).unwrap();
    let all_groupings: i128 = values_of_all_groupings(&six_operands).unwrap().len() as i128;
    let false_ways: i128 = all_groupings - true_ways;
    t.check(
        test_number,
        true_ways + false_ways == catalan5 && all_groupings == catalan5,
        &format!(
            "a 6-operand expression has Catalan(5) = {} groupings in total, split into {} true and {} false",
            catalan5, true_ways, false_ways
        ),
    );

    test_number += 1;
    let mut long_expression: Vec<&str> = vec![""; 81];
    long_expression[0] = "T";
    for i in 0..40 {
        long_expression[1 + 2 * i] = "^";
        long_expression[2 + 2 * i] = "T";
    }
    let long_count: i128 = count_true_groupings(&long_expression).unwrap();
    let ten_pow_20: i128 = 100_000_000_000_000_000_000;
    t.check(
        test_number,
        long_count > ten_pow_20,
        &format!("41 operands: the count is an exact big integer ({})", long_count),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
