/*
 * This problem was asked by Google.
 *
 * Let A be an N by M matrix in which every row and every column is sorted.
 *
 * Given i1, j1, i2, and j2, compute the number of elements of M smaller
 * than M[i1, j1] and larger than M[i2, j2].
 *
 * For example, given the following matrix:
 *
 * [[1, 3, 7, 10, 15, 20],
 *  [2, 6, 9, 14, 22, 25],
 *  [3, 8, 10, 15, 25, 30],
 *  [10, 11, 12, 23, 30, 35],
 *  [20, 25, 30, 35, 40, 45]]
 *
 * And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
 * the matrix smaller than 6 or greater than 23.
 *
 * Erratum: counted literally, the example has 14 such numbers -- 4 below 6
 * (1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
 * The prompt's 15 appears if exactly one boundary value is also counted
 * (6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
 * the wording ("smaller than", "larger than"); `includeLow = true`
 * reproduces the prompt's 15.
 */

export {};

/**
 * Counts elements x with x < low or x > high, where low = M[i1][j1] and high = M[i2][j2]. (The prompt says
 * "and", but no element can be both below low and above high unless low > high, so "or" is the only reading
 * that makes the count meaningful.) `includeLow` makes the first test x <= low and `includeHigh`
 * makes the second x >= high. With both flags omitted the boundaries are strict: x < low or x > high.
 *
 * If the two conditions overlap they cover every element, and the answer is N * M: that happens when
 * low > high, or when low == high and at least one boundary is included.
 *
 * Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
 * elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
 * makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
 *
 * Time Complexity: O(N + M)
 * Space Complexity: O(1)
 */
function countOutside(
  matrix: number[][],
  i1: number,
  j1: number,
  i2: number,
  j2: number,
  includeLow: boolean = false,
  includeHigh: boolean = false,
): number {
  if (matrix.length === 0 || matrix[0].length === 0) {
    return 0;
  }
  const low = matrix[i1][j1];
  const high = matrix[i2][j2];
  const total = matrix.length * matrix[0].length;
  if (low > high || (low === high && (includeLow || includeHigh))) {
    return total;
  }

  const below = includeLow ? countAtMost(matrix, low) : countBelow(matrix, low);
  const above = total - (includeHigh ? countBelow(matrix, high) : countAtMost(matrix, high));
  return below + above;
}

/** Number of elements strictly less than value, by a staircase walk. */
function countBelow(matrix: number[][], value: number): number {
  let count = 0;
  let col = matrix[0].length - 1;
  for (const row of matrix) {
    while (col >= 0 && row[col] >= value) {
      col--;
    }
    count += col + 1;
  }
  return count;
}

/** Number of elements <= value, by a staircase walk. */
function countAtMost(matrix: number[][], value: number): number {
  let count = 0;
  let col = matrix[0].length - 1;
  for (const row of matrix) {
    while (col >= 0 && row[col] > value) {
      col--;
    }
    count += col + 1;
  }
  return count;
}

/**
 * The same count using a binary search in every row, O(N log M): each row is sorted, so a binary search
 * tells how many of its elements fall below `low` and above `high`. Preferable when N is small
 * compared with M.
 */
function countOutsideBisect(
  matrix: number[][],
  i1: number,
  j1: number,
  i2: number,
  j2: number,
  includeLow: boolean,
  includeHigh: boolean,
): number {
  const low = matrix[i1][j1];
  const high = matrix[i2][j2];
  let count = 0;
  for (const row of matrix) {
    const below = includeLow ? bisectRight(row, low) : bisectLeft(row, low);
    const above = row.length - (includeHigh ? bisectLeft(row, high) : bisectRight(row, high));
    const overlap = Math.max(0, below + above - row.length); // counted by both conditions
    count += below + above - overlap;
  }
  return count;
}

/** Index of the first element >= value (number of elements < value). */
function bisectLeft(row: number[], value: number): number {
  let lo = 0;
  let hi = row.length;
  while (lo < hi) {
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (row[mid] < value) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/** Index of the first element > value (number of elements <= value). */
function bisectRight(row: number[], value: number): number {
  let lo = 0;
  let hi = row.length;
  while (lo < hi) {
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (row[mid] <= value) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/** Independent oracle: look at every element. */
function countOutsideBruteForce(
  matrix: number[][],
  i1: number,
  j1: number,
  i2: number,
  j2: number,
  includeLow: boolean,
  includeHigh: boolean,
): number {
  const low = matrix[i1][j1];
  const high = matrix[i2][j2];
  let count = 0;
  for (const row of matrix) {
    for (const x of row) {
      if ((includeLow ? x <= low : x < low) || (includeHigh ? x >= high : x > high)) {
        count++;
      }
    }
  }
  return count;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG returning a float in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform int in [0, n). */
function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java Arrays.deepToString-style text: [[1, 2], [3, 4]]. */
function deepToString(grid: number[][]): string {
  return `[${grid.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
}

function main(): void {
  const matrix: number[][] = [
    [1, 3, 7, 10, 15, 20],
    [2, 6, 9, 14, 22, 25],
    [3, 8, 10, 15, 25, 30],
    [10, 11, 12, 23, 30, 35],
    [20, 25, 30, 35, 40, 45],
  ];

  let result = countOutside(matrix, 1, 1, 3, 3);
  check(1, result === 14, `prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: ${result}`);

  result = countOutside(matrix, 1, 1, 3, 3, true, false);
  check(2, result === 15, `counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: ${result}`);

  result = countOutside(matrix, 1, 1, 3, 3, false, true);
  check(3, result === 15, `counting 23 itself also gives 15 | Expected: 15, Got: ${result}`);

  result = countOutside(matrix, 1, 1, 3, 3, true, true);
  check(4, result === 16, `counting both boundaries | Expected: 16, Got: ${result}`);

  const below = countBelow(matrix, 6);
  check(5, below === 4, `elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: ${below}`);

  result = countOutside(matrix, 3, 3, 1, 1); // low = 23 is above high = 6: conditions overlap
  check(6, result === 30, `inverted range covers every element | Expected: 30, Got: ${result}`);

  const single: number[][] = [[7]];
  const ok = countOutside(single, 0, 0, 0, 0) === 0 && countOutside(single, 0, 0, 0, 0, true, false) === 1;
  check(7, ok, "a single element: 0 strictly, 1 once a boundary is included");

  result = countOutside([[1, 2, 3, 4, 5]], 0, 1, 0, 3); // below 2: {1}; above 4: {5}
  check(8, result === 2, `single row | Expected: 2, Got: ${result}`);

  const rng = mulberry32(17);
  const bad: string[] = [];
  for (let round = 0; round < 400; round++) {
    const n = 1 + nextInt(rng, 5);
    const m = 1 + nextInt(rng, 5);
    // Rows and columns both sorted: each cell is at least its upper and left neighbours.
    const grid: number[][] = [];
    for (let r = 0; r < n; r++) {
      grid.push(new Array<number>(m).fill(0));
      for (let c = 0; c < m; c++) {
        const up = r > 0 ? grid[r - 1][c] : 0;
        const left = c > 0 ? grid[r][c - 1] : 0;
        grid[r][c] = Math.max(up, left) + nextInt(rng, 4);
      }
    }
    const i1 = nextInt(rng, n);
    const i2 = nextInt(rng, n);
    const j1 = nextInt(rng, m);
    const j2 = nextInt(rng, m);
    for (const includeLow of [false, true]) {
      for (const includeHigh of [false, true]) {
        const expected = countOutsideBruteForce(grid, i1, j1, i2, j2, includeLow, includeHigh);
        if (
          countOutside(grid, i1, j1, i2, j2, includeLow, includeHigh) !== expected ||
          countOutsideBisect(grid, i1, j1, i2, j2, includeLow, includeHigh) !== expected
        ) {
          bad.push(
            `${deepToString(grid)} ${i1},${j1},${i2},${j2} includeLow=${includeLow} includeHigh=${includeHigh}`,
          );
        }
      }
    }
  }
  check(
    9,
    bad.length === 0,
    `1600 seeded random sorted matrices (all boundary modes, staircase and bisect) match the oracle | Bad: ${bad.length === 0 ? "[]" : bad[0]}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
