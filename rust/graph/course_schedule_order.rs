// This problem was asked by Airbnb.
//
// We're given a hashmap associating each courseId key with a list of
// courseIds values, which represents that the prerequisites of courseId
// are courseIds. Return a sorted ordering of courses such that we can
// finish all courses.
//
// Return None if there is no such ordering.
//
// For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
// 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
//
// (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
// to 'CSC300' here to match the actual course id used in the input.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, VecDeque};
use std::hash::Hash;

/// Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
/// remaining prerequisites can be taken first; taking a course lets every course that depended on it move
/// one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
/// none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
/// and no valid order is possible (Ok(None) is returned).
///
/// A prerequisite that is not itself a course (key) returns Err (Java: NoSuchElementException; the Python
/// version raises KeyError). The input is an ordered list of (course, prerequisites) rows, and courses are
/// processed in that order, so the result is deterministic (like a Java LinkedHashMap).
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn find_order<C: Clone + Eq + Hash>(prerequisites: &[(C, Vec<C>)]) -> Result<Option<Vec<C>>, String> {
    let n = prerequisites.len();
    let mut index: HashMap<C, usize> = HashMap::new();
    let mut in_degree: Vec<i32> = Vec::new();
    let mut dependents: Vec<Vec<usize>> = Vec::new();
    for (i, entry) in prerequisites.iter().enumerate() {
        index.insert(entry.0.clone(), i);
        in_degree.push(entry.1.len() as i32);
        dependents.push(Vec::new());
    }
    for (i, entry) in prerequisites.iter().enumerate() {
        for prereq in entry.1.iter() {
            let p: usize = match index.get(prereq) {
                Some(&p) => p,
                None => return Err("unknown prerequisite".to_string()),
            };
            dependents[p].push(i);
        }
    }

    let mut queue: VecDeque<usize> = VecDeque::new();
    for i in 0..n {
        if in_degree[i] == 0 {
            queue.push_back(i);
        }
    }
    let mut order: Vec<usize> = Vec::new();

    while let Some(course) = queue.pop_front() {
        order.push(course);
        for &dependent in dependents[course].iter() {
            in_degree[dependent] -= 1;
            if in_degree[dependent] == 0 {
                queue.push_back(dependent);
            }
        }
    }

    if order.len() != n {
        return Ok(None);
    }
    let mut result: Vec<C> = Vec::with_capacity(n);
    for &i in order.iter() {
        result.push(prerequisites[i].0.clone());
    }
    Ok(Some(result))
}

/// A valid order just needs every prerequisite to appear before its course. None (no order) is never valid.
pub fn is_valid_order<C: Clone + Eq + Hash>(order: Option<&[C]>, prerequisites: &[(C, Vec<C>)]) -> bool {
    let order_list: &[C] = match order {
        None => return false,
        Some(o) => o,
    };
    let mut position: HashMap<C, usize> = HashMap::new();
    for (i, course) in order_list.iter().enumerate() {
        position.insert(course.clone(), i);
    }
    for entry in prerequisites.iter() {
        for prereq in entry.1.iter() {
            let prereq_pos: usize = match position.get(prereq) {
                Some(&p) => p,
                None => return false,
            };
            let course_pos: usize = match position.get(&entry.0) {
                Some(&p) => p,
                None => return false,
            };
            if prereq_pos >= course_pos {
                return false;
            }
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

/// One (course, prerequisites) row.
fn course(name: &str, prereqs: &[&str]) -> (String, Vec<String>) {
    let mut list: Vec<String> = Vec::new();
    for p in prereqs.iter() {
        list.push(p.to_string());
    }
    (name.to_string(), list)
}

fn strings(items: &[&str]) -> Vec<String> {
    let mut list: Vec<String> = Vec::new();
    for p in items.iter() {
        list.push(p.to_string());
    }
    list
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prereqs1: Vec<(String, Vec<String>)> = vec![
        course("CSC300", &["CSC100", "CSC200"]),
        course("CSC200", &["CSC100"]),
        course("CSC100", &[]),
    ];
    let result1: Option<Vec<String>> = find_order(&prereqs1).unwrap_or(None);
    t.check(
        1,
        is_valid_order(result1.as_deref(), &prereqs1) && result1.as_ref().map(|v| v.len()) == Some(3),
        &format!("Prompt example | Got: {:?}", result1),
    );

    let prereqs2: Vec<(String, Vec<String>)> = vec![
        course("A", &["B"]),
        course("B", &["C"]),
        course("C", &["A"]),
    ];
    let result2: Option<Vec<String>> = find_order(&prereqs2).unwrap_or(Some(Vec::new()));
    t.check(2, result2.is_none(), &format!("Cycle detected | Expected: None, Got: {:?}", result2));

    let prereqs3: Vec<(String, Vec<String>)> = vec![course("X", &[]), course("Y", &[]), course("Z", &[])];
    let result3: Option<Vec<String>> = find_order(&prereqs3).unwrap_or(None);
    let mut sorted3: Option<Vec<String>> = result3.clone();
    if let Some(list) = sorted3.as_mut() {
        list.sort();
    }
    t.check(
        3,
        is_valid_order(result3.as_deref(), &prereqs3) && sorted3 == Some(strings(&["X", "Y", "Z"])),
        &format!("No prerequisites | Got: {:?}", result3),
    );

    let prereqs4: Vec<(String, Vec<String>)> = vec![course("A", &[])];
    let result4: Option<Vec<String>> = find_order(&prereqs4).unwrap_or(None);
    t.check(
        4,
        result4 == Some(strings(&["A"])),
        &format!("Single course | Expected: [A], Got: {:?}", result4),
    );

    let no_courses: Vec<(String, Vec<String>)> = Vec::new();
    let result5: Option<Vec<String>> = find_order(&no_courses).unwrap_or(None);
    t.check(
        5,
        result5.is_some() && result5.as_ref().map(|v| v.is_empty()) == Some(true),
        &format!("No courses | Expected: [], Got: {:?}", result5),
    );

    // Extra checks (ported from the Java ones).
    t.check(
        6,
        result1 == Some(strings(&["CSC100", "CSC200", "CSC300"])),
        &format!("Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: {:?}", result1),
    );

    let unknown: Vec<(String, Vec<String>)> = vec![course("A", &["B"])];
    let threw = find_order(&unknown).is_err();
    t.check(7, threw, "a prerequisite that is not a key of the map is an Err (Java NoSuchElementException)");

    let mut chain: Vec<(i32, Vec<i32>)> = Vec::new();
    for i in 0..100_000i32 {
        if i == 0 {
            chain.push((i, Vec::new()));
        } else {
            chain.push((i, vec![i - 1]));
        }
    }
    let chain_order: Option<Vec<i32>> = find_order(&chain).unwrap_or(None);
    t.check(
        8,
        chain_order.is_some()
            && is_valid_order(chain_order.as_deref(), &chain)
            && chain_order.as_ref().map(|v| v.len()) == Some(100_000),
        "a 100000-course prerequisite chain is ordered without recursion",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
