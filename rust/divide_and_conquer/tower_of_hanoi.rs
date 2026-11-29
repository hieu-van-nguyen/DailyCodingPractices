// The Tower of Hanoi is a puzzle game with three rods and n disks, each a
// different size.
//
// All the disks start off on the first rod in a stack. They are ordered by
// size, with the largest disk on the bottom and the smallest one at the
// top.
//
// The goal of this puzzle is to move all the disks from the first rod to
// the last rod while following these rules:
//
// - You can only move one disk at a time.
// - A move consists of taking the uppermost disk from one of the stacks
//   and placing it on top of another stack.
// - You cannot place a larger disk on top of a smaller disk.
//
// Write a function that prints out all the steps necessary to complete the
// Tower of Hanoi. You should assume that the rods are numbered, with the
// first rod being 1, the second (auxiliary) rod being 2, and the last
// (goal) rod being 3.
//
// For example, with n = 3, we can do this in 7 moves:
//
// Move 1 to 3
// Move 1 to 2
// Move 3 to 2
// Move 1 to 3
// Move 2 to 1
// Move 2 to 3
// Move 1 to 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Moves n disks from rod 1 to rod 3 using rod 2 as the auxiliary rod; each move is (from_rod, to_rod).
pub fn hanoi_moves(n: i32) -> Result<Vec<(i32, i32)>, String> {
    hanoi_moves_with_rods(n, 1, 2, 3)
}

/// Divide and conquer: to move n disks from source to target, first move the top n - 1 disks out of the way
/// onto the auxiliary rod, move the largest disk straight to the target, then move the n - 1 disks from the
/// auxiliary rod onto the target. Each level makes two recursive calls, so the total is 2^n - 1 moves, which
/// is the proven minimum.
///
/// Returns the moves as (from_rod, to_rod) pairs. Returns Err if n is negative.
/// The move list holds 2^n - 1 entries, so n is limited by memory (n up to about 25 is comfortable).
///
/// Time Complexity: O(2^n)
/// Space Complexity: O(n) recursion depth (plus the output)
pub fn hanoi_moves_with_rods(n: i32, source: i32, auxiliary: i32, target: i32) -> Result<Vec<(i32, i32)>, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    let mut moves: Vec<(i32, i32)> = Vec::new();
    collect(n, source, auxiliary, target, &mut moves);
    Ok(moves)
}

fn collect(n: i32, source: i32, auxiliary: i32, target: i32, moves: &mut Vec<(i32, i32)>) {
    if n == 0 {
        return;
    }
    collect(n - 1, source, target, auxiliary, moves);
    moves.push((source, target));
    collect(n - 1, auxiliary, source, target, moves);
}

/// The text printed by `print_hanoi`: one line "Move X to Y\n" per step.
pub fn hanoi_text(n: i32) -> String {
    let mut out = String::new();
    if let Ok(moves) = hanoi_moves(n) {
        for m in moves.iter() {
            out.push_str(&format!("Move {} to {}\n", m.0, m.1));
        }
    }
    out
}

/// Prints one line "Move X to Y" per step to standard output.
pub fn print_hanoi(n: i32) {
    print!("{}", hanoi_text(n));
}

/// Independent check: replay the moves on real stacks (rods 1..3, disks 1..n with the largest at the bottom)
/// and verify every rule, ending with all disks on rod 3.
pub fn is_valid_solution(n: i32, moves: &[(i32, i32)]) -> bool {
    // Index 0 is unused so rods are addressed 1..=3; the top of a stack is the last element.
    let mut rods: Vec<Vec<i32>> = vec![Vec::new(), Vec::new(), Vec::new(), Vec::new()];
    for disk in (1..=n).rev() {
        rods[1].push(disk);
    }
    for m in moves.iter() {
        if m.0 < 1 || m.0 > 3 || m.1 < 1 || m.1 > 3 {
            return false;
        }
        let from: usize = m.0 as usize;
        let to: usize = m.1 as usize;
        if rods[from].is_empty() {
            return false;
        }
        let disk: i32 = *rods[from].last().unwrap();
        if let Some(&top) = rods[to].last() {
            if top < disk {
                return false;
            }
        }
        let moved: i32 = rods[from].pop().unwrap();
        rods[to].push(moved);
    }
    if !rods[1].is_empty() || !rods[2].is_empty() || (rods[3].len() as i64) != (n as i64) {
        return false;
    }
    let mut expected_top: i32 = 1;
    for &disk in rods[3].iter().rev() {
        // iteration goes from the top of the stack downwards
        if disk != expected_top {
            return false;
        }
        expected_top += 1;
    }
    true
}

fn show(moves: &[(i32, i32)]) -> String {
    let mut s = String::from("[");
    for i in 0..moves.len() {
        if i > 0 {
            s.push_str(", ");
        }
        s.push_str(&format!("({}, {})", moves[i].0, moves[i].1));
    }
    s.push(']');
    s
}

fn same_moves(actual: &[(i32, i32)], expected: &[(i32, i32)]) -> bool {
    if actual.len() != expected.len() {
        return false;
    }
    for i in 0..expected.len() {
        if actual[i].0 != expected[i].0 || actual[i].1 != expected[i].1 {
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

fn main() {
    let mut t = Tester { failures: 0 };

    let expected3: Vec<(i32, i32)> = vec![(1, 3), (1, 2), (3, 2), (1, 3), (2, 1), (2, 3), (1, 3)];
    let mut result: Vec<(i32, i32)> = hanoi_moves(3).unwrap();
    t.check(1, same_moves(&result, &expected3), &format!("n=3 matches the prompt | Got: {}", show(&result)));

    result = hanoi_moves(1).unwrap();
    t.check(
        2,
        same_moves(&result, &[(1, 3)]),
        &format!("n=1 | Expected: [(1, 3)], Got: {}", show(&result)),
    );

    result = hanoi_moves(0).unwrap();
    t.check(3, result.is_empty(), &format!("n=0 | Expected: [], Got: {}", show(&result)));

    let count: usize = hanoi_moves(10).unwrap().len();
    t.check(4, count == 1023, &format!("n=10 needs 2^10 - 1 moves | Expected: 1023, Got: {}", count));

    // Java captures System.out; here the text that print_hanoi writes is built by hanoi_text and compared.
    let printed: String = hanoi_text(3);
    let expected_text: &str =
        "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n";
    t.check(
        5,
        printed == expected_text,
        &format!("printed output matches the prompt | Got: {}", printed.replace("\n", "\\n")),
    );

    let valid: bool = is_valid_solution(5, &hanoi_moves(5).unwrap());
    t.check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3");

    let mut counts_ok: bool = true;
    for i in 1..9 {
        let expected_len: usize = (1usize << i) - 1;
        if hanoi_moves(i).unwrap().len() != expected_len {
            counts_ok = false;
        }
    }
    t.check(7, counts_ok, "move count is 2^n - 1 for n = 1..8");

    let threw: bool = hanoi_moves(-1).is_err();
    t.check(8, threw, "n=-1 raises an error (IllegalArgumentException in Java)");

    // Java-only: the rods can be renamed; the replay oracle also rejects a corrupted solution.
    let renamed: Vec<(i32, i32)> = hanoi_moves_with_rods(2, 3, 2, 1).unwrap();
    let renamed_ok: bool = same_moves(&renamed, &[(3, 2), (3, 1), (2, 1)]);
    let mut broken: Vec<(i32, i32)> = hanoi_moves(3).unwrap();
    let first: (i32, i32) = broken[0];
    broken[0] = (first.1, first.0); // moves from the empty rod 3
    t.check(
        9,
        renamed_ok && !is_valid_solution(3, &broken) && !is_valid_solution(3, &hanoi_moves(2).unwrap()),
        "custom rod numbering works and the replay check rejects corrupted or incomplete solutions",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
