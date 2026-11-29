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

"use strict";

/**
 * Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
 * length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
 * when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
 * and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
 * in user1. Returns an empty array when the histories share no URL.
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(m)
 */
function longestCommonSequence(user1, user2) {
  let bestLength = 0;
  let bestEnd = 0;
  let previous = new Array(user2.length + 1).fill(0);
  for (let i = 1; i <= user1.length; i++) {
    const url = user1[i - 1];
    const current = new Array(user2.length + 1).fill(0);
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

function occursIn(piece, history) {
  for (let k = 0; k + piece.length <= history.length; k++) {
    let same = true;
    for (let t = 0; t < piece.length; t++) {
      if (history[k + t] !== piece[t]) {
        same = false;
        break;
      }
    }
    if (same) {
      return true;
    }
  }
  return false;
}

/** Independent oracle: the length of the longest user1 slice that occurs as a slice of user2. */
function longestCommonByBruteForce(user1, user2) {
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

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function str(arr) {
  return `[${arr.join(", ")}]`;
}

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function runTests() {
  const user1 = ["/home", "/register", "/login", "/user", "/one", "/two"];
  const user2 = ["/home", "/red", "/login", "/user", "/one", "/pink"];
  let result = longestCommonSequence(user1, user2);
  check(1, arraysEqual(result, ["/login", "/user", "/one"]), `prompt example | Got: ${str(result)}`);

  const testCases = [
    [[], [], []],
    [["a"], [], []],
    [["a"], ["b"], []],
    [["a"], ["a"], ["a"]],
    [["a", "b"], ["b", "a"], ["a"]],
    [["a", "b", "c"], ["a", "b", "c"], ["a", "b", "c"]],
    [["a", "b", "c", "d"], ["b", "c"], ["b", "c"]],
    [["a", "x", "b", "c"], ["a", "b", "c"], ["b", "c"]],               // a gap breaks contiguity
    [["a", "b", "x", "c", "d"], ["a", "b", "y", "c", "d"], ["a", "b"]], // tie: the first run in user1
    [["a", "a", "a"], ["a", "a"], ["a", "a"]],
  ];
  let testNumber = 1;
  for (const testCase of testCases) {
    testNumber++;
    const [first, second, expected] = testCase;
    result = longestCommonSequence(first, second);
    check(testNumber, arraysEqual(result, expected),
      `${str(first)} vs ${str(second)} | Expected: ${str(expected)}, Got: ${str(result)}`);
  }

  testNumber++;
  const rng = new Random(191);
  const alphabet = "abc";
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const first = [];
    for (let i = rng.nextInt(10); i > 0; i--) {
      first.push(alphabet[rng.nextInt(alphabet.length)]);
    }
    const second = [];
    for (let i = rng.nextInt(10); i > 0; i--) {
      second.push(alphabet[rng.nextInt(alphabet.length)]);
    }
    result = longestCommonSequence(first, second);
    const found = occursIn(result, second) && occursIn(result, first);
    if (result.length !== longestCommonByBruteForce(first, second) || !found) {
      bad.push(`${str(first)} vs ${str(second)}`);
    }
  }
  check(testNumber, bad.length === 0, "1500 seeded random histories: the length equals the brute-force maximum "
    + `and the run really occurs in both | Bad: ${bad.length === 0 ? "[]" : bad[0]}`);

  testNumber++;
  const first = [];
  const second = [];
  for (let i = 0; i < 1500; i++) {
    first.push("/page" + (i % 50));
    second.push("/page" + ((i + 7) % 50));
  }
  result = longestCommonSequence(first, second);
  check(testNumber, result.length === 1493,
    `two 1500-click histories in O(n*m) with a single row of memory | Got length ${result.length}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
