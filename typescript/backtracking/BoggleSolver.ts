/*
 * This problem was asked by Facebook.
 *
 * Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
 * as many words as possible that can be formed by a sequence of adjacent
 * letters in the grid, using each cell at most once. Given a game board and
 * a dictionary of valid words, implement a Boggle solver.
 */

export {};

const NEIGHBOURS: number[][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

class TrieNode {
  readonly children: Map<string, TrieNode> = new Map();
  word: string | null = null; // non-null when a dictionary word ends here
}

/**
 * Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
 * fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
 * exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
 * Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
 * reported once however many paths spell it.
 *
 * `board` is an array of equal-length strings or a grid of single letters (any rectangular size; a ragged
 * board throws an Error). Words shorter than `minLength` are ignored (real Boggle uses 3;
 * the default of 1 leaves the dictionary in charge). Empty words are never found.
 * The result is a sorted list.
 *
 * Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
 * the trie in practice
 * Space Complexity: O(total dictionary letters + L)
 */
function solveBoggle(board: readonly string[] | readonly string[][], dictionary: Iterable<string>, minLength: number = 1): string[] {
  const grid = toGrid(board);
  const root = new TrieNode();
  for (const word of dictionary) {
    if (word.length > 0 && word.length >= minLength) {
      let node = root;
      for (let i = 0; i < word.length; i++) {
        const ch = word.charAt(i);
        let next = node.children.get(ch);
        if (next === undefined) {
          next = new TrieNode();
          node.children.set(ch, next);
        }
        node = next;
      }
      node.word = word;
    }
  }

  const rows = grid.length;
  const columns = rows > 0 ? grid[0]!.length : 0;
  for (const row of grid) {
    if (row.length !== columns) {
      throw new Error("all board rows must have the same length");
    }
  }
  const found = new Set<string>();
  const onPath: boolean[][] = Array.from({ length: rows }, () => new Array<boolean>(columns).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      search(grid, onPath, found, r, c, root);
    }
  }
  return [...found].sort(); // default sort is by UTF-16 code units, like Java's TreeSet<String>
}

function search(grid: string[][], onPath: boolean[][], found: Set<string>, r: number, c: number, node: TrieNode): void {
  const child = node.children.get(grid[r]![c]!);
  if (child === undefined) {
    return;
  }
  if (child.word !== null) {
    found.add(child.word);
  }
  onPath[r]![c] = true;
  for (const d of NEIGHBOURS) {
    const nr = r + d[0]!;
    const nc = c + d[1]!;
    if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0]!.length && !onPath[nr]![nc]) {
      search(grid, onPath, found, nr, nc, child);
    }
  }
  onPath[r]![c] = false;
}

function toGrid(board: readonly string[] | readonly string[][]): string[][] {
  return board.map((row) => (typeof row === "string" ? row.split("") : [...row]));
}

/** Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.) */
function wordOnBoard(board: readonly string[] | readonly string[][], word: string): boolean {
  const grid = toGrid(board);
  if (word.length === 0) {
    return false;
  }
  const used: boolean[][] = Array.from({ length: grid.length }, () => new Array<boolean>(grid[0]!.length).fill(false));
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0]!.length; c++) {
      if (extend(grid, word, used, r, c, 0)) {
        return true;
      }
    }
  }
  return false;
}

function extend(grid: string[][], word: string, used: boolean[][], r: number, c: number, index: number): boolean {
  if (grid[r]![c] !== word.charAt(index)) {
    return false;
  }
  if (index === word.length - 1) {
    return true;
  }
  used[r]![c] = true;
  let result = false;
  for (const d of NEIGHBOURS) {
    const nr = r + d[0]!;
    const nc = c + d[1]!;
    if (
      nr >= 0 &&
      nr < grid.length &&
      nc >= 0 &&
      nc < grid[0]!.length &&
      !used[nr]![nc] &&
      extend(grid, word, used, nr, nc, index + 1)
    ) {
      result = true;
      break;
    }
  }
  used[r]![c] = false;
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

/** Java-style List.toString(): [a, b]. */
function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function randomWord(rand: () => number, length: number): string {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += "abc".charAt(Math.floor(rand() * 3));
  }
  return sb;
}

function main(): void {
  const board: string[] = ["oaan", "etae", "ihkr", "iflv"];

  let result = solveBoggle(board, ["oath", "pea", "eat", "rain"]);
  check(1, sameList(result, ["eat", "oath"]), `4x4 board, two of four words are on it | Expected: [eat, oath], Got: ${fmt(result)}`);

  result = solveBoggle(board, ["tat"]);
  check(2, result.length === 0, `a cell cannot be reused (there is only one t) | Got: ${fmt(result)}`);

  result = solveBoggle(board, ["aaa", "aaaa"]);
  check(3, sameList(result, ["aaa"]), `three mutually adjacent a's allow aaa but not aaaa | Got: ${fmt(result)}`);

  result = solveBoggle(board, ["oath", "oath", "oa"]);
  check(4, sameList(result, ["oa", "oath"]), `duplicates reported once; a word and its prefix both count | Got: ${fmt(result)}`);

  result = solveBoggle(board, ["oa", "oath", "eat"], 3);
  check(5, sameList(result, ["eat", "oath"]), `minLength=3 drops 'oa' | Got: ${fmt(result)}`);

  check(
    6,
    solveBoggle([], ["a"]).length === 0 && solveBoggle(board, []).length === 0,
    "empty board or empty dictionary",
  );

  const twoByTwo: string[][] = [
    ["a", "b"],
    ["c", "d"],
  ];
  result = solveBoggle(twoByTwo, ["abdc", "acdb", "ad", "ac", "bc", "abcd"]);
  check(
    7,
    sameList(result, ["abcd", "abdc", "ac", "acdb", "ad", "bc"]),
    `2x2 board: every cell is adjacent to every other, diagonals included | Got: ${fmt(result)}`,
  );

  const rand = mulberry32(46);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const bad: string[] = [];
  for (let round = 0; round < 200; round++) {
    const rows = 1 + nextInt(4);
    const columns = 1 + nextInt(4);
    const grid: string[] = [];
    for (let r = 0; r < rows; r++) {
      grid.push(randomWord(rand, columns));
    }
    const words = new Set<string>();
    for (let i = 0; i < 12; i++) {
      words.add(randomWord(rand, 1 + nextInt(5)));
    }
    const expectedWords: string[] = [];
    for (const w of words) {
      if (wordOnBoard(grid, w)) {
        expectedWords.push(w);
      }
    }
    expectedWords.sort();
    if (!sameList(solveBoggle(grid, words), expectedWords)) {
      bad.push(`${fmt(grid)} ${fmt([...words])}`);
    }
  }
  check(8, bad.length === 0, `200 seeded random boards match a per-word DFS oracle | Bad: ${bad.length === 0 ? "[]" : bad[0]}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
