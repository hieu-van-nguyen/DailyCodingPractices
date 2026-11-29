// This problem was asked by Dropbox.
//
// A Boolean formula can be said to be satisfiable if there is a way to assign
// truth values to each variable such that the entire formula evaluates to
// true.
//
// For example, suppose we have the following formula, where the symbol ~ (the
// Java source uses the not sign U+00AC) is used to denote negation:
//
// (~c OR b) AND (b OR c) AND (~b OR c) AND (~c OR ~a)
//
// One way to satisfy this formula would be to let a = False, b = True, and c
// = True.
//
// This type of formula, with AND statements joining tuples containing exactly
// one OR, is known as 2-CNF.
//
// Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
// return False if this is impossible.
//
// (In Rust, solve_2sat returns Ok(Some(map)) from variable name to bool, or Ok(None) when the formula
// cannot be satisfied.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

const NOT_SIGN: &str = "\u{00AC}"; // the negation sign used in the prompt

/// "a" becomes "~a" and "~a" becomes "a".
pub fn negate(literal: &str) -> String {
    if literal.starts_with('~') {
        literal[1..].to_string()
    } else {
        format!("~{}", literal)
    }
}

fn strip_parentheses(text: &str) -> String {
    let chars: Vec<char> = text.chars().collect();
    let mut start = 0usize;
    let mut end = chars.len();
    while start < end && (chars[start] == '(' || chars[start] == ')') {
        start += 1;
    }
    while end > start && (chars[end - 1] == '(' || chars[end - 1] == ')') {
        end -= 1;
    }
    let mut out = String::new();
    for k in start..end {
        out.push(chars[k]);
    }
    out
}

fn is_word_char(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_'
}

/// Splits on the whole word `word_upper` (given in upper case), ignoring case, like Java's
/// Pattern "\\bWORD\\b" with CASE_INSENSITIVE and split(text, -1): trailing empty parts are kept.
fn split_on_word(text: &str, word_upper: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let w: Vec<char> = word_upper.chars().collect();
    let mut parts: Vec<String> = Vec::new();
    let mut current = String::new();
    let mut i = 0usize;
    while i < chars.len() {
        if i + w.len() <= chars.len() {
            let mut matches = true;
            for k in 0..w.len() {
                if chars[i + k].to_ascii_uppercase() != w[k] {
                    matches = false;
                    break;
                }
            }
            if matches {
                let before_ok = i == 0 || !is_word_char(chars[i - 1]);
                let after_ok = i + w.len() == chars.len() || !is_word_char(chars[i + w.len()]);
                if before_ok && after_ok {
                    parts.push(current.clone());
                    current.clear();
                    i += w.len();
                    continue;
                }
            }
        }
        current.push(chars[i]);
        i += 1;
    }
    parts.push(current);
    parts
}

/// [A-Za-z_]\w* matched against the whole string.
fn is_variable(s: &str) -> bool {
    let chars: Vec<char> = s.chars().collect();
    if chars.is_empty() {
        return false;
    }
    if !(chars[0].is_ascii_alphabetic() || chars[0] == '_') {
        return false;
    }
    for c in chars.iter() {
        if !is_word_char(*c) {
            return false;
        }
    }
    true
}

/// Reads a formula written like the prompt's: clauses joined by AND, each clause a parenthesised pair joined
/// by OR, negation written with the not sign, ~ or ! in front of a variable (also the word NOT). Returns a
/// list of clauses of literals, where a literal is a variable name or "~name". Malformed input gives an Err.
pub fn parse_formula(text: &str) -> Result<Vec<Vec<String>>, String> {
    let mut clauses: Vec<Vec<String>> = Vec::new();
    for raw_chunk in split_on_word(text, "AND").iter() {
        let stripped = strip_parentheses(raw_chunk.trim());
        let chunk: String = stripped.trim().to_string();
        if chunk.is_empty() {
            return Err(format!("empty clause in '{}'", text));
        }
        let mut literals: Vec<String> = Vec::new();
        for raw_part in split_on_word(&chunk, "OR").iter() {
            let mut part: String = raw_part.trim().to_string();
            let mut negated = false;
            loop {
                if !part.is_empty()
                    && (part.starts_with(NOT_SIGN) || part.starts_with('~') || part.starts_with('!'))
                {
                    negated = !negated;
                    let first_len = part.chars().next().unwrap().len_utf8();
                    part = part[first_len..].trim().to_string();
                } else if part.to_ascii_uppercase().starts_with("NOT ") {
                    negated = !negated;
                    part = part[4..].trim().to_string();
                } else {
                    break;
                }
            }
            if !is_variable(&part) {
                return Err(format!("bad variable '{}' in clause '{}'", part, chunk));
            }
            if negated {
                literals.push(format!("~{}", part));
            } else {
                literals.push(part.clone());
            }
        }
        if literals.len() != 1 && literals.len() != 2 {
            return Err(format!("a 2-CNF clause has one or two literals: '{}'", chunk));
        }
        clauses.push(literals);
    }
    Ok(clauses)
}

/// Iterative Tarjan over node ids 0..adj.len(). Returns the component number of every node; components are
/// numbered in the order they are completed, which is a REVERSE topological order of the condensation (a
/// component with no way out is numbered first). `nodes` gives the order in which roots are tried.
fn strongly_connected_components(adj: &Vec<Vec<usize>>, nodes: &Vec<usize>) -> Vec<usize> {
    let n = adj.len();
    let unvisited = usize::MAX;
    let mut index: Vec<usize> = vec![unvisited; n];
    let mut low: Vec<usize> = vec![0; n];
    let mut component: Vec<usize> = vec![unvisited; n];
    let mut on_stack: Vec<bool> = vec![false; n];
    let mut stack: Vec<usize> = Vec::new();
    let mut counter = 0usize;
    let mut components = 0usize;
    for &root in nodes.iter() {
        if index[root] != unvisited {
            continue;
        }
        index[root] = counter;
        low[root] = counter;
        counter += 1;
        stack.push(root);
        on_stack[root] = true;
        // explicit call stack of (node, position of the next neighbour to look at)
        let mut work: Vec<(usize, usize)> = Vec::new();
        work.push((root, 0));
        while !work.is_empty() {
            let top = work.len() - 1;
            let node = work[top].0;
            let mut descended = false;
            while work[top].1 < adj[node].len() {
                let next = adj[node][work[top].1];
                work[top].1 += 1;
                if index[next] == unvisited {
                    index[next] = counter;
                    low[next] = counter;
                    counter += 1;
                    stack.push(next);
                    on_stack[next] = true;
                    work.push((next, 0));
                    descended = true;
                    break;
                }
                if on_stack[next] && index[next] < low[node] {
                    low[node] = index[next];
                }
            }
            if descended {
                continue;
            }
            work.pop();
            if let Some(&(parent, _)) = work.last() {
                if low[node] < low[parent] {
                    low[parent] = low[node];
                }
            }
            if low[node] == index[node] {
                loop {
                    let member = stack.pop().unwrap();
                    on_stack[member] = false;
                    component[member] = components;
                    if member == node {
                        break;
                    }
                }
                components += 1;
            }
        }
    }
    component
}

fn variable_name(literal: &str) -> String {
    literal.trim_start_matches('~').to_string()
}

/// Solves a 2-CNF formula in linear time with the implication graph. A clause (x OR y) says "if x is false
/// then y must be true" and "if y is false then x must be true": add the edges ~x -> y and ~y -> x. (A
/// one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is forced forward.
///
/// - If some variable x and its negation ~x lie in the SAME strongly connected component, then x implies ~x
///   and ~x implies x: no assignment works, so the formula is unsatisfiable (return Ok(None)).
/// - Otherwise an assignment exists, and one is read off the components: set x true when its component is
///   completed before ~x's in Tarjan's order, i.e. when x lies later in topological order (nearer the
///   sinks). Truth then only ever flows from true to true literals, so no clause can be left with both
///   literals false.
///
/// `clauses` is a list of one or two literals each, where a literal is a variable name or "~name" for its
/// negation (see `parse_formula` to read the prompt's text form); other clause sizes give an Err. Returns a
/// map {variable to bool} covering every variable in the formula, or Ok(None) if it cannot be satisfied.
///
/// Time Complexity: O(V + C) for V variables and C clauses
/// Space Complexity: O(V + C)
pub fn solve_2sat(clauses: &[Vec<String>]) -> Result<Option<BTreeMap<String, bool>>, String> {
    // node ids: variable number v has the positive literal 2v and the negated literal 2v + 1
    let mut variables: Vec<String> = Vec::new();
    let mut var_index: HashMap<String, usize> = HashMap::new();
    let mut edges: Vec<(usize, usize)> = Vec::new();
    for clause in clauses.iter() {
        if clause.len() != 1 && clause.len() != 2 {
            return Err("a 2-CNF clause has one or two literals".to_string());
        }
        for literal in clause.iter() {
            let name = variable_name(literal);
            if !var_index.contains_key(&name) {
                var_index.insert(name.clone(), variables.len());
                variables.push(name);
            }
        }
        let first = literal_node(&var_index, &clause[0]);
        let second = literal_node(&var_index, &clause[clause.len() - 1]);
        edges.push((first ^ 1, second)); // ~first -> second
        edges.push((second ^ 1, first)); // ~second -> first
    }

    let node_count = variables.len() * 2;
    let mut adj: Vec<Vec<usize>> = vec![Vec::new(); node_count];
    for (from, to) in edges.iter() {
        adj[*from].push(*to);
    }
    let mut nodes: Vec<usize> = Vec::new();
    for v in 0..variables.len() {
        nodes.push(2 * v);
        nodes.push(2 * v + 1);
    }
    let component = strongly_connected_components(&adj, &nodes);
    let mut assignment: BTreeMap<String, bool> = BTreeMap::new();
    for v in 0..variables.len() {
        let positive = component[2 * v];
        let negative = component[2 * v + 1];
        if positive == negative {
            return Ok(None);
        }
        assignment.insert(variables[v].clone(), positive < negative);
    }
    Ok(Some(assignment))
}

fn literal_node(var_index: &HashMap<String, usize>, literal: &str) -> usize {
    let name = variable_name(literal);
    let v: usize = *var_index.get(&name).unwrap();
    if literal.starts_with('~') {
        2 * v + 1
    } else {
        2 * v
    }
}

/// True if every clause has at least one true literal under `assignment`.
pub fn satisfies(clauses: &[Vec<String>], assignment: &BTreeMap<String, bool>) -> bool {
    for clause in clauses.iter() {
        let mut any = false;
        for literal in clause.iter() {
            let value: bool = if literal.starts_with('~') {
                !*assignment.get(&literal[1..]).unwrap_or(&false)
            } else {
                *assignment.get(literal.as_str()).unwrap_or(&false)
            };
            if value {
                any = true;
                break;
            }
        }
        if !any {
            return false;
        }
    }
    true
}

/// Independent oracle: try every assignment of the variables.
pub fn is_satisfiable_by_brute_force(clauses: &[Vec<String>]) -> bool {
    let mut sorted: BTreeSet<String> = BTreeSet::new();
    for clause in clauses.iter() {
        for literal in clause.iter() {
            sorted.insert(variable_name(literal));
        }
    }
    let names: Vec<String> = sorted.iter().cloned().collect();
    let total: u64 = 1u64 << names.len();
    let mut bits: u64 = 0;
    while bits < total {
        let mut assignment: BTreeMap<String, bool> = BTreeMap::new();
        for i in 0..names.len() {
            assignment.insert(names[i].clone(), ((bits >> i) & 1) == 1);
        }
        if satisfies(clauses, &assignment) {
            return true;
        }
        bits += 1;
    }
    false
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }
    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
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

/// Builds clauses from rows of literals.
fn cl(rows: Vec<Vec<&str>>) -> Vec<Vec<String>> {
    let mut out: Vec<Vec<String>> = Vec::new();
    for row in rows.iter() {
        let mut clause: Vec<String> = Vec::new();
        for lit in row.iter() {
            clause.push(lit.to_string());
        }
        out.push(clause);
    }
    out
}

fn same_clauses(actual: &Result<Vec<Vec<String>>, String>, expected: &Vec<Vec<String>>) -> bool {
    match actual {
        Ok(a) => a == expected,
        Err(_) => false,
    }
}

fn show(clauses: &Result<Vec<Vec<String>>, String>) -> String {
    match clauses {
        Ok(c) => format!("{:?}", c),
        Err(e) => format!("Err({})", e),
    }
}

fn solve(clauses: &[Vec<String>]) -> Option<BTreeMap<String, bool>> {
    solve_2sat(clauses).unwrap_or(None)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let n = NOT_SIGN;
    let formula = format!("({}c OR b) AND (b OR c) AND ({}b OR c) AND ({}c OR {}a)", n, n, n, n);
    let parsed_formula = parse_formula(&formula);
    t.check(
        1,
        same_clauses(
            &parsed_formula,
            &cl(vec![vec!["~c", "b"], vec!["b", "c"], vec!["~b", "c"], vec!["~c", "~a"]]),
        ),
        &format!("the prompt's formula parses into its four clauses | Got: {}", show(&parsed_formula)),
    );

    let clauses: Vec<Vec<String>> = parsed_formula.unwrap_or_else(|_| Vec::new());
    let result = solve(&clauses);
    let mut prompt_solution: BTreeMap<String, bool> = BTreeMap::new();
    prompt_solution.insert("c".to_string(), true);
    prompt_solution.insert("b".to_string(), true);
    prompt_solution.insert("a".to_string(), false);
    t.check(
        2,
        result == Some(prompt_solution),
        &format!("prompt example: the only solution is a = False, b = True, c = True | Got: {:?}", result),
    );

    let texts: Vec<String> = vec![
        format!("(a OR a) AND ({}a OR {}a)", n, n), // x and not x
        format!("(a OR b) AND ({}a OR b) AND (a OR {}b) AND ({}a OR {}b)", n, n, n, n),
        "(a OR b)".to_string(),
        format!("({}a OR b) AND ({}b OR c) AND ({}c OR {}a)", n, n, n, n),
        format!("(a OR b) AND ({}a OR c) AND ({}b OR c) AND ({}c OR {}a)", n, n, n, n),
        format!("({}x OR y) AND ({}y OR z) AND ({}z OR {}x) AND (x OR x)", n, n, n, n),
        format!("(a) AND ({}a OR b) AND ({}b OR c)", n, n),
    ];
    let satisfiable_expected: [bool; 7] = [false, false, true, true, true, false, true];
    let mut test_number: u32 = 2;
    for i in 0..texts.len() {
        test_number += 1;
        let parsed: Vec<Vec<String>> = parse_formula(&texts[i]).unwrap_or_else(|_| Vec::new());
        let solved = solve(&parsed);
        let ok = solved.is_none() == !satisfiable_expected[i]
            && (solved.is_none() || satisfies(&parsed, solved.as_ref().unwrap()))
            && satisfiable_expected[i] == is_satisfiable_by_brute_force(&parsed);
        let shown: String = match &solved {
            None => "False".to_string(),
            Some(m) => format!("{:?}", m),
        };
        t.check(
            test_number,
            ok,
            &format!("{} | Satisfiable: {}, Got: {}", texts[i], satisfiable_expected[i], shown),
        );
    }

    test_number += 1;
    let no_clauses: Vec<Vec<String>> = Vec::new();
    let empty = solve(&no_clauses);
    t.check(
        test_number,
        match &empty {
            Some(m) => m.is_empty(),
            None => false,
        },
        "an empty formula is trivially satisfied by the empty assignment",
    );

    test_number += 1;
    let parser_ok = same_clauses(
        &parse_formula("(NOT a OR !b) AND (~c or d)"),
        &cl(vec![vec!["~a", "~b"], vec!["~c", "d"]]),
    ) && same_clauses(
        &parse_formula(&format!("({}{}a OR b)", n, n)),
        &cl(vec![vec!["a", "b"]]),
    );
    t.check(
        test_number,
        parser_ok,
        "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)",
    );

    test_number += 1;
    let mut accepted: Vec<String> = Vec::new();
    let bad_texts: [&str; 6] = ["", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"];
    for bad_text in bad_texts.iter() {
        if parse_formula(bad_text).is_ok() {
            accepted.push(bad_text.to_string());
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!(
            "malformed formulas (3-literal clause, empty parts, bad names) are rejected with Err | Accepted: {:?}",
            accepted
        ),
    );

    test_number += 1;
    let mut rng = Rng::new(141);
    let mut bad = 0;
    let mut sat_count = 0;
    let mut unsat_count = 0;
    let signs: [&str; 2] = ["", "~"];
    let sizes: [usize; 4] = [1, 2, 2, 2];
    for _round in 0..3000 {
        let vars = 1 + rng.next_int(6);
        let mut clause_list: Vec<Vec<String>> = Vec::new();
        let count = rng.next_int(13);
        for _c in 0..count {
            let size = sizes[rng.next_int(sizes.len())];
            let mut literals: Vec<String> = Vec::new();
            for _k in 0..size {
                let sign = signs[rng.next_int(2)];
                let var = rng.next_int(vars);
                literals.push(format!("{}v{}", sign, var));
            }
            clause_list.push(literals);
        }
        let solved = solve(&clause_list);
        let expected = is_satisfiable_by_brute_force(&clause_list);
        if expected {
            sat_count += 1;
        } else {
            unsat_count += 1;
        }
        let returned_ok = match &solved {
            None => true,
            Some(m) => satisfies(&clause_list, m),
        };
        if solved.is_some() != expected || !returned_ok {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0 && sat_count > 300 && unsat_count > 300,
        &format!(
            "3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment returned really satisfies the formula ({} satisfiable, {} not) | Bad: {}",
            sat_count, unsat_count, bad
        ),
    );

    test_number += 1;
    let steps: usize = 50_000;
    let mut chain: Vec<Vec<String>> = Vec::new(); // x0 -> x1 -> ... -> x50000
    for i in 0..steps {
        chain.push(vec![format!("~x{}", i), format!("x{}", i + 1)]);
    }
    let mut forced: Vec<Vec<String>> = chain.clone();
    forced.push(vec!["x0".to_string()]);
    let forced_result = solve(&forced);
    let mut contradictory: Vec<Vec<String>> = forced.clone();
    contradictory.push(vec![format!("~x{}", steps)]);
    let contradiction = solve(&contradictory);
    let mut all_true = forced_result.is_some();
    if let Some(m) = &forced_result {
        for i in 0..=steps {
            if all_true {
                all_true = m.get(&format!("x{}", i)) == Some(&true);
            }
        }
    }
    t.check(
        test_number,
        all_true && contradiction.is_none(),
        "a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' makes it unsatisfiable",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
