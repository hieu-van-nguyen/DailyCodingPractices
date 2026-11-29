// This problem was asked by Uber.
//
// A rule looks like this:
//
// A NE B
//
// This means this means point A is located northeast of point B.
//
// A SW C
//
// means that A is southwest of C.
//
// Given a list of rules, check if the sum of the rules validate. For
// example:
//
// A N B
// B NE C
// C N A
//
// does not validate, since A cannot be both north and south of C.
//
// A NW B
// A N B
//
// is considered valid.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::fmt::Display;
use std::hash::Hash;

/// One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Rule<P> {
    pub a: P,
    pub direction: String,
    pub b: P,
}

/// Java-style text of a rule: "(a, direction, b)".
fn rule_to_string<P: Display>(rule: &Rule<P>) -> String {
    format!("({}, {}, {})", rule.a, rule.direction, rule.b)
}

/// (dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained.
/// None for an unknown direction name.
fn direction_delta(direction: &str) -> Option<(i32, i32)> {
    match direction {
        "N" => Some((1, 0)),
        "S" => Some((-1, 0)),
        "E" => Some((0, 1)),
        "W" => Some((0, -1)),
        "NE" => Some((1, 1)),
        "NW" => Some((1, -1)),
        "SE" => Some((-1, 1)),
        "SW" => Some((-1, -1)),
        _ => None,
    }
}

/// A directed graph over points, with dense node ids handed out in first-seen order.
struct AxisGraph<P> {
    index: HashMap<P, usize>,
    adj: Vec<Vec<usize>>,
}

impl<P: Clone + Eq + Hash> AxisGraph<P> {
    fn new() -> AxisGraph<P> {
        AxisGraph { index: HashMap::new(), adj: Vec::new() }
    }

    fn add_node(&mut self, p: &P) -> usize {
        if let Some(&i) = self.index.get(p) {
            return i;
        }
        let i = self.adj.len();
        self.index.insert(p.clone(), i);
        self.adj.push(Vec::new());
        i
    }

    fn add_edge(&mut self, u: &P, v: &P) {
        let ui = self.add_node(u);
        let vi = self.add_node(v);
        self.adj[ui].push(vi);
    }
}

/// Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack.
fn has_cycle(adj: &Vec<Vec<usize>>) -> bool {
    let white: u8 = 0;
    let gray: u8 = 1;
    let black: u8 = 2;
    let n = adj.len();
    let mut color: Vec<u8> = vec![white; n];
    for root in 0..n {
        if color[root] != white {
            continue;
        }
        // Each stack entry is (node, index of the next neighbour to look at).
        let mut stack: Vec<(usize, usize)> = Vec::new();
        color[root] = gray;
        stack.push((root, 0));
        while !stack.is_empty() {
            let top = stack.len() - 1;
            let (node, pos) = stack[top];
            if pos < adj[node].len() {
                stack[top].1 = pos + 1;
                let neighbor = adj[node][pos];
                let c = color[neighbor];
                if c == gray {
                    return true;
                }
                if c == white {
                    color[neighbor] = gray;
                    stack.push((neighbor, 0));
                }
            } else {
                color[node] = black;
                stack.pop();
            }
        }
    }
    false
}

/// Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
/// both axes -- e.g. "N" means A.y > B.y, "NE" means both A.y > B.y and A.x > B.x. Model each axis as its
/// own directed "greater than" graph (edge u -> v means u > v on that axis) and add the implied edge(s) for
/// every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when neither
/// graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
/// direction name is an Err (Java: NoSuchElementException; Python: KeyError).
///
/// Time Complexity: O(n + m), where n is the number of points and m the number of rules
/// Space Complexity: O(n + m)
pub fn rules_are_valid<P: Clone + Eq + Hash>(rules: &[Rule<P>]) -> Result<bool, String> {
    let mut y_graph: AxisGraph<P> = AxisGraph::new();
    let mut x_graph: AxisGraph<P> = AxisGraph::new();

    for rule in rules.iter() {
        let (dy, dx): (i32, i32) = match direction_delta(rule.direction.as_str()) {
            Some(d) => d,
            None => return Err(format!("unknown direction: {}", rule.direction)),
        };
        if dy == 1 {
            y_graph.add_edge(&rule.a, &rule.b);
        } else if dy == -1 {
            y_graph.add_edge(&rule.b, &rule.a);
        } else {
            y_graph.add_node(&rule.a);
            y_graph.add_node(&rule.b);
        }

        if dx == 1 {
            x_graph.add_edge(&rule.a, &rule.b);
        } else if dx == -1 {
            x_graph.add_edge(&rule.b, &rule.a);
        } else {
            x_graph.add_node(&rule.a);
            x_graph.add_node(&rule.b);
        }
    }

    Ok(!has_cycle(&y_graph.adj) && !has_cycle(&x_graph.adj))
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

fn r(a: &str, direction: &str, b: &str) -> Rule<String> {
    Rule { a: a.to_string(), direction: direction.to_string(), b: b.to_string() }
}

/// Java List.toString style: "[(A, N, B), (B, NE, C)]".
fn rules_to_string(rules: &[Rule<String>]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for rule in rules.iter() {
        parts.push(rule_to_string(rule));
    }
    format!("[{}]", parts.join(", "))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let rule_sets: Vec<Vec<Rule<String>>> = vec![
        vec![r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")],
        vec![r("A", "NW", "B"), r("A", "N", "B")],
        vec![r("A", "N", "B"), r("A", "N", "B")], // duplicate rule, no contradiction
        vec![r("A", "N", "B"), r("B", "N", "A")], // direct 2-cycle: A>B and B>A on the y-axis
        vec![r("A", "E", "B"), r("B", "E", "C")], // transitive chain, no contradiction
        vec![],                                   // no rules at all
    ];
    let expected: [bool; 6] = [false, true, true, false, true, true];
    for i in 0..rule_sets.len() {
        let result: bool = rules_are_valid(&rule_sets[i]).unwrap_or(!expected[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!(
                "rules={} | Expected: {}, Got: {}",
                rules_to_string(&rule_sets[i]),
                expected[i],
                result
            ),
        );
    }

    // Extra checks (ported from the Java ones).
    let mut number: u32 = rule_sets.len() as u32;

    number += 1;
    let independent_ok: Vec<Rule<String>> = vec![r("A", "N", "B"), r("B", "E", "A")];
    let independent_bad: Vec<Rule<String>> = vec![r("A", "NE", "B"), r("B", "NW", "A")];
    t.check(
        number,
        rules_are_valid(&independent_ok) == Ok(true) && rules_are_valid(&independent_bad) == Ok(false),
        "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis",
    );

    number += 1;
    let north_of_self: Vec<Rule<String>> = vec![r("A", "N", "A")];
    let mutual_sw: Vec<Rule<String>> = vec![r("A", "SW", "B"), r("B", "SW", "A")];
    t.check(
        number,
        rules_are_valid(&north_of_self) == Ok(false) && rules_are_valid(&mutual_sw) == Ok(false),
        "a point north of itself, and mutual southwest rules, are contradictions",
    );

    number += 1;
    let unknown_direction: Vec<Rule<String>> = vec![r("A", "UP", "B")];
    let threw = rules_are_valid(&unknown_direction).is_err();
    t.check(number, threw, "an unknown direction name is an Err (Java NoSuchElementException)");

    number += 1;
    let mut chain: Vec<Rule<i32>> = Vec::new();
    for i in 0..100_000i32 {
        chain.push(Rule { a: i, direction: "N".to_string(), b: i + 1 });
    }
    let chain_valid = rules_are_valid(&chain) == Ok(true);
    chain.push(Rule { a: 100_000, direction: "N".to_string(), b: 0 });
    let ring_invalid = rules_are_valid(&chain) == Ok(false);
    t.check(
        number,
        chain_valid && ring_invalid,
        "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
