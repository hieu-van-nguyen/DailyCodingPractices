/*
 * This problem was asked by Amazon.
 *
 * Given a N by M matrix of numbers, print out the matrix in a clockwise
 * spiral.
 *
 * For example, given the following matrix:
 *
 * [[1,  2,  3,  4,  5],
 *  [6,  7,  8,  9,  10],
 *  [11, 12, 13, 14, 15],
 *  [16, 17, 18, 19, 20]]
 *
 * You should print out the following:
 *
 * 1
 * 2
 * 3
 * 4
 * 5
 * 10
 * 15
 * 20
 * 19
 * 18
 * 17
 * 16
 * 11
 * 6
 * 7
 * 8
 * 9
 * 14
 * 13
 * 12
 */

export {};

/** Java-style List.toString. */
function fmt(values: readonly unknown[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
 * left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
 * current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
 * boundaries cross.
 *
 * Returns the values in spiral order as a list (printing them one per line is then trivial). A matrix
 * with no rows or empty rows gives an empty list. All rows are assumed to have the same length as the
 * first row (a shorter row would produce `undefined` entries, which the strict type checks reject here).
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(n * m) for the output list (O(1) extra otherwise)
 */
function spiralOrder(matrix: readonly (readonly number[])[]): number[] {
  const result: number[] = [];
  if (matrix.length === 0 || (matrix[0] as readonly number[]).length === 0) {
    return result;
  }
  const at = (r: number, c: number): number => {
    const value = (matrix[r] as readonly number[])[c];
    if (value === undefined) {
      throw new RangeError(`index out of bounds: [${r}][${c}]`);
    }
    return value;
  };

  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = (matrix[0] as readonly number[]).length - 1;

  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) {
      result.push(at(top, c));
    }
    top++;

    for (let r = top; r <= bottom; r++) {
      result.push(at(r, right));
    }
    right--;

    if (top <= bottom) {
      for (let c = right; c >= left; c--) {
        result.push(at(bottom, c));
      }
      bottom--;
    }

    if (left <= right) {
      for (let r = bottom; r >= top; r--) {
        result.push(at(r, left));
      }
      left++;
    }
  }

  return result;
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
  const matrix: number[][] = [
    [1, 2, 3, 4, 5],
    [6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20],
  ];
  const expected = [1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12];
  const result = spiralOrder(matrix);
  check(1, sameList(result, expected), `4x5 matrix | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  const square = [[1, 2], [3, 4]];
  const result2 = spiralOrder(square);
  check(2, sameList(result2, [1, 2, 4, 3]), `2x2 matrix | Expected: [1, 2, 4, 3], Got: ${fmt(result2)}`);

  const singleRow = [[1, 2, 3]];
  const result3 = spiralOrder(singleRow);
  check(3, sameList(result3, [1, 2, 3]), `Single row | Expected: [1, 2, 3], Got: ${fmt(result3)}`);

  const singleCol = [[1], [2], [3]];
  const result4 = spiralOrder(singleCol);
  check(4, sameList(result4, [1, 2, 3]), `Single column | Expected: [1, 2, 3], Got: ${fmt(result4)}`);

  const result5 = spiralOrder([]);
  check(5, result5.length === 0, `Empty matrix | Expected: [], Got: ${fmt(result5)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
