/*
 * This problem was asked by Mailchimp.
 *
 * You are given an array representing the heights of neighboring buildings on
 * a city street, from east to west. The city assessor would like you to write
 * an algorithm that returns how many of these buildings have a view of the
 * setting sun, in order to properly value the street.
 *
 * For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
 * the top floors of the buildings with heights 8, 6, and 1 all have an
 * unobstructed view to the west.
 *
 * Can you do this using just one forward pass through the array?
 */

export {};

/**
 * The array runs east to west, so the sun sets beyond the END of the array and a building sees it only if it
 * is strictly taller than every building after it (a building of equal height blocks the view of its top
 * floor).
 *
 * One forward pass with a monotonic stack of the buildings that still have a view so far. A new building
 * blocks every earlier building that is not taller than it, so pop those, then push the new one. The
 * buildings left on the stack at the end are exactly those nothing later blocks, so the answer is the
 * stack's size. The stack is strictly decreasing from bottom to top. (The stack is kept in an Int32Array
 * with a size counter.)
 *
 * Time Complexity: O(n); each building is pushed and popped at most once
 * Space Complexity: O(n)
 */
function countSunsetViews(heights: ArrayLike<number>): number {
  const stack = new Int32Array(heights.length);
  let size = 0;
  for (let i = 0; i < heights.length; i++) {
    const height = heights[i];
    while (size > 0 && stack[size - 1] <= height) {
      size--;
    }
    stack[size++] = height;
  }
  return size;
}

/** Independent oracle: for each building, look at everything to its west. */
function countSunsetViewsByScanning(heights: ArrayLike<number>): number {
  let count = 0;
  for (let i = 0; i < heights.length; i++) {
    let sees = true;
    for (let j = i + 1; j < heights.length; j++) {
      if (heights[j] >= heights[i]) {
        sees = false;
        break;
      }
    }
    if (sees) {
      count++;
    }
  }
  return count;
}

// --- Test Suite ---

// mulberry32 PRNG (stream differs from java.util.Random).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

// Arrays.toString style: [a, b]
function fmt(items: number[]): string {
  return "[" + items.join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const heightsCases: number[][] = [
    [3, 7, 8, 3, 6, 1],
    [],
    [5],
    [1, 2, 3, 4], // only the westernmost building sees the sun
    [4, 3, 2, 1], // a staircase down towards the west: everyone sees it
    [5, 5, 5], // equal heights block each other
    [2, 2, 3],
    [3, 2, 2],
    [1, 3, 2, 4, 1],
    [9, 1, 9],
  ];
  const expecteds: number[] = [3, 0, 1, 1, 4, 1, 1, 2, 2, 1];
  let number = 0;
  for (let i = 0; i < heightsCases.length; i++) {
    number++;
    const result = countSunsetViews(heightsCases[i]);
    check(
      number,
      result === expecteds[i],
      `heights=${fmt(heightsCases[i])} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  number++;
  const rng = mulberry32(107);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const heights: number[] = new Array<number>(nextInt(rng, 13)).fill(0);
    for (let i = 0; i < heights.length; i++) {
      heights[i] = 1 + nextInt(rng, 8);
    }
    if (countSunsetViews(heights) !== countSunsetViewsByScanning(heights)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random streets match the look-at-everything-west oracle | Bad: ${bad}`);

  number++;
  const n = 200_000;
  const falling = new Int32Array(n);
  const rising = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    falling[i] = n - i;
    rising[i] = i;
  }
  check(
    number,
    countSunsetViews(falling) === n && countSunsetViews(rising) === 1,
    `${n} buildings, strictly falling and strictly rising`,
  );

  // Extra Java-only check beyond the Python tests.
  number++;
  const INT_MIN = -2147483648;
  const INT_MAX = 2147483647;
  check(
    number,
    countSunsetViews([INT_MIN, INT_MAX, INT_MIN]) === 2,
    "extreme heights (Integer.MIN_VALUE / MAX_VALUE) compare correctly",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
