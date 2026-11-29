/*
 * This problem was asked by Amazon.
 *
 * Run-length encoding is a fast and simple method of encoding strings. The
 * basic idea is to represent repeated successive characters as a single
 * count and character. For example, the string "AAAABBBCCDAA" would be
 * encoded as "4A3B2C1D2A".
 *
 * Implement run-length encoding and decoding. You can assume the string to
 * be encoded have no digits and consists solely of alphabetic characters.
 * You can assume the string to be decoded is valid.
 */

export {};

/**
 * Single pass, tracking the current run's character and length; flush "<count><char>" to the
 * output whenever the run breaks (or at the end of the string).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function encode(s: string): string {
  if (s.length === 0) {
    return "";
  }

  const parts: string[] = [];
  let current = s.charAt(0);
  let count = 1;

  for (let i = 1; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === current) {
      count++;
    } else {
      parts.push(String(count), current);
      current = c;
      count = 1;
    }
  }

  parts.push(String(count), current);
  return parts.join("");
}

const INT_MAX = 2147483647;

/**
 * Single pass, accumulating consecutive digit characters into a (possibly multi-digit) count before reading
 * the single letter that terminates the run and repeating it that many times. A count that does not fit a
 * 32-bit int (the decoded text could not exist anyway) throws an Error. Only ASCII digits count as digits.
 *
 * Time Complexity: O(n) where n is the length of the decoded output
 * Space Complexity: O(n)
 */
function decode(s: string): string {
  const parts: string[] = [];
  let count = 0;

  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c >= "0" && c <= "9") {
      const next = count * 10 + (c.charCodeAt(0) - 48); // exact: stays far below 2^53 before the check
      if (next > INT_MAX) {
        throw new Error("run length too large");
      }
      count = next;
    } else {
      parts.push(c.repeat(count));
      count = 0;
    }
  }

  return parts.join("");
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
  const encodeCases: string[][] = [
    ["AAAABBBCCDAA", "4A3B2C1D2A"],
    ["", ""],
    ["A", "1A"],
    ["ABCD", "1A1B1C1D"],
    ["AAAAAAAAAAAA", "12A"], // 12 As -- exercises multi-digit counts
  ];

  let testNumber = 0;
  for (const c of encodeCases) {
    testNumber++;
    const result = encode(c[0]);
    check(testNumber, result === c[1], `Encode | Input: '${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  const decodeCases: string[][] = [
    ["4A3B2C1D2A", "AAAABBBCCDAA"],
    ["", ""],
    ["1A", "A"],
    ["1A1B1C1D", "ABCD"],
    ["12A", "AAAAAAAAAAAA"], // multi-digit count must be accumulated, not just the last digit
  ];

  for (const c of decodeCases) {
    testNumber++;
    const result = decode(c[0]);
    check(testNumber, result === c[1], `Decode | Input: '${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  testNumber++;
  const rng = mulberry32(88);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    let text = "";
    const length = nextInt(rng, 40);
    for (let i = 0; i < length; i++) {
      text += String.fromCharCode(65 + nextInt(rng, 3));
    }
    if (decode(encode(text)) !== text) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `2000 seeded random strings survive decode(encode(s)) | Bad: ${bad}`);

  testNumber++;
  const run = "Z".repeat(100_000) + "Y";
  check(
    testNumber,
    encode(run) === "100000Z1Y" && decode("100000Z1Y") === run,
    "a run of 100000 characters round-trips (multi-digit count)",
  );

  testNumber++;
  let rejected: boolean;
  try {
    decode("99999999999A");
    rejected = false;
  } catch (e: unknown) {
    rejected = e instanceof Error;
  }
  check(testNumber, rejected, "a run length beyond an int throws IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
