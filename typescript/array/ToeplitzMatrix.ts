/*
 * This problem was asked by Google.
 *
 * In linear algebra, a Toeplitz matrix is one in which the elements on any
 * given diagonal from top left to bottom right are identical.
 *
 * Here is an example:
 *
 * 1 2 3 4 8
 * 5 1 2 3 4
 * 4 5 1 2 3
 * 7 4 5 1 2
 *
 * Write a program to determine whether a given input is a Toeplitz matrix
 */

export {};

/**
 * A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
 * and all of its elements are equal exactly when every cell equals the one diagonally above and to its
 * left. So it is enough to compare each cell (except those in the first row and first column, which have no
 * such neighbour) with matrix[r - 1][c - 1]; equality is transitive along the chain.
 *
 * The function is generic (accepts any comparable values, e.g. strings); elements are compared with
 * Object.is-like SameValueZero semantics (`Set`/`Map` equality), here via `sameValue`.
 *
 * `matrix` is an array of equally long rows. Empty matrices (no rows or empty rows) have no
 * diagonals to disagree and count as Toeplitz. Rows of different lengths throw
 * an Error, since it would not be a matrix.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
function isToeplitz<T>(matrix: T[][]): boolean {
  for (const row of matrix) {
    if (row.length !== matrix[0]!.length) {
      throw new Error("all rows must have the same length");
    }
  }
  for (let r = 1; r < matrix.length; r++) {
    for (let c = 1; c < matrix[r]!.length; c++) {
      if (!sameValue(matrix[r]![c], matrix[r - 1]![c - 1])) {
        return false;
      }
    }
  }
  return true;
}

function sameValue(a: unknown, b: unknown): boolean {
  return a === b || (a !== a && b !== b);
}

/**
 * Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each
 * diagonal holds one value.
 */
function isToeplitzByDiagonals<T>(matrix: T[][]): boolean {
  const diagonals = new Map<number, Set<T>>();
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r]!.length; c++) {
      const key = r - c;
      let values = diagonals.get(key);
      if (values === undefined) {
        values = new Set<T>();
        diagonals.set(key, values);
      }
      values.add(matrix[r]![c]!);
    }
  }
  for (const values of diagonals.values()) {
    if (values.size !== 1) {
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

let caseNumber = 2;

function checkCase<T>(name: string, matrix: T[][], expected: boolean): void {
  caseNumber++;
  const result = isToeplitz(matrix);
  check(
    caseNumber,
    result === expected && result === isToeplitzByDiagonals(matrix),
    `${name} | Expected: ${expected}, Got: ${result}`,
  );
}

function main(): void {
  const prompt: number[][] = [
    [1, 2, 3, 4, 8],
    [5, 1, 2, 3, 4],
    [4, 5, 1, 2, 3],
    [7, 4, 5, 1, 2],
  ];
  check(1, isToeplitz(prompt), "prompt example | Expected: true");

  const broken: number[][] = prompt.map((row) => row.slice());
  broken[3]![4] = 9;
  check(2, !isToeplitz(broken), "one wrong element on the main diagonal run | Expected: false");

  checkCase("no rows", [] as number[][], true);
  checkCase("empty rows", [[], []] as number[][], true);
  checkCase("single cell", [[7]], true);
  checkCase("single row", [[1, 2, 3]], true);
  checkCase("single column", [[1], [2], [3]], true);
  checkCase("constant matrix", [[4, 4], [4, 4], [4, 4]], true);
  checkCase("identity-like", [[1, 0, 0], [0, 1, 0], [0, 0, 1]], true);
  checkCase("constant along anti-diagonals only", [[1, 2, 3], [2, 3, 4]], false);
  checkCase("corner mismatch", [[1, 2], [3, 4]], false);
  checkCase("different value only far down", [[1, 2, 3], [4, 1, 2], [5, 4, 1], [6, 5, 9]], false);
  checkCase("strings", [["a", "b"], ["c", "a"]], true);

  let num = caseNumber + 1;
  try {
    isToeplitz([[1, 2], [3]]);
    check(num, false, "ragged rows | Expected: Error");
  } catch (e: unknown) {
    check(num, e instanceof Error, "rows of different lengths raise an Error");
  }

  num++;
  const rand = mulberry32(128);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let bad = 0;
  let positives = 0;
  let negatives = 0;
  for (let round = 0; round < 2000; round++) {
    const rows = nextInt(6);
    const cols = nextInt(6);
    const matrix: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
    if (rand() < 0.5) {
      const first: number[] = new Array<number>(rows + cols).fill(0); // build a genuine Toeplitz matrix from its diagonals
      for (let i = 0; i < first.length; i++) {
        first[i] = nextInt(3);
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          matrix[r]![c] = first[r - c + cols]!;
        }
      }
      if (rows > 0 && cols > 0 && rand() < 0.5) {
        matrix[nextInt(rows)]![nextInt(cols)] = nextInt(3); // sometimes damage one cell
      }
    } else {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          matrix[r]![c] = nextInt(3);
        }
      }
    }
    const result = isToeplitz(matrix);
    if (result) {
      positives++;
    } else {
      negatives++;
    }
    if (result !== isToeplitzByDiagonals(matrix)) {
      bad++;
    }
  }
  const ok = bad === 0 && positives > 200 && negatives > 200;
  check(
    num,
    ok,
    `2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle (${positives} Toeplitz, ${negatives} not) | Bad: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
