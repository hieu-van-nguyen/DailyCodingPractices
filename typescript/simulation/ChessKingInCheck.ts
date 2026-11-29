/*
 * This problem was asked by Oracle.
 *
 * You are presented with an 8 by 8 matrix representing the positions of
 * pieces on a chess board. The only pieces on the board are the black king
 * and various white pieces. Given this matrix, determine whether the king is
 * in check.
 *
 * For details on how each piece moves, see here.
 *
 * For example, given the following matrix:
 *
 * ...K....
 * ........
 * .B......
 * ......P.
 * .......R
 * ..N.....
 * ........
 * .....Q..
 *
 * You should return True, since the bishop is attacking the king diagonally
 */

export {};

/** Seeded PRNG (mulberry32) returning floats in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform integer in [0, n) from a [0, 1) generator. */
function nextInt(rand: () => number, n: number): number {
  return Math.floor(rand() * n);
}

const KNIGHT_JUMPS: readonly (readonly [number, number])[] =
  [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const STRAIGHT: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAL: readonly (readonly [number, number])[] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

function inside(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function toGrid(board: readonly string[]): string[][] {
  return board.map((row) => [...row]);
}

/**
 * Look outwards from the black king instead of from every white piece. If a piece attacks the king, the king
 * can "see" that piece along the same line or jump, so check:
 * - the four straight directions: the first piece met must be a rook or queen;
 * - the four diagonals: the first piece met must be a bishop or queen;
 * - the eight knight jumps: a white knight on any of those squares;
 * - the two squares a white pawn would attack from.
 * Pieces block each other, so only the FIRST piece in a sliding direction counts.
 *
 * Board: 8 rows of 8 characters (strings, or arrays of one-character strings); '.' is empty, 'K' is the black
 * king, and white pieces are 'P' pawn, 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on
 * this board.) Row 0 is the top, the side the black pieces start on, so White's pawns advance towards row 0 and
 * capture diagonally forward: a white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn
 * threatens the king from the square diagonally BELOW it, not from above.
 *
 * Throws an Error unless the board is 8 x 8 with exactly one king.
 *
 * Time Complexity: O(1) (a fixed 8 x 8 board)
 * Space Complexity: O(1)
 */
function isInCheck(board: readonly string[] | readonly (readonly string[])[]): boolean {
  const grid: readonly (readonly string[])[] = board.map((row) => (typeof row === "string" ? [...row] : row));
  validateShape(grid);
  let kingRow = -1;
  let kingCol = -1;
  let kings = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (grid[r][c] === "K") {
        kings++;
        kingRow = r;
        kingCol = c;
      }
    }
  }
  if (kings !== 1) {
    throw new Error("board must contain exactly one king");
  }

  for (const [dr, dc] of STRAIGHT) {
    const piece = firstPiece(grid, kingRow, kingCol, dr, dc);
    if (piece === "R" || piece === "Q") {
      return true;
    }
  }
  for (const [dr, dc] of DIAGONAL) {
    const piece = firstPiece(grid, kingRow, kingCol, dr, dc);
    if (piece === "B" || piece === "Q") {
      return true;
    }
  }
  for (const [dr, dc] of KNIGHT_JUMPS) {
    const r = kingRow + dr;
    const c = kingCol + dc;
    if (inside(r, c) && grid[r][c] === "N") {
      return true;
    }
  }
  for (let dCol = -1; dCol <= 1; dCol += 2) {
    const r = kingRow + 1;                       // a white pawn below the king attacks upwards
    const c = kingCol + dCol;
    if (inside(r, c) && grid[r][c] === "P") {
      return true;
    }
  }
  return false;
}

function validateShape(board: readonly (readonly string[])[]): void {
  if (board.length !== 8) {
    throw new Error("board must be 8 x 8");
  }
  for (const row of board) {
    if (row.length !== 8) {
      throw new Error("board must be 8 x 8");
    }
  }
}

/** First non-empty cell met walking from the king in the given direction, or '.' if there is none. */
function firstPiece(board: readonly (readonly string[])[], kingRow: number, kingCol: number, dRow: number, dCol: number): string {
  let r = kingRow + dRow;
  let c = kingCol + dCol;
  while (inside(r, c)) {
    if (board[r][c] !== ".") {
      return board[r][c];
    }
    r += dRow;
    c += dCol;
  }
  return ".";
}

/**
 * Independent oracle: project attacks FROM every white piece (the opposite direction to isInCheck) and return
 * the set of attacked squares, each encoded as `row * 8 + column`.
 */
function attackedSquares(board: readonly string[]): Set<number> {
  const grid = toGrid(board);
  const attacked = new Set<number>();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      switch (grid[r][c]) {
        case "R":
          slide(grid, attacked, r, c, STRAIGHT);
          break;
        case "B":
          slide(grid, attacked, r, c, DIAGONAL);
          break;
        case "Q":
          slide(grid, attacked, r, c, STRAIGHT);
          slide(grid, attacked, r, c, DIAGONAL);
          break;
        case "N":
          for (const [dr, dc] of KNIGHT_JUMPS) {
            if (inside(r + dr, c + dc)) {
              attacked.add((r + dr) * 8 + c + dc);
            }
          }
          break;
        case "P":
          for (let dc = -1; dc <= 1; dc += 2) {
            if (r - 1 >= 0 && inside(r - 1, c + dc)) {
              attacked.add((r - 1) * 8 + c + dc);
            }
          }
          break;
        default:
          break;
      }
    }
  }
  return attacked;
}

function slide(
  board: readonly (readonly string[])[],
  attacked: Set<number>,
  r: number,
  c: number,
  directions: readonly (readonly [number, number])[],
): void {
  for (const [dr, dc] of directions) {
    let rr = r + dr;
    let cc = c + dc;
    while (inside(rr, cc)) {
      attacked.add(rr * 8 + cc);
      if (board[rr][cc] !== ".") {
        break;
      }
      rr += dr;
      cc += dc;
    }
  }
}

function inCheckByProjection(board: readonly string[]): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r].charAt(c) === "K") {
        return attackedSquares(board).has(r * 8 + c);
      }
    }
  }
  throw new Error("no king on the board");
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** makeBoard("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit. */
function makeBoard(placements: string): string[] {
  const grid: string[][] = [];
  for (let r = 0; r < 8; r++) {
    grid.push(new Array<string>(8).fill("."));
  }
  for (const token of placements.trim().split(/\s+/)) {
    if (token.length > 0) {
      grid[token.charCodeAt(1) - 48][token.charCodeAt(2) - 48] = token.charAt(0);
    }
  }
  return grid.map((row) => row.join(""));
}

function main(): void {
  const promptBoard = ["...K....",
                       "........",
                       ".B......",
                       "......P.",
                       ".......R",
                       "..N.....",
                       "........",
                       ".....Q.."];
  check(1, isInCheck(promptBoard), "prompt example: the bishop attacks along the diagonal | Expected: true");

  const withoutBishop = promptBoard.map((row) => row.replaceAll("B", "."));
  check(2, !isInCheck(withoutBishop), "the same board with the bishop removed is not check | Expected: false");

  const cases: readonly (readonly [string, string[], boolean])[] = [
    ["rook on the same file", makeBoard("K44 R04"), true],
    ["rook on the same rank", makeBoard("K44 R40"), true],
    ["rook blocked by a pawn", makeBoard("K44 R40 P42"), false],
    ["queen on a diagonal", makeBoard("K44 Q77"), true],
    ["queen blocked by a knight", makeBoard("K44 Q77 N55"), false],
    ["bishop on a file does not attack", makeBoard("K44 B04"), false],
    ["rook on a diagonal does not attack", makeBoard("K44 R22"), false],
    ["knight jump", makeBoard("K44 N23"), true],
    ["knight one square off", makeBoard("K44 N22"), false],
    ["pawn below-left attacks", makeBoard("K33 P42"), true],
    ["pawn below-right attacks", makeBoard("K33 P44"), true],
    ["pawn above does not attack (it moves up the board)", makeBoard("K33 P22"), false],
    ["pawn directly below does not attack", makeBoard("K33 P43"), false],
    ["king in a corner, queen far away on the file", makeBoard("K00 Q70"), true],
    ["only a king", makeBoard("K00"), false],
    ["second piece behind a blocker does not count", makeBoard("K44 N46 R47"), false],
  ];
  let number = 2;
  for (const [name, board, expected] of cases) {
    number++;
    const result = isInCheck(board);
    check(number, result === expected, `${name} | Expected: ${expected}, Got: ${result}`);
  }

  const notRejected: string[] = [];
  const shortBoard: string[] = new Array<string>(7).fill("........");
  const badNames = ["no king", "two kings", "short board"];
  const badBoards = [makeBoard("R00"), makeBoard("K00 K77"), shortBoard];
  for (let i = 0; i < badBoards.length; i++) {
    try {
      isInCheck(badBoards[i]);
      notRejected.push(badNames[i]);
    } catch (e: unknown) {
      if (!(e instanceof Error)) {
        throw e;
      }
      // rejected as required
    }
  }
  number++;
  check(number, notRejected.length === 0, `malformed boards raise Error | Not rejected: [${notRejected.join(", ")}]`);

  number++;
  const rand = mulberry32(95);
  const bad: string[][] = [];
  let checks = 0;
  let safe = 0;
  for (let round = 0; round < 3000; round++) {
    const grid: string[][] = [];
    for (let r = 0; r < 8; r++) {
      grid.push(new Array<string>(8).fill("."));
    }
    const squares: number[] = [];
    for (let s = 0; s < 64; s++) {
      squares.push(s);
    }
    for (let i = squares.length - 1; i > 0; i--) {         // Fisher-Yates shuffle
      const j = nextInt(rand, i + 1);
      const tmp = squares[i];
      squares[i] = squares[j];
      squares[j] = tmp;
    }
    const count = 2 + nextInt(rand, 7);                       // 2..8 pieces
    grid[Math.floor(squares[0] / 8)][squares[0] % 8] = "K";
    for (let s = 1; s < count; s++) {
      grid[Math.floor(squares[s] / 8)][squares[s] % 8] = "PNBRQ".charAt(nextInt(rand, 5));
    }
    const board = grid.map((row) => row.join(""));
    const result = isInCheck(board);
    if (result) {
      checks++;
    } else {
      safe++;
    }
    if (result !== inCheckByProjection(board)) {
      bad.push(board);
    }
  }
  const ok = bad.length === 0 && checks > 300 && safe > 300;
  check(number, ok, `3000 seeded random boards: looking out from the king equals projecting every piece's attacks (${checks} check, ${safe} not) | Bad: ${bad.length === 0 ? "[]" : `[${bad[0].join(", ")}]`}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
