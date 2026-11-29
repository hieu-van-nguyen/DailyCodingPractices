// This problem was asked by Jane Street.
//
// Suppose you are given a table of currency exchange rates, represented as
// a 2D array. Determine whether there is a possible arbitrage: that is,
// whether there is some sequence of trades you can make, starting with some
// amount A of any currency, so that you can end up with some amount greater
// than A of that currency.
//
// There are no transaction costs and you can trade fractional quantities.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// -log(rate); a rate that is not a positive number has no logarithm (the Python math.log raises ValueError,
/// the Java version threw IllegalArgumentException; here it is an Err).
fn weight(rate: f64) -> Result<f64, String> {
    if !(rate > 0.0) {
        return Err(format!("exchange rates must be positive, got {}", rate));
    }
    Ok(-rate.ln())
}

/// Converting currency i to currency j multiplies your amount by rates[i][j]. A profitable cycle exists iff
/// the product of rates around it exceeds 1, i.e. iff the sum of -log(rate) around it is negative -- a
/// negative cycle. Build that weighted graph and run Bellman-Ford from node 0; since the rate matrix is
/// complete (every pair of currencies has a direct rate), every node is reachable from node 0, so a single
/// run finds any negative cycle in the graph. The diagonal is ignored. A tolerance of 1e-9 absorbs
/// floating-point noise in the final check.
///
/// Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
/// Space Complexity: O(V)
pub fn has_arbitrage(rates: &[Vec<f64>]) -> Result<bool, String> {
    let n: usize = rates.len();
    if n == 0 {
        return Ok(false);
    }

    let mut dist: Vec<f64> = vec![f64::INFINITY; n];
    dist[0] = 0.0;

    for _round in 0..(n - 1) {
        for u in 0..n {
            if dist[u] == f64::INFINITY {
                continue;
            }
            for v in 0..n {
                if u == v {
                    continue;
                }
                let w: f64 = weight(rates[u][v])?;
                if dist[u] + w < dist[v] {
                    dist[v] = dist[u] + w;
                }
            }
        }
    }

    for u in 0..n {
        if dist[u] == f64::INFINITY {
            continue;
        }
        for v in 0..n {
            if u == v {
                continue;
            }
            let w: f64 = weight(rates[u][v])?;
            if dist[u] + w < dist[v] - 1e-9 {
                return Ok(true);
            }
        }
    }

    Ok(false)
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

    let no_arbitrage: Vec<Vec<f64>> = vec![
        vec![1.0, 0.5, 0.25],
        vec![2.0, 1.0, 0.5],
        vec![4.0, 2.0, 1.0],
    ];

    let arbitrage: Vec<Vec<f64>> = vec![
        vec![1.0, 0.8, 0.57],
        vec![1.25, 1.0, 0.7],
        vec![1.9, 1.5, 1.0],
    ];

    let single: Vec<Vec<f64>> = vec![vec![1.0]];
    let empty: Vec<Vec<f64>> = Vec::new();
    let tables: Vec<Vec<Vec<f64>>> = vec![no_arbitrage, arbitrage, single, empty];
    let expected: [bool; 4] = [false, true, false, false];
    let notes: [&str; 4] = [
        "consistent rates",
        "profitable cycle exists",
        "single currency, trivially no arbitrage",
        "empty table",
    ];
    let mut number: u32 = 0;
    for i in 0..tables.len() {
        number += 1;
        let result: bool = has_arbitrage(&tables[i]).unwrap_or(!expected[i]);
        t.check(
            number,
            result == expected[i],
            &format!("{} | Expected: {}, Got: {}", notes[i], expected[i], result),
        );
    }

    // Extra checks (ported from the Java ones).
    number += 1;
    let profit: Vec<Vec<f64>> = vec![vec![1.0, 2.0], vec![0.6, 1.0]];
    let fair: Vec<Vec<f64>> = vec![vec![1.0, 2.0], vec![0.5, 1.0]];
    t.check(
        number,
        has_arbitrage(&profit) == Ok(true) && has_arbitrage(&fair) == Ok(false),
        "two currencies: 2 * 0.6 = 1.2 is a profit, 2 * 0.5 = 1 is not",
    );

    number += 1;
    let zero_rate: Vec<Vec<f64>> = vec![vec![1.0, 0.0], vec![1.0, 1.0]];
    let threw = has_arbitrage(&zero_rate).is_err();
    t.check(number, threw, "a zero exchange rate has no logarithm: Err (Java IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
