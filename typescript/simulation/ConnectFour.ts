/*
 * This problem was asked by Salesforce.
 *
 * Connect 4 is a game where opponents take turns dropping red or black
 * discs into a 7 x 6 vertically suspended grid. The game ends either when
 * one player creates a line of four consecutive discs of their color
 * (horizontally, vertically, or diagonally), or when there are no more
 * spots left in the grid.
 *
 * Design and implement Connect 4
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

const RED = "R";
const BLACK = "B";
const EMPTY = ".";

/** Raised when a move is attempted after the game has ended. */
class GameOver extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GameOver";
  }
}

const ROWS = 6;
const COLUMNS = 7;
const TO_WIN = 4;

/**
 * A 7-column, 6-row game. Red moves first and the players alternate.
 *
 * State: `grid[row][column]`, where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
 * column is filled upward), the player to move, the winner (null until someone connects four), and a move counter.
 * `drop(column)` is the only way to change the game.
 *
 * A new disc can only complete a line that passes through it, so after each drop only the four lines through that
 * one cell are examined (counting the connected run in both directions), which keeps every move O(1) instead of
 * rescanning the whole board.
 */
class ConnectFour {
  private readonly cells: string[][] = [];
  private current: string = RED;
  private winnerPlayer: string | null = null;
  private moves = 0;
  private readonly columnHeights: number[] = new Array<number>(COLUMNS).fill(0);

  constructor() {
    for (let r = 0; r < ROWS; r++) {
      this.cells.push(new Array<string>(COLUMNS).fill(EMPTY));
    }
  }

  /** A copy of the grid, indexed `[row][column]` with row 0 at the bottom. */
  grid(): string[][] {
    return this.cells.map((row) => [...row]);
  }

  currentPlayer(): string {
    return this.current;
  }

  /** The winner, or null until someone connects four. */
  winner(): string | null {
    return this.winnerPlayer;
  }

  movesPlayed(): number {
    return this.moves;
  }

  isDraw(): boolean {
    return this.winnerPlayer === null && this.moves === ROWS * COLUMNS;
  }

  isOver(): boolean {
    return this.winnerPlayer !== null || this.isDraw();
  }

  /** Columns that can still take a disc (none once the game is over). */
  validColumns(): number[] {
    const columns: number[] = [];
    if (this.isOver()) {
      return columns;
    }
    for (let c = 0; c < COLUMNS; c++) {
      if (this.columnHeights[c] < ROWS) {
        columns.push(c);
      }
    }
    return columns;
  }

  /**
   * Drops the current player's disc into `column` and returns the row it landed on. Throws
   * GameOver after the end, and Error for a column outside 0..6 or one that
   * is already full (the player keeps the turn after an invalid move).
   *
   * Time Complexity: O(1)
   * Space Complexity: O(1)
   */
  drop(column: number): number {
    if (this.isOver()) {
      throw new GameOver("the game is already over");
    }
    if (column < 0 || column >= COLUMNS) {
      throw new Error(`column must be between 0 and ${COLUMNS - 1}`);
    }
    const row = this.columnHeights[column];
    if (row >= ROWS) {
      throw new Error(`column ${column} is full`);
    }

    const player = this.current;
    this.cells[row][column] = player;
    this.columnHeights[column]++;
    this.moves++;

    if (this.connectsFour(row, column, player)) {
      this.winnerPlayer = player;
    } else {
      this.current = player === RED ? BLACK : RED;
    }
    return row;
  }

  private connectsFour(row: number, column: number, player: string): boolean {
    const lines = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (const line of lines) {
      let run = 1;
      for (let direction = 1; direction >= -1; direction -= 2) {
        let r = row + line[0] * direction;
        let c = column + line[1] * direction;
        while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && this.cells[r][c] === player) {
          run++;
          r += line[0] * direction;
          c += line[1] * direction;
        }
      }
      if (run >= TO_WIN) {
        return true;
      }
    }
    return false;
  }

  /** The board as text, top row first, with column numbers underneath. */
  render(): string {
    let sb = "";
    for (let r = ROWS - 1; r >= 0; r--) {
      sb += this.cells[r].join("") + "\n";
    }
    for (let c = 0; c < COLUMNS; c++) {
      sb += String(c);
    }
    return sb;
  }

  /** Independent oracle: look for four in a row anywhere on a finished grid. */
  static hasFourByScanning(grid: readonly (readonly string[])[], player: string): boolean {
    const rows = grid.length;
    const columns = grid[0].length;
    const lines = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        for (const line of lines) {
          let all = true;
          for (let k = 0; k < 4 && all; k++) {
            const rr = r + line[0] * k;
            const cc = c + line[1] * k;
            all = rr >= 0 && rr < rows && cc >= 0 && cc < columns && grid[rr][cc] === player;
          }
          if (all) {
            return true;
          }
        }
      }
    }
    return false;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function play(...columns: number[]): ConnectFour {
  const game = new ConnectFour();
  for (const column of columns) {
    game.drop(column);
  }
  return game;
}

function sameList(a: readonly (number | string)[], b: readonly (number | string)[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  let game = play(0, 1, 0, 1, 0, 1);
  let ok = game.winner() === null && game.currentPlayer() === RED && game.movesPlayed() === 6;
  check(1, ok, `three each in two columns: no winner, Red to move | Got: winner=${game.winner()}, to move=${game.currentPlayer()}`);

  game = play(0, 1, 0, 1, 0, 1, 0);
  ok = game.winner() !== null && game.winner() === RED && game.isOver() && !game.isDraw();
  check(2, ok, `vertical four wins for Red on move 7 | Got: ${game.winner()}`);

  game = play(0, 0, 1, 1, 2, 2, 3);
  check(3, game.winner() !== null && game.winner() === RED, `horizontal four along the bottom row | Got: ${game.winner()}`);

  game = play(0, 0, 1, 1, 3, 3, 2);
  check(4, game.winner() !== null && game.winner() === RED, `the last disc fills the middle of a horizontal line | Got: ${game.winner()}`);

  game = play(0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3);
  check(5, game.winner() !== null && game.winner() === RED && game.movesPlayed() === 11, `rising diagonal (/) | Got: ${game.winner()}`);

  game = play(6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3);
  check(6, game.winner() !== null && game.winner() === RED && game.movesPlayed() === 11, `falling diagonal (\\) | Got: ${game.winner()}`);

  // Black wins too: Red wastes moves while Black stacks column 1.
  game = play(0, 1, 2, 1, 4, 1, 6, 1);
  check(7, game.winner() !== null && game.winner() === BLACK, `Black can win | Got: ${game.winner()}`);

  // A full draw, found once by a backtracking search and checked here by the engine.
  const drawMoves = [2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
                     4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5];
  game = play(...drawMoves);
  ok = game.isDraw() && game.winner() === null && game.movesPlayed() === 42 && game.validColumns().length === 0
    && !ConnectFour.hasFourByScanning(game.grid(), RED) && !ConnectFour.hasFourByScanning(game.grid(), BLACK);
  check(8, ok, `a full board with no four is a draw | Got: draw=${game.isDraw()}, moves=${game.movesPlayed()}`);

  game = new ConnectFour();
  const rows = [game.drop(3), game.drop(3), game.drop(4)];
  const cells = game.grid();
  ok = sameList(rows, [0, 1, 0]) && cells[0][3] === RED && cells[1][3] === BLACK && cells[0][4] === RED;
  check(9, ok, `discs fall to the lowest free row | Got rows: [${rows.join(", ")}]`);

  game = new ConnectFour();
  for (let i = 0; i < 6; i++) {
    game.drop(0);                       // alternating R/B: no four in column 0
  }
  const results: string[] = [];
  for (const badColumn of [0, 7, -1]) {
    try {
      game.drop(badColumn);
      results.push("no error");
    } catch (e: unknown) {
      results.push(e instanceof Error && !(e instanceof GameOver) ? "Error" : "other error");
    }
  }
  ok = sameList(results, ["Error", "Error", "Error"]) && game.currentPlayer() === RED && game.movesPlayed() === 6;
  check(10, ok, `full or out-of-range columns raise Error and keep the turn | Got: [${results.join(", ")}]`);

  game = play(0, 1, 0, 1, 0, 1, 0);
  try {
    game.drop(2);
    check(11, false, "move after the game ended | Expected: GameOver");
  } catch (e: unknown) {
    check(11, e instanceof GameOver, "move after the game ended raises GameOver");
  }

  game = new ConnectFour();
  game.drop(3);
  game.drop(3);
  const topDown = game.render().split("\n");
  ok = topDown[topDown.length - 2] === "...R..." && topDown[topDown.length - 3] === "...B..."
    && topDown[topDown.length - 1] === "0123456" && topDown.length === 7;
  check(12, ok, "render shows the bottom row last, above the column numbers");

  const rand = mulberry32(41);
  let mismatches = 0;
  let wins = 0;
  let draws = 0;
  for (let g = 0; g < 300; g++) {
    game = new ConnectFour();
    while (!game.isOver()) {
      const mover = game.currentPlayer();
      const valid = game.validColumns();
      game.drop(valid[nextInt(rand, valid.length)]);
      // The incremental winner check must agree with a full-board scan after every move.
      const other = mover === RED ? BLACK : RED;
      const moverWon = game.winner() !== null && game.winner() === mover;
      if (moverWon !== ConnectFour.hasFourByScanning(game.grid(), mover) || ConnectFour.hasFourByScanning(game.grid(), other)) {
        mismatches++;
        break;
      }
    }
    if (game.winner() !== null) {
      wins++;
    } else {
      draws++;
    }
  }
  ok = mismatches === 0 && wins > 0;
  check(13, ok, `300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {win=${wins}, draw=${draws}}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
