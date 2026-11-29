/*
 * This problem was asked by Salesforce.
 *
 * Given an array of integers, find the maximum XOR of any two elements
 */

export {};

// Java longs are 64-bit, so values are bigint (non-negative, at most 63 bits).

class XorNode {
  readonly child: (XorNode | null)[] = [null, null];
}

/**
 * Binary trie. Insert every number as a fixed-width string of bits, most significant bit first. To find the
 * best partner for x, walk down the trie and at each level prefer the child holding the OPPOSITE bit (it makes
 * that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the same bit only when the
 * opposite one doesn't exist. The best XOR over all x is the answer.
 *
 * The two elements must be different positions of the array (equal values at two positions XOR to 0).
 * Fewer than two elements (or a null array), or a negative number, throw an Error.
 * Values are bigints (non-negative, so at most 63 bits and the answer always fits in a 64-bit long).
 *
 * Time Complexity: O(n * b) for b bits per number
 * Space Complexity: O(n * b)
 */
function maxXorPair(nums: bigint[] | null): bigint {
  if (nums === null || nums.length < 2) {
    throw new Error("need at least two elements");
  }
  let largest = 0n;
  for (const x of nums) {
    if (x < 0n) {
      throw new Error("numbers must be non-negative");
    }
    if (x > largest) {
      largest = x;
    }
  }

  const bits = Math.max(largest === 0n ? 0 : largest.toString(2).length, 1);
  const root = new XorNode();
  let best = 0n;

  insert(root, nums[0], bits);
  for (let i = 1; i < nums.length; i++) {      // compare against earlier elements only: distinct positions
    const candidate = bestPartnerXor(root, nums[i], bits);
    if (candidate > best) {
      best = candidate;
    }
    insert(root, nums[i], bits);
  }
  return best;
}

function insert(root: XorNode, x: bigint, bits: number): void {
  let node = root;
  for (let shift = bits - 1; shift >= 0; shift--) {
    const bit = Number((x >> BigInt(shift)) & 1n);
    let next = node.child[bit];
    if (next === null) {
      next = new XorNode();
      node.child[bit] = next;
    }
    node = next;
  }
}

function bestPartnerXor(root: XorNode, x: bigint, bits: number): bigint {
  let node = root;
  let result = 0n;
  for (let shift = bits - 1; shift >= 0; shift--) {
    const bit = Number((x >> BigInt(shift)) & 1n);
    const opposite = node.child[1 - bit];
    if (opposite !== null) {
      result |= 1n << BigInt(shift);
      node = opposite;
    } else {
      node = node.child[bit] as XorNode;
    }
  }
  return result;
}

/** Independent oracle: every pair of positions. Requires at least two elements. */
function maxXorPairBruteForce(nums: bigint[]): bigint {
  if (nums.length < 2) {
    throw new Error("need at least two elements");
  }
  let best = -(1n << 63n); // Long.MIN_VALUE
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const x = nums[i] ^ nums[j];
      if (x > best) {
        best = x;
      }
    }
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function fmt(values: bigint[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
  const inputs: bigint[][] = [
    [3n, 10n, 5n, 25n, 2n, 8n],            // 5 ^ 25
    [1n, 2n],
    [5n, 5n],
    [0n, 0n],
    [7n, 7n, 7n],
    [8n, 1n],
    [14n, 70n, 53n, 83n, 49n, 91n, 36n, 80n, 92n, 51n, 66n, 70n],
    [1n, 2n, 4n, 8n, 16n],                // 8 ^ 16
    [1n << 40n, 1n],
  ];
  const expecteds: bigint[] = [28n, 3n, 0n, 0n, 0n, 9n, 127n, 24n, (1n << 40n) + 1n];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = maxXorPair(inputs[i]);
    check(number, result === expecteds[i],
      `nums=${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = mulberry32(68);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const nums: bigint[] = new Array<bigint>(2 + nextInt(rng, 14));
    const exponent = 1 + nextInt(rng, 12);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = BigInt(nextInt(rng, (1 << exponent) + 1));
    }
    if (maxXorPair(nums) !== maxXorPairBruteForce(nums)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random arrays match the all-pairs scan | Bad: ${bad}`);

  number++;
  const big: bigint[] = new Array<bigint>(20000);
  for (let i = 0; i < big.length; i++) {
    big[i] = BigInt(nextInt(rng, 1 << 30));
  }
  const result = maxXorPair(big);
  let bestWithFirst = 0n;
  for (let i = 1; i < big.length; i++) {
    const x = big[0] ^ big[i];
    if (x > bestWithFirst) {
      bestWithFirst = x;
    }
  }
  const ok = result >= bestWithFirst && result < (1n << 30n);
  check(number, ok, "20000 thirty-bit numbers handled quickly and the answer is at least the best pair "
    + `involving the first element | Got: ${result}`);

  const badInputs: bigint[][] = [[5n], [], [1n, -2n]];
  for (const badInput of badInputs) {
    number++;
    let raised = false;
    try {
      maxXorPair(badInput);
    } catch (e: unknown) {
      raised = e instanceof Error;
    }
    check(number, raised, `${fmt(badInput)} raises an Error`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
