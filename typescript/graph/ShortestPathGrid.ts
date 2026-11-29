/*
 * This problem was asked by Google.
 *
 * You are given an M by N matrix consisting of booleans that represents a
 * board. Each True boolean represents a wall. Each False boolean represents
 * a tile you can walk on.
 *
 * Given this matrix, a start coordinate, and an end coordinate, return the
 * minimum number of steps required to reach the end coordinate from the
 * start. If there is no possible path, then return null. You can move up,
 * left, down, and right. You cannot move through walls. You cannot wrap
 * around the edges of the board.
 *
 * For example, given the following board:
 *
 * [[f, f, f, f],
 *  [t, t, f, t],
 *  [f, f, f, f],
 *  [f, f, f, f]]
 *
 * and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
 * number of steps required to reach the end is 7, since we would need to go
 * through (1, 2) because there is a wall everywhere else on the second row.
 *
 * (TypeScript: the board is a boolean[][] where true is a wall; coordinates are [row, col] number arrays.)
 */

export {};

const MOVES: number[][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/**
 * Plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile) has weight 1, so
 * the first time BFS reaches `end` it has done so in the fewest possible steps.
 *
 * Coordinates are [row, col], matching the board's own indexing. Returns null when there is no path, the
 * board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not a
 * pair throws an Error.
 *
 * Time Complexity: O(M * N)
 * Space Complexity: O(M * N)
 */
function shortestPath(board: boolean[][], start: number[], end: number[]): number | null {
  if (start.length !== 2 || end.length !== 2) {
    throw new Error("coordinates must be [row, col]");
  }
  if (board.length === 0 || board[0].length === 0) {
    return null;
  }

  const rows = board.length;
  const cols = board[0].length;
  const sr = start[0];
  const sc = start[1];
  const er = end[0];
  const ec = end[1];

  if (!inBounds(rows, cols, sr, sc) || !inBounds(rows, cols, er, ec)) {
    return null;
  }
  if (board[sr][sc] || board[er][ec]) {
    return null;
  }
  if (sr === er && sc === ec) {
    return 0;
  }

  const visited: boolean[][] = [];
  for (let r = 0; r < rows; r++) {
    visited.push(new Array<boolean>(cols).fill(false));
  }
  visited[sr][sc] = true;
  const queue: number[][] = [[sr, sc, 0]];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    for (const move of MOVES) {
      const nr = current[0] + move[0];
      const nc = current[1] + move[1];
      if (inBounds(rows, cols, nr, nc) && !visited[nr][nc] && !board[nr][nc]) {
        if (nr === er && nc === ec) {
          return current[2] + 1;
        }
        visited[nr][nc] = true;
        queue.push([nr, nc, current[2] + 1]);
      }
    }
  }
  return null;
}

function inBounds(rows: number, cols: number, r: number, c: number): boolean {
  return 0 <= r && r < rows && 0 <= c && c < cols;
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
  const f = false;
  const t = true;

  const board: boolean[][] = [
    [f, f, f, f],
    [t, t, f, t],
    [f, f, f, f],
    [f, f, f, f],
  ];

  const boards: boolean[][][] = [board, board, [[f]], [[f, t], [t, f]], board];
  const starts = [[3, 0], [0, 0], [0, 0], [0, 0], [3, 0]];
  const ends = [[0, 0], [0, 0], [0, 0], [1, 1], [0, 3]];
  const expecteds: (number | null)[] = [7, 0, 0, null, 6];
  const notes = ["", "  start == end", "  single tile", "  fully blocked, no path exists",
    "  detour around the row-1 wall, then along row 0"];

  let number = 0;
  for (let i = 0; i < boards.length; i++) {
    number++;
    const result = shortestPath(boards[i], starts[i], ends[i]);
    const ok = result === expecteds[i];
    check(number, ok, `start=[${starts[i].join(", ")}], end=[${ends[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}${notes[i]}`);
  }

  // Extras for the validation paths the Python code also has.
  number++;
  check(number, shortestPath([], [0, 0], [0, 0]) === null
      && shortestPath(board, [-1, 0], [0, 0]) === null
      && shortestPath(board, [0, 0], [4, 0]) === null
      && shortestPath(board, [1, 0], [0, 0]) === null
      && shortestPath(board, [0, 0], [1, 1]) === null,
    "empty board, out-of-bounds coordinates and wall start/end all give null");

  number++;
  const open: boolean[][] = [];
  for (let r = 0; r < 500; r++) {
    open.push(new Array<boolean>(500).fill(false));
  }
  const far = shortestPath(open, [0, 0], [499, 499]);
  check(number, far !== null && far === 998, `a 500 x 500 open board needs 998 steps corner to corner | Got: ${far}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
