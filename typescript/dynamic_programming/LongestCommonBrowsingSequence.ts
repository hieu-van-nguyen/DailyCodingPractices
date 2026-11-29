/*
 * This problem was asked by Facebook.
 *
 * We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
 *
 * Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
 *
 * For example, given the following two users' histories:
 *
 * user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
 * user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
 * You should return the following:
 *
 * ['/login', '/user', '/one']
 */

export {};

/**
 * Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
 * length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
 * when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
 * and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
 * in user1. Returns an empty list when the histories share no URL.
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(m)
 */
function longestCommonSequence(user1: string[], user2: string[]): string[] {
  let bestLength = 0;
  let bestEnd = 0;
  let previous: number[] = new Array<number>(user2.length + 1).fill(0);
  for (let i = 1; i <= user1.length; i++) {
    const url = user1[i - 1];
    const current: number[] = new Array<number>(user2.length + 1).fill(0);
    for (let j = 1; j <= user2.length; j++) {
      if (url === user2[j - 1]) {
        current[j] = previous[j - 1] + 1;
        if (current[j] > bestLength) {
          bestLength = current[j];
          bestEnd = i;
        }
      }
    }
    previous = current;
  }
  return user1.slice(bestEnd - bestLength, bestEnd);
}

/** Independent oracle: the length of the longest user1 slice that occurs as a slice of user2. */
function longestCommonByBruteForce(user1: string[], user2: string[]): number {
  let longest = 0;
  for (let start = 0; start < user1.length; start++) {
    for (let end = start + 1; end <= user1.length; end++) {
      const piece = user1.slice(start, end);
      if (occursIn(piece, user2)) {
        longest = Math.max(longest, piece.length);
      }
    }
  }
  return longest;
}

function occursIn(piece: string[], history: string[]): boolean {
  for (let k = 0; k + piece.length <= history.length; k++) {
    if (sameList(history.slice(k, k + piece.length), piece)) {
      return true;
    }
  }
  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(items: string[]): string {
  return `[${items.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function list(...items: string[]): string[] {
  return items;
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const user1 = list("/home", "/register", "/login", "/user", "/one", "/two");
  const user2 = list("/home", "/red", "/login", "/user", "/one", "/pink");
  let result = longestCommonSequence(user1, user2);
  check(1, sameList(result, list("/login", "/user", "/one")), `prompt example | Got: ${fmt(result)}`);

  const testCases: string[][][] = [
    [list(), list(), list()],
    [list("a"), list(), list()],
    [list("a"), list("b"), list()],
    [list("a"), list("a"), list("a")],
    [list("a", "b"), list("b", "a"), list("a")],
    [list("a", "b", "c"), list("a", "b", "c"), list("a", "b", "c")],
    [list("a", "b", "c", "d"), list("b", "c"), list("b", "c")],
    [list("a", "x", "b", "c"), list("a", "b", "c"), list("b", "c")], // a gap breaks contiguity
    [list("a", "b", "x", "c", "d"), list("a", "b", "y", "c", "d"), list("a", "b")], // tie: the first run in user1
    [list("a", "a", "a"), list("a", "a"), list("a", "a")],
  ];
  let testNumber = 1;
  for (const testCase of testCases) {
    testNumber++;
    const first = testCase[0];
    const second = testCase[1];
    const expected = testCase[2];
    result = longestCommonSequence(first, second);
    check(
      testNumber,
      sameList(result, expected),
      `${fmt(first)} vs ${fmt(second)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  testNumber++;
  const rng = mulberry32(191);
  const alphabet = "abc";
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const first: string[] = [];
    for (let i = nextInt(rng, 10); i > 0; i--) {
      first.push(alphabet.charAt(nextInt(rng, alphabet.length)));
    }
    const second: string[] = [];
    for (let i = nextInt(rng, 10); i > 0; i--) {
      second.push(alphabet.charAt(nextInt(rng, alphabet.length)));
    }
    result = longestCommonSequence(first, second);
    const found = occursIn(result, second) && occursIn(result, first);
    if (result.length !== longestCommonByBruteForce(first, second) || !found) {
      bad.push(`${fmt(first)} vs ${fmt(second)}`);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    "1500 seeded random histories: the length equals the brute-force maximum " +
      `and the run really occurs in both | Bad: ${bad.length === 0 ? "[]" : bad[0]}`,
  );

  testNumber++;
  const first: string[] = [];
  const second: string[] = [];
  for (let i = 0; i < 1500; i++) {
    first.push(`/page${i % 50}`);
    second.push(`/page${(i + 7) % 50}`);
  }
  result = longestCommonSequence(first, second);
  check(
    testNumber,
    result.length === 1493,
    `two 1500-click histories in O(n*m) with a single row of memory | Got length ${result.length}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
