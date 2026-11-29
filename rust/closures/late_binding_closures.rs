// This problem was asked by Dropbox.
//
// What does the below code snippet print out? How can we fix the anonymous
// functions to behave as we'd expect?
//
// functions = []
// for i in range(10):
//     functions.append(lambda: i)
//
// for f in functions:
//     print(f())
//
// This problem was asked by Google.
//
// What will this code print out?
//
// def make_functions():
//     flist = []
//
//     for i in [1, 2, 3]:
//         def print_i():
//             print(i)
//         flist.append(print_i)
//
//     return flist
//
// functions = make_functions()
// for f in functions:
//     f()
//
// How can we make it print out what we apparently want?
//
// (The snippets above are Python. Rust refuses to compile a closure that borrows a loop variable that is
// mutated while the closure lives, so the Python behaviour is reproduced below with a shared mutable cell
// (Rc<Cell<i32>>): buggy_functions() and make_functions_buggy(). The fixes use a per-iteration copy, a factory
// function, or a partial application.)
//
// Adaptation: Java swapped System.out to capture what the functions print. Rust cannot redirect stdout, so the
// printing functions write to an injected output buffer instead (the `Out` type) and `printed` reads it back.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::{Cell, RefCell};
use std::rc::Rc;

/// A zero-argument function returning an int (Java Supplier<Integer>).
pub type Supplier = Box<dyn Fn() -> i32>;
/// A zero-argument function that prints (Java Runnable).
pub type Runnable = Box<dyn Fn()>;
/// The injected "stdout": everything the printers write ends up here.
pub type Out = Rc<RefCell<String>>;

fn println_to(out: &Out, value: i32) {
    out.borrow_mut().push_str(&format!("{}\n", value));
}

/// Prints 9 ten times, not 0 through 9. Each closure doesn't capture the *value* of `i` at the time it
/// was created -- it captures the *variable* (here a shared Rc<Cell<i32>> standing in for Python's loop
/// variable). Python closures are late-binding: the variable is looked up at call time, not definition time.
/// By the time any closure is actually called, the loop has finished and the variable is stuck at its final
/// value, 9.
pub fn buggy_functions() -> Vec<Supplier> {
    let mut functions: Vec<Supplier> = Vec::new();
    let i: Rc<Cell<i32>> = Rc::new(Cell::new(0)); // the single shared variable every closure sees
    for n in 0..10 {
        i.set(n);
        let shared: Rc<Cell<i32>> = Rc::clone(&i);
        functions.push(Box::new(move || shared.get()));
    }
    functions
}

/// Fix: force early binding by capturing the current value of `i` in a fresh per-iteration copy (the
/// equivalent of Python's default-argument trick `lambda i=i: i`). The copy is a new variable on every
/// iteration, so each closure keeps its own value.
///
/// Time Complexity: O(1) per call
/// Space Complexity: O(1) per closure
pub fn fixed_functions() -> Vec<Supplier> {
    let mut functions: Vec<Supplier> = Vec::new();
    for i in 0..10 {
        let copy: i32 = i;
        functions.push(Box::new(move || copy));
    }
    functions
}

/// Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the loop is the same trap as
/// the one above. Each printer closes over the shared *variable* i, and by the time the functions are called
/// the loop has ended with i == 3.
pub fn make_functions_buggy(out: &Out) -> Vec<Runnable> {
    let mut flist: Vec<Runnable> = Vec::new();
    let i: Rc<Cell<i32>> = Rc::new(Cell::new(0)); // shared variable, as in Python's make_functions scope
    for value in [1, 2, 3] {
        i.set(value);
        let shared: Rc<Cell<i32>> = Rc::clone(&i);
        let sink: Out = Rc::clone(out);
        flist.push(Box::new(move || println_to(&sink, shared.get())));
    }
    flist
}

/// Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument).
pub fn make_functions_fixed_default_arg(out: &Out) -> Vec<Runnable> {
    let mut flist: Vec<Runnable> = Vec::new();
    for i in [1, 2, 3] {
        let copy: i32 = i;
        let sink: Out = Rc::clone(out);
        flist.push(Box::new(move || println_to(&sink, copy)));
    }
    flist
}

/// Fix 2: build each closure in its own function call, so every one gets its own `value` variable.
pub fn make_functions_fixed_factory(out: &Out) -> Vec<Runnable> {
    let mut result: Vec<Runnable> = Vec::new();
    for i in [1, 2, 3] {
        result.push(make_printer(i, Rc::clone(out)));
    }
    result
}

fn make_printer(value: i32, out: Out) -> Runnable {
    Box::new(move || println_to(&out, value))
}

/// Fix 3: partial application stores the argument value immediately (Python: functools.partial).
pub fn make_functions_fixed_partial(out: &Out) -> Vec<Runnable> {
    let mut result: Vec<Runnable> = Vec::new();
    for i in [1, 2, 3] {
        let sink: Out = Rc::clone(out);
        let printer: Rc<dyn Fn(i32)> = Rc::new(move |x: i32| println_to(&sink, x));
        result.push(partial(printer, i));
    }
    result
}

fn partial<T: Clone + 'static>(function: Rc<dyn Fn(T)>, argument: T) -> Runnable {
    Box::new(move || (*function)(argument.clone()))
}

/// What calling every function in turn writes to the output buffer, as a list of tokens.
fn printed(make: fn(&Out) -> Vec<Runnable>) -> Vec<String> {
    let out: Out = Rc::new(RefCell::new(String::new()));
    let functions: Vec<Runnable> = make(&out);
    for f in functions.iter() {
        f();
    }
    let text: String = out.borrow().trim().to_string();
    let mut tokens: Vec<String> = Vec::new();
    for token in text.split_whitespace() {
        tokens.push(token.to_string());
    }
    tokens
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

    let mut buggy_results: Vec<i32> = Vec::new();
    for f in buggy_functions().iter() {
        buggy_results.push(f());
    }
    let expected_buggy: Vec<i32> = vec![9; 10];
    t.check(
        1,
        buggy_results == expected_buggy,
        &format!("Buggy version prints all 9s | Expected: {:?}, Got: {:?}", expected_buggy, buggy_results),
    );

    let mut fixed_results: Vec<i32> = Vec::new();
    for f in fixed_functions().iter() {
        fixed_results.push(f());
    }
    let expected_fixed: Vec<i32> = vec![0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    t.check(
        2,
        fixed_results == expected_fixed,
        &format!("Fixed version prints 0-9 | Expected: {:?}, Got: {:?}", expected_fixed, fixed_results),
    );

    let printed_buggy: Vec<String> = printed(make_functions_buggy);
    let expected_printed: Vec<String> = vec!["3".to_string(), "3".to_string(), "3".to_string()];
    t.check(
        3,
        printed_buggy == expected_printed,
        &format!("p188 snippet prints 3 3 3, not 1 2 3 | Got: {:?}", printed_buggy),
    );

    let expected_fix: Vec<String> = vec!["1".to_string(), "2".to_string(), "3".to_string()];
    let mut results: Vec<(String, Vec<String>)> = Vec::new();
    results.push((
        "default argument (per-iteration copy)".to_string(),
        printed(make_functions_fixed_default_arg),
    ));
    results.push(("factory function".to_string(), printed(make_functions_fixed_factory)));
    results.push(("partial application".to_string(), printed(make_functions_fixed_partial)));
    let mut ok = true;
    for entry in results.iter() {
        ok = ok && entry.1 == expected_fix;
    }
    t.check(4, ok, &format!("all three fixes print 1 2 3 | Got: {:?}", results));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
