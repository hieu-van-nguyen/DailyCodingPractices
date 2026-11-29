/*
 * This problem was asked by Facebook.
 *
 * Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
 * 0, using only mathematical or bit operations. You can assume b can only
 * be 1 or 0.
 */

export {};

/**
 * Returns x if b is 1 and y if b is 0, without any conditional branch.
 *
 * Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -> 0,
 * 1 -> -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
 * then ORing the two together, selects x or y.
 *
 * Works for every signed 32-bit int value (JS bitwise operators already work on 32-bit two's-complement
 * integers, so values with the top bit set come back negative; no extra 32-bit mask is needed). b must be
 * 0 or 1; any other value gives an unspecified mix of the bits of x and y.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function select(x: number, y: number, b: number): number {
  const mask = -b | 0;
  return ((x & mask) | (y & ~mask)) | 0;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Deterministic seeded PRNG returning values in [0, 1). The stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Random signed 32-bit int (like Random.nextInt()). */
function nextInt32(rng: () => number): number {
  return Math.floor(rng() * 4294967296) | 0;
}

function main(): void {
  const cases: number[][] = [
    [5, 10, 1, 5],
    [5, 10, 0, 10],
    [0, 0, 1, 0],
    [123456789, 987654321, 1, 123456789],
    [123456789, 987654321, 0, 987654321],
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = select(c[0], c[1], c[2]);
    check(number, result === c[3], `select(x=${c[0]}, y=${c[1]}, b=${c[2]}) | Expected: ${c[3]}, Got: ${result}`);
  }

  number++;
  const edges: number[] = [-2147483648, 2147483647, -1, 0, 1, 0xf0f0f0f0 | 0];
  let ok = true;
  for (const x of edges) {
    for (const y of edges) {
      ok = ok && select(x, y, 1) === x && select(x, y, 0) === y;
    }
  }
  check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged");

  number++;
  const rng = mulberry32(32);
  let bad = 0;
  for (let round = 0; round < 5000; round++) {
    const x = nextInt32(rng);
    const y = nextInt32(rng);
    const b = nextInt(rng, 2);
    if (select(x, y, b) !== (b === 1 ? x : y)) {
      bad++;
    }
  }
  check(number, bad === 0, `5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
