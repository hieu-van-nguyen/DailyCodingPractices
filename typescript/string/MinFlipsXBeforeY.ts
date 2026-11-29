/*
 * This problem was asked by LinkedIn.
 *
 * You are given a string consisting of the letters x and y, such as
 * xyxxxyxyy. In addition, you have an operation called flip, which changes a
 * single x to y or vice versa.
 *
 * Determine how many times you would need to apply this operation to ensure
 * that all x's come before all y's. In the preceding example, it suffices to
 * flip the second and sixth characters, so you should return 2.
 */

export {};

/**
 * The finished string must look like x...xy...y: some split point, all x before it and all y after it.
 * Splitting after position i costs (number of y's in the prefix, each flipped to x) + (number of x's in the
 * suffix, each flipped to y). Scan once, tracking the y's seen so far and the x's still ahead, and take the
 * cheapest split (including the two extremes: all x's, and all y's).
 *
 * Characters other than 'x' and 'y' throw an Error. The empty string needs no flips.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function minFlips(text: string): number {
  let xAhead = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c !== "x" && c !== "y") {
      throw new Error("the string may contain only 'x' and 'y'");
    }
    if (c === "x") {
      xAhead++;
    }
  }
  let yBehind = 0;
  let best = xAhead; // split before everything: flip every x to y
  for (let i = 0; i < text.length; i++) {
    if (text.charAt(i) === "x") {
      xAhead--;
    } else {
      yBehind++;
    }
    best = Math.min(best, yBehind + xAhead);
  }
  return best;
}

/** Independent oracle: compare against every target string of the form x^i y^(n-i). */
function minFlipsByBruteForce(text: string): number {
  const n = text.length;
  let best = Number.MAX_SAFE_INTEGER;
  for (let i = 0; i <= n; i++) {
    let differences = 0;
    for (let j = 0; j < n; j++) {
      const target = j < i ? "x" : "y";
      if (text.charAt(j) !== target) {
        differences++;
      }
    }
    best = Math.min(best, differences);
  }
  return best;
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
  const texts: string[] = ["xyxxxyxyy", "", "x", "y", "xxyy", "yyxx", "yx", "xxxx", "yyyy", "yxyxyx"];
  const expecteds: number[] = [2, 0, 0, 0, 0, 2, 1, 0, 0, 3];
  let testNumber = 0;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    const result = minFlips(texts[i]);
    check(testNumber, result === expecteds[i] && result === minFlipsByBruteForce(texts[i]), `"${texts[i]}" | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const bad: string[] = [];
  let total = 0;
  for (let n = 0; n <= 10; n++) {
    for (let mask = 0; mask < 1 << n; mask++) {
      let text = "";
      for (let bit = 0; bit < n; bit++) {
        text += ((mask >> bit) & 1) === 0 ? "x" : "y";
      }
      total++;
      if (minFlips(text) !== minFlipsByBruteForce(text)) {
        bad.push(text);
      }
    }
  }
  check(testNumber, bad.length === 0 && total === 2047, `all 2047 strings of length 0-10 match the brute force | Bad: [${bad.slice(0, 3).join(", ")}]`);

  testNumber++;
  let threw = false;
  try {
    minFlips("xyz");
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(testNumber, threw, "other characters throw IllegalArgumentException");

  testNumber++;
  check(testNumber, minFlips("yx".repeat(100_000)) === 100_000, "200000 characters in linear time");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
