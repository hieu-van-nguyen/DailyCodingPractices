/*
 * This problem was asked by Yahoo.
 *
 * You are given a string of length N and a parameter k. The string can be
 * manipulated by taking one of the first k letters and moving it to the end.
 *
 * Write a program to determine the lexicographically smallest string that can
 * be created after an unlimited number of moves.
 *
 * For example, suppose we are given the string daily and k = 1. The best we
 * can create in this case is ailyd
 */

export {};

/**
 * Two cases.
 * - k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
 *   rotation. So the answer is the smallest rotation. It is found in linear time with the classic
 *   two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).
 * - k >= 2: any letter among the first two can be sent to the end, which is enough to perform an
 *   adjacent swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted,
 *   rotate back), so every permutation is reachable and the answer is just the letters sorted. A larger k only
 *   adds moves.
 *
 * k larger than the string is treated as the string's length. k < 1 throws an Error.
 * Characters are compared as UTF-16 units.
 *
 * Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
 * Space Complexity: O(N)
 */
function smallestString(text: string, k: number): string {
  if (k < 1) {
    throw new Error("k must be at least 1");
  }
  const n = text.length;
  if (n < 2) {
    return text;
  }
  if (k >= 2) {
    const letters = text.split(""); // split("") yields UTF-16 units; default sort compares UTF-16 units
    letters.sort();
    return letters.join("");
  }

  let i = 0;
  let j = 1;
  let length = 0; // candidate starts i and j, `length` matched characters so far
  while (i < n && j < n && length < n) {
    const a = text.charCodeAt((i + length) % n);
    const b = text.charCodeAt((j + length) % n);
    if (a === b) {
      length++;
      continue;
    }
    if (a > b) {
      i += length + 1;
    } else {
      j += length + 1;
    }
    if (i === j) {
      j++;
    }
    length = 0;
  }
  const start = Math.min(i, j);
  return text.substring(start) + text.substring(0, start);
}

/** Independent oracle: breadth-first search over every string reachable by the moves. */
function smallestStringBySearch(text: string, k: number): string {
  const seen = new Set<string>();
  seen.add(text);
  let frontier: string[] = [text];
  while (frontier.length > 0) {
    const next: string[] = [];
    for (const current of frontier) {
      for (let index = 0; index < Math.min(k, current.length); index++) {
        const moved = current.substring(0, index) + current.substring(index + 1) + current.charAt(index);
        if (!seen.has(moved)) {
          seen.add(moved);
          next.push(moved);
        }
      }
    }
    frontier = next;
  }
  let best = text;
  for (const s of seen) {
    if (s < best) {
      best = s;
    }
  }
  return best;
}

// --- Seeded random (the stream differs from java.util.Random) ---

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

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  let result = smallestString("daily", 1);
  check(1, result === "ailyd", `prompt example: daily, k = 1 | Expected: ailyd, Got: ${result}`);

  result = smallestString("daily", 2);
  check(2, result === "adily", `k = 2 allows any order: the letters sorted | Expected: adily, Got: ${result}`);

  const texts = ["", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"];
  const ks = [1, 1, 1, 1, 2, 1, 1, 1, 1, 100];
  const expecteds = ["", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"];
  let testNumber = 2;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    result = smallestString(texts[i], ks[i]);
    const ok =
      result === expecteds[i] &&
      expecteds[i] === smallestStringBySearch(texts[i], Math.min(ks[i], Math.max(texts[i].length, 1)));
    check(testNumber, ok, `'${texts[i]}', k=${ks[i]} | Expected: '${expecteds[i]}', Got: '${result}'`);
  }

  testNumber++;
  let rejected = false;
  try {
    smallestString("abc", 0);
  } catch (e: unknown) {
    rejected = e instanceof Error;
  }
  check(testNumber, rejected, "k < 1 raises IllegalArgumentException");

  testNumber++;
  const rng = mulberry32(154);
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + nextInt(rng, 3);
    let text = "";
    const length = nextInt(rng, 8);
    for (let i = 0; i < length; i++) {
      text += String.fromCharCode(97 + nextInt(rng, alphabet));
    }
    const k = 1 + nextInt(rng, 4);
    if (smallestString(text, k) !== smallestStringBySearch(text, k)) {
      bad.push(`${text}/${k}`);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `1500 seeded random strings and values of k match the exhaustive search over reachable strings | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  testNumber++;
  const bigParts: string[] = [];
  for (let i = 0; i < 200_000; i++) {
    bigParts.push(String.fromCharCode(97 + nextInt(rng, 2)));
  }
  const big = bigParts.join("");
  const rotation = smallestString(big, 1);
  check(
    testNumber,
    rotation.length === big.length && (big + big).includes(rotation) && rotation <= big,
    "200000 characters, k = 1, in linear time: a rotation no larger than the original",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
