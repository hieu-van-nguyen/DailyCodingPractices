/*
 * This problem was asked by Square.
 *
 * The Sieve of Eratosthenes is an algorithm used to generate all prime
 * numbers smaller than N. The method is to take increasingly larger prime
 * numbers, and mark their multiples as composite.
 *
 * For example, to find all primes less than 100, we would first mark
 * [4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
 * three), and so on. Once we have done this for all primes less than N, the
 * unmarked numbers that remain will be prime.
 *
 * Implement this algorithm.
 *
 * Bonus: Create a generator that produces primes indefinitely (that is,
 * without taking N as an input)
 */

export {};

/**
 * Returns every prime below n, in increasing order. A table marks each number as possibly prime; for every
 * prime p with p * p < n, all of its multiples from p * p upward are crossed off (smaller multiples have
 * a smaller prime factor and were already crossed off). What is left unmarked is prime. For n <= 2 the
 * result is empty.
 *
 * Time Complexity: O(n log log n)
 * Space Complexity: O(n)
 */
function sieve(n: number): number[] {
  if (n <= 2) {
    return [];
  }

  const composite = new Uint8Array(n);
  composite[0] = 1;
  composite[1] = 1;
  for (let p = 2; p * p < n; p++) {
    if (composite[p] === 0) {
      for (let multiple = p * p; multiple < n; multiple += p) {
        composite[multiple] = 1;
      }
    }
  }
  const primes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (composite[i] === 0) {
      primes.push(i);
    }
  }
  return primes;
}

/**
 * Bonus: an unbounded generator (an iterator whose hasNext() is always true). Instead of a fixed
 * table, keep a map from each upcoming composite number to the primes that will hit it. When the counter n
 * is not in the map it is prime: yield it and schedule its square (smaller multiples were scheduled by
 * smaller primes). When n is in the map it is composite: move each recorded prime on to its next multiple,
 * n + p. Values are plain numbers (exact below 2^53); a RangeError is thrown once a prime's square would
 * exceed the safe-integer range (primes beyond about 94 million).
 *
 * Time Complexity: O(log log n) amortised per number
 * Space Complexity: O(number of primes below sqrt(n)) in the map
 */
class PrimeIterator implements Iterator<number> {
  private readonly upcoming = new Map<number, number[]>();
  private n = 2;

  hasNext(): boolean {
    return true;
  }

  next(): IteratorResult<number> {
    return { done: false, value: this.nextPrime() };
  }

  nextPrime(): number {
    while (true) {
      const current = this.n++;
      const factors = this.upcoming.get(current);
      this.upcoming.delete(current);
      if (factors === undefined) {
        const square = current * current;
        if (!Number.isSafeInteger(square)) {
          throw new RangeError("overflow");
        }
        this.upcoming.set(square, [current]);
        return current;
      }
      for (const p of factors) {
        const key = current + p;
        const list = this.upcoming.get(key);
        if (list === undefined) {
          this.upcoming.set(key, [p]);
        } else {
          list.push(p);
        }
      }
    }
  }

  [Symbol.iterator](): PrimeIterator {
    return this;
  }
}

function primes(): PrimeIterator {
  return new PrimeIterator();
}

/** Independent oracle. */
function isPrimeByTrialDivision(n: number): boolean {
  if (n < 2) {
    return false;
  }
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function take(generator: PrimeIterator, count: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < count; i++) {
    result.push(generator.nextPrime());
  }
  return result;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/** Java Arrays.toString / List.toString style: [a, b, c]. */
function fmt(items: readonly number[]): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  const below100 = [
    2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
  ];
  let result = sieve(100);
  check(1, arraysEqual(result, below100), `primes below 100 (25 of them) | Got ${result.length} primes`);

  let ok =
    sieve(0).length === 0 &&
    sieve(1).length === 0 &&
    sieve(2).length === 0 &&
    arraysEqual(sieve(3), [2]) &&
    sieve(-7).length === 0;
  check(2, ok, "tiny limits; the bound itself is excluded");

  ok = arraysEqual(sieve(11), [2, 3, 5, 7]) && arraysEqual(sieve(12), [2, 3, 5, 7, 11]);
  check(3, ok, "n is exclusive: sieve(11) leaves out 11");

  result = sieve(1000000);
  check(
    4,
    result.length === 78498 && result[result.length - 1] === 999983,
    `78498 primes below a million, the last is 999983 | Got: ${result.length}, ${result[result.length - 1]}`,
  );

  const primeSet = new Set<number>(sieve(2000));
  const bad: number[] = [];
  for (let n = 0; n < 2000; n++) {
    if (primeSet.has(n) !== isPrimeByTrialDivision(n)) {
      bad.push(n);
    }
  }
  check(5, bad.length === 0, `every n below 2000 agrees with trial division | Bad: ${fmt(bad.slice(0, Math.min(3, bad.length)))}`);

  check(6, arraysEqual(take(primes(), 25), below100), "the generator's first 25 values are the primes below 100");

  const tenThousand = take(primes(), 10000);
  ok = arraysEqual(tenThousand, sieve(104730)) && tenThousand[tenThousand.length - 1] === 104729;
  check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729");

  const generator = primes();
  const taken = take(generator, 5);
  const resumed = take(generator, 5);
  const both = [...taken, ...resumed];
  check(8, arraysEqual(both, below100.slice(0, 10)), `the generator resumes where it left off | Got: ${fmt(both)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
