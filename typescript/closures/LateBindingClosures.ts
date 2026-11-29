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
 * (The snippets above are Python. TypeScript's `let` gives every loop iteration its own binding, so the Python
 * behaviour is reproduced below with a shared mutable holder: buggyFunctions() and
 * makeFunctionsBuggy(). The fixes use a per-iteration copy, a factory function, or a partial application.)
 */

export {};

/**
 * Prints 9 ten times, not 0 through 9. Each closure doesn't capture the *value* of `i` at the time it
 * was created -- it captures the *variable* (here a one-element array standing in for Python's loop
 * variable). Python closures are late-binding: the variable is looked up at call time, not definition
 * time. By the time any closure is actually called, the loop has finished and the variable is stuck at
 * its final value, 9.
 */
function buggyFunctions(): Array<() => number> {
  const functions: Array<() => number> = [];
  const i = [0]; // the single shared variable every closure sees
  for (let n = 0; n < 10; n++) {
    i[0] = n;
    functions.push(() => i[0]);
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
function fixedFunctions(): Array<() => number> {
  const functions: Array<() => number> = [];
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
function makeFunctionsBuggy(): Array<() => void> {
  const flist: Array<() => void> = [];
  const i = [0]; // shared variable, as in Python's make_functions scope
  for (const value of [1, 2, 3]) {
    i[0] = value;
    flist.push(() => console.log(i[0]));
  }
  return flist;
}

/** Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument). */
function makeFunctionsFixedDefaultArg(): Array<() => void> {
  const flist: Array<() => void> = [];
  for (const i of [1, 2, 3]) {
    const copy = i;
    flist.push(() => console.log(copy));
  }
  return flist;
}

/** Fix 2: build each closure in its own function call, so every one gets its own `value` variable. */
function makeFunctionsFixedFactory(): Array<() => void> {
  const result: Array<() => void> = [];
  for (const i of [1, 2, 3]) {
    result.push(makePrinter(i));
  }
  return result;
}

function makePrinter(value: number): () => void {
  return () => console.log(value);
}

/** Fix 3: partial application stores the argument value immediately (Python: functools.partial). */
function makeFunctionsFixedPartial(): Array<() => void> {
  const result: Array<() => void> = [];
  for (const i of [1, 2, 3]) {
    // a lambda, not console.log directly, so the call goes through the (possibly captured) console.log at call time
    result.push(partial((x: number) => console.log(x), i));
  }
  return result;
}

function partial<T>(fn: (arg: T) => void, argument: T): () => void {
  return () => fn(argument);
}

/** What calling every function in turn writes to stdout, as a list of tokens. */
function printed(functions: Array<() => void>): string[] {
  const original = console.log;
  let buffer = "";
  console.log = (...args: unknown[]): void => {
    buffer += args.map((a) => String(a)).join(" ") + "\n";
  };
  try {
    for (const f of functions) {
      f();
    }
  } finally {
    console.log = original;
  }
  const text = buffer.trim();
  return text === "" ? [] : text.split(/\s+/);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  const buggyResults: number[] = [];
  for (const f of buggyFunctions()) {
    buggyResults.push(f());
  }
  const expectedBuggy: number[] = new Array<number>(10).fill(9);
  check(1, sameList(buggyResults, expectedBuggy),
    `Buggy version prints all 9s | Expected: ${fmt(expectedBuggy)}, Got: ${fmt(buggyResults)}`);

  const fixedResults: number[] = [];
  for (const f of fixedFunctions()) {
    fixedResults.push(f());
  }
  const expectedFixed = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  check(2, sameList(fixedResults, expectedFixed),
    `Fixed version prints 0-9 | Expected: ${fmt(expectedFixed)}, Got: ${fmt(fixedResults)}`);

  const printedBuggy = printed(makeFunctionsBuggy());
  check(3, sameList(printedBuggy, ["3", "3", "3"]),
    `p188 snippet prints 3 3 3, not 1 2 3 | Got: ${fmt(printedBuggy)}`);

  const fixes = new Map<string, Array<() => void>>();
  fixes.set("default argument (per-iteration copy)", makeFunctionsFixedDefaultArg());
  fixes.set("factory function", makeFunctionsFixedFactory());
  fixes.set("partial application", makeFunctionsFixedPartial());
  const results = new Map<string, string[]>();
  let ok = true;
  for (const [name, functions] of fixes) {
    const output = printed(functions);
    results.set(name, output);
    ok = ok && sameList(output, ["1", "2", "3"]);
  }
  const resultsText = `{${[...results].map(([k, v]) => `${k}=${fmt(v)}`).join(", ")}}`;
  check(4, ok, `all three fixes print 1 2 3 | Got: ${resultsText}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
