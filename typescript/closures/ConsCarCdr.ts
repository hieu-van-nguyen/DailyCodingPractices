/*
 * This problem was asked by Jane Street.
 *
 * cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
 * and last element of that pair. For example, car(cons(3, 4)) returns 3, and
 * cdr(cons(3, 4)) returns 4.
 *
 * Given this implementation of cons (in TypeScript, a pair is an object that takes a selector function f
 * and returns f(a, b)):
 *
 * function cons<A, B>(a: A, b: B): Pair<A, B> {
 *     return {
 *         apply<R>(f: (a: A, b: B) => R): R {
 *             return f(a, b);
 *         },
 *     };
 * }
 *
 * Implement car and cdr.
 */

export {};

/**
 * A Church-style pair: it holds no fields of its own, it only knows how to hand its two elements to a
 * selector function.
 */
interface Pair<A, B> {
  apply<R>(selector: (a: A, b: B) => R): R;
}

function cons<A, B>(a: A, b: B): Pair<A, B> {
  return {
    apply<R>(f: (a: A, b: B) => R): R {
      return f(a, b);
    },
  };
}

/**
 * A pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
 * returns the first argument recovers a.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function car<A, B>(pair: Pair<A, B>): A {
  return pair.apply<A>((a, _b) => a);
}

/**
 * Same idea as car, but the selector returns the second argument.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function cdr<A, B>(pair: Pair<A, B>): B {
  return pair.apply<B>((_a, b) => b);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function checkPair<A, B>(number: number, p: Pair<A, B>, expectedCar: A, expectedCdr: B): void {
  const gotCar = car(p);
  const gotCdr = cdr(p);
  check(
    number,
    Object.is(gotCar, expectedCar) && Object.is(gotCdr, expectedCdr),
    `Expected: car=${expectedCar}, cdr=${expectedCdr} | Got: car=${gotCar}, cdr=${gotCdr}`,
  );
}

function main(): void {
  checkPair(1, cons(3, 4), 3, 4);
  checkPair(2, cons("left", "right"), "left", "right");
  checkPair(3, cons(0, -1), 0, -1);
  checkPair(4, cons(null, 42), null, 42);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
