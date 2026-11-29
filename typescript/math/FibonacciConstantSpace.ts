/*
 * This problem was asked by Apple.
 *
 * Implement the function fib(n), which returns the nth number in the
 * Fibonacci sequence, using only O(1) space.
 */

export {};

/** Stands in for Java's IllegalArgumentException so tests can distinguish the exception type. */
class IllegalArgumentError extends Error {}

/**
 * Keep just the last two numbers and slide them forward, so memory use is two integers however large n is (no
 * list, no recursion stack, no memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
 * bigints because Fibonacci numbers outgrow a 64-bit long after fib(92).
 *
 * Time Complexity: O(n) additions
 * Space Complexity: O(1) (the numbers themselves grow, but only two are held)
 *
 * Throws IllegalArgumentError for negative n.
 */
function fib(n: number): bigint {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  let previous = 0n;
  let current = 1n;
  for (let i = 0; i < n; i++) {
    const next = previous + current;
    previous = current;
    current = next;
  }
  return previous;
}

/**
 * O(log n) steps, still O(1) extra space. Uses the identities
 * F(2k) = F(k) * (2 * F(k + 1) - F(k)) and F(2k + 1) = F(k)^2 + F(k + 1)^2
 * and walks the bits of n from the most significant down: the pair (F(k), F(k + 1)) is doubled for every bit,
 * then advanced by one when that bit is 1.
 *
 * Time Complexity: O(log n) multiplications
 * Space Complexity: O(1)
 *
 * Throws IllegalArgumentError for negative n.
 */
function fibFastDoubling(n: number): bigint {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  let a = 0n; // F(0)
  let b = 1n; // F(1)
  for (let bit = 31 - Math.clz32(n); bit >= 0; bit--) {
    const doubled = a * ((b << 1n) - a); // F(2k)
    const doubledPlusOne = a * a + b * b; // F(2k + 1)
    a = doubled;
    b = doubledPlusOne;
    if (((n >> bit) & 1) === 1) {
      const sum = a + b;
      a = b;
      b = sum;
    }
  }
  return a;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const known: [number, bigint][] = [
    [0, 0n], [1, 1n], [2, 1n], [3, 2n], [10, 55n], [20, 6765n], [50, 12586269025n],
    [90, 2880067194370816120n],
  ];
  let number = 0;
  for (const [index, expected] of known) {
    number++;
    const result = fib(index);
    check(number, result === expected, `fib(${index}) | Expected: ${expected}, Got: ${result}`);
  }

  number++;
  const sequence: bigint[] = new Array<bigint>(301).fill(0n);
  sequence[0] = 0n;
  sequence[1] = 1n;
  for (let i = 2; i <= 300; i++) {
    sequence[i] = sequence[i - 1] + sequence[i - 2]; // an array-based reference
  }
  const bad: number[] = [];
  for (let n = 0; n <= 300; n++) {
    if (fib(n) !== sequence[n] || fibFastDoubling(n) !== sequence[n]) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `both versions match an array-built sequence for n = 0..300 | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  check(number, fib(20000) === fibFastDoubling(20000), "the loop and fast doubling agree at n = 20000");

  number++;
  const n = 1_000_000;
  const value = fibFastDoubling(n);
  // Binet's formula gives the digit count without converting the huge integer to text:
  // F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
  const digits = Math.trunc(n * Math.log10((1 + Math.sqrt(5)) / 2) - Math.log10(Math.sqrt(5))) + 1;
  const bitLength = value.toString(2).length; // value > 0, so this equals BigInteger.bitLength()
  const estimatedDigits = bitLength * Math.log10(2);
  const ok = digits === 208988 && Math.abs(estimatedDigits - digits) < 1.5;
  check(
    number,
    ok,
    `fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula | Digits: ${digits}`,
  );

  number++;
  try {
    fib(-1);
    check(number, false, "negative n | Expected: IllegalArgumentException");
  } catch (e: unknown) {
    check(number, e instanceof IllegalArgumentError, "negative n raises IllegalArgumentException");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
