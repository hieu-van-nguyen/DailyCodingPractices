/*
 * This problem was asked by Dropbox.
 *
 * What does the below code snippet print out? How can we fix the anonymous
 * functions to behave as we'd expect?
 *
 * functions = []
 * for i in range(10):
 *     functions.append(lambda: i)
 *
 * for f in functions:
 *     print(f())
 *
 * This problem was asked by Google.
 *
 * What will this code print out?
 *
 * def make_functions():
 *     flist = []
 *
 *     for i in [1, 2, 3]:
 *         def print_i():
 *             print(i)
 *         flist.append(print_i)
 *
 *     return flist
 *
 * functions = make_functions()
 * for f in functions:
 *     f()
 *
 * How can we make it print out what we apparently want?
 *
 * (The snippets above are Python. JavaScript's `let` in a for loop already gives each iteration its own
 * variable, so the Python behaviour is reproduced below with a shared mutable variable declared outside
 * the loop: buggyFunctions() and makeFunctionsBuggy(). The fixes use a per-iteration copy, a factory
 * function, or a partial application.)
 */

"use strict";

/**
 * Prints 9 ten times, not 0 through 9. Each function doesn't capture the *value* of `i` at the time it
 * was created -- it captures the *variable* (one shared variable declared outside the loop, standing in
 * for Python's loop variable). Python closures are late-binding: the variable is looked up at call time,
 * not definition time. By the time any function is actually called, the loop has finished and the
 * variable is stuck at its final value, 9.
 */
function buggyFunctions() {
  const functions = [];
  let i = 0; // the single shared variable every closure sees
  for (let n = 0; n < 10; n++) {
    i = n;
    functions.push(() => i);
  }
  return functions;
}

/**
 * Fix: force early binding by capturing the current value of `i` in a fresh per-iteration copy (the
 * equivalent of Python's default-argument trick `lambda i=i: i`). The copy is a new variable on every
 * iteration, so each closure keeps its own value.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1) per closure
 */
function fixedFunctions() {
  const functions = [];
  for (let i = 0; i < 10; i++) {
    const copy = i;
    functions.push(() => copy);
  }
  return functions;
}

/**
 * Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the loop is the same trap as
 * the one above. Each printer closes over the shared *variable* i, and by the time the functions are called
 * the loop has ended with i == 3.
 */
function makeFunctionsBuggy() {
  const flist = [];
  let i = 0; // shared variable, as in Python's make_functions scope
  for (const value of [1, 2, 3]) {
    i = value;
    flist.push(() => console.log(i));
  }
  return flist;
}

/** Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument). */
function makeFunctionsFixedDefaultArg() {
  const flist = [];
  for (const i of [1, 2, 3]) {
    const copy = i;
    flist.push(() => console.log(copy));
  }
  return flist;
}

/** Fix 2: build each closure in its own function call, so every one gets its own `value` variable. */
function makeFunctionsFixedFactory() {
  const result = [];
  for (const i of [1, 2, 3]) {
    result.push(makePrinter(i));
  }
  return result;
}

function makePrinter(value) {
  return () => console.log(value);
}

/** Fix 3: partial application stores the argument value immediately (Python: functools.partial). */
function makeFunctionsFixedPartial() {
  const result = [];
  for (const i of [1, 2, 3]) {
    // a lambda, not console.log directly, so the temporary stdout capture in printed() still applies
    result.push(partial((x) => console.log(x), i));
  }
  return result;
}

function partial(fn, argument) {
  return () => fn(argument);
}

/** What calling every function in turn writes to stdout, as a list of tokens. */
function printed(functions) {
  const original = console.log;
  const lines = [];
  console.log = (...args) => lines.push(args.join(" "));
  try {
    for (const f of functions) {
      f();
    }
  } finally {
    console.log = original;
  }
  const text = lines.join("\n").trim();
  return text === "" ? [] : text.split(/\s+/);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  const buggyResults = buggyFunctions().map((f) => f());
  const expectedBuggy = new Array(10).fill(9);
  check(1, arraysEqual(buggyResults, expectedBuggy),
    `Buggy version prints all 9s | Expected: ${show(expectedBuggy)}, Got: ${show(buggyResults)}`);

  const fixedResults = fixedFunctions().map((f) => f());
  const expectedFixed = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  check(2, arraysEqual(fixedResults, expectedFixed),
    `Fixed version prints 0-9 | Expected: ${show(expectedFixed)}, Got: ${show(fixedResults)}`);

  const printedBuggy = printed(makeFunctionsBuggy());
  check(3, arraysEqual(printedBuggy, ["3", "3", "3"]),
    `p188 snippet prints 3 3 3, not 1 2 3 | Got: ${show(printedBuggy)}`);

  const fixes = new Map();
  fixes.set("default argument (per-iteration copy)", makeFunctionsFixedDefaultArg());
  fixes.set("factory function", makeFunctionsFixedFactory());
  fixes.set("partial application", makeFunctionsFixedPartial());
  const results = [];
  let ok = true;
  for (const [name, functions] of fixes) {
    const output = printed(functions);
    results.push(`${name}=${show(output)}`);
    ok = ok && arraysEqual(output, ["1", "2", "3"]);
  }
  check(4, ok, `all three fixes print 1 2 3 | Got: {${results.join(", ")}}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
