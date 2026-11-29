/*
 * This problem was asked by Facebook.
 *
 * Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
 *
 * Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
 *
 * Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
 *
 * For example, for the following scores you should return True, since they correspond to the secret code 123456:
 *
 * {175286: 2, 293416: 3, 654321: 0}
 * However, it is impossible for any key to result in the following scores, so in this case you should return False:
 *
 * {123456: 4, 345678: 4, 567890: 4}
 */

"use strict";

const CODE_LENGTH = 6;

/**
 * Backtracking over the six positions of the secret, left to right, trying each unused digit. For every guess
 * we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead to the
 * required score: matches so far > score (already too many), or matches so far + positions left < score
 * (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
 * 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
 * number: distinct digits, no leading zero.
 *
 * `guesses` is either an array of [guess, score] pairs (so the same guess may appear twice with different
 * scores) or a Map {guess: score} as in the prompt (the Java overloads); each guess must be a six-digit
 * integer (100000..999999, digits may repeat in a guess) and each score a count from 0 to 6, and each pair
 * must have exactly two entries, otherwise RangeError. Returns a consistent code, or null if no code exists.
 *
 * Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
 * Space Complexity: O(G)
 */
function findCode(guesses) {
  const pairs = guesses instanceof Map ? Array.from(guesses.entries()) : guesses;
  const count = pairs.length;
  const digitsOf = new Array(count);
  const scores = new Array(count);
  for (let g = 0; g < count; g++) {
    const pair = pairs[g];
    if (pair === null || pair === undefined || pair.length !== 2) {
      throw new RangeError("each entry must be a [guess, score] pair");
    }
    const guess = pair[0];
    const score = pair[1];
    if (!Number.isInteger(guess) || guess < 100000 || guess > 999999) {
      throw new RangeError(`guess must be a six-digit integer, got ${guess}`);
    }
    if (!Number.isInteger(score) || score < 0 || score > CODE_LENGTH) {
      throw new RangeError(`score must be between 0 and ${CODE_LENGTH}, got ${score}`);
    }
    const text = String(guess);
    digitsOf[g] = new Array(CODE_LENGTH);
    for (let i = 0; i < CODE_LENGTH; i++) {
      digitsOf[g][i] = text.charCodeAt(i) - 48;
    }
    scores[g] = score;
  }

  const matches = new Array(count).fill(0);
  const code = new Array(CODE_LENGTH).fill(0);
  const used = new Array(10).fill(false);
  if (!place(0, digitsOf, scores, matches, code, used)) {
    return null;
  }
  let value = 0;
  for (const digit of code) {
    value = value * 10 + digit;
  }
  return value;
}

function place(position, digitsOf, scores, matches, code, used) {
  if (position === CODE_LENGTH) {
    for (let g = 0; g < scores.length; g++) {
      if (matches[g] !== scores[g]) {
        return false;
      }
    }
    return true;
  }
  const leftAfter = CODE_LENGTH - position - 1;
  for (let digit = 0; digit < 10; digit++) {
    if (used[digit] || (position === 0 && digit === 0)) {
      continue;
    }
    let ok = true;
    for (let g = 0; g < scores.length; g++) {
      if (digitsOf[g][position] === digit) {
        matches[g]++;
      }
    }
    for (let g = 0; g < scores.length; g++) {
      if (matches[g] > scores[g] || matches[g] + leftAfter < scores[g]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      used[digit] = true;
      code[position] = digit;
      if (place(position + 1, digitsOf, scores, matches, code, used)) {
        return true;
      }
      used[digit] = false;
    }
    for (let g = 0; g < scores.length; g++) {
      if (digitsOf[g][position] === digit) {
        matches[g]--;
      }
    }
  }
  return false;
}

/** True if some secret code could have produced all of the scores (array-of-pairs or Map form). */
function isConsistent(guesses) {
  return findCode(guesses) !== null;
}

/**
 * Independent oracle: test every code (arrangements of 6 distinct digits, no leading zero) against every
 * guess.
 */
function isConsistentByBruteForce(guesses) {
  const pairs = Array.from(guesses.entries());
  return bruteForce(new Array(CODE_LENGTH).fill(0), 0, new Array(10).fill(false), pairs);
}

function bruteForce(code, position, used, pairs) {
  if (position === CODE_LENGTH) {
    for (const pair of pairs) {
      if (score(code, pair[0]) !== pair[1]) {
        return false;
      }
    }
    return true;
  }
  for (let digit = position === 0 ? 1 : 0; digit < 10; digit++) {
    if (used[digit]) {
      continue;
    }
    used[digit] = true;
    code[position] = digit;
    if (bruteForce(code, position + 1, used, pairs)) {
      return true;
    }
    used[digit] = false;
  }
  return false;
}

function score(code, guess) {
  const text = String(guess);
  let matched = 0;
  for (let i = 0; i < CODE_LENGTH; i++) {
    if (text.charCodeAt(i) - 48 === code[i]) {
      matched++;
    }
  }
  return matched;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

/** Fisher-Yates shuffle driven by the seeded generator (Collections.shuffle(list, rng)). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function mapOf(...keyValues) {
  const result = new Map();
  for (let i = 0; i < keyValues.length; i += 2) {
    result.set(keyValues[i], keyValues[i + 1]);
  }
  return result;
}

function pairsOf(...keyValues) {
  const result = [];
  for (let i = 0; i < keyValues.length; i += 2) {
    result.push([keyValues[i], keyValues[i + 1]]);
  }
  return result;
}

function mapToString(map) {
  return `{${Array.from(map.entries()).map(([k, v]) => `${k}=${v}`).join(", ")}}`;
}

function runTests() {
  const first = mapOf(175286, 2, 293416, 3, 654321, 0);
  const result = findCode(first);
  check(1, isConsistent(first) && result !== null, `prompt example 1: consistent (123456 works) | Got: ${result}`);

  let checks = result !== null;
  if (result !== null) {
    const code = new Array(CODE_LENGTH).fill(0);
    const codeText = String(result);
    const seen = new Array(10).fill(false);
    let distinct = codeText.length === CODE_LENGTH;
    for (let i = 0; distinct && i < CODE_LENGTH; i++) {
      code[i] = codeText.charCodeAt(i) - 48;
      distinct = !seen[code[i]];
      seen[code[i]] = true;
    }
    for (const [guess, expectedScore] of first.entries()) {
      checks = checks && score(code, guess) === expectedScore;
    }
    checks = checks && distinct;
  }
  check(2, checks, `the code returned reproduces every score and has six distinct digits | Code: ${result}`);

  const second = mapOf(123456, 4, 345678, 4, 567890, 4);
  check(3, !isConsistent(second) && findCode(second) === null, "prompt example 2: impossible");

  const perfect = findCode(mapOf(123456, 6));
  check(4, isConsistent(new Map()) && isConsistent(mapOf(123456, 6)) && perfect !== null && perfect === 123456,
    "no guesses, or a perfect score, are consistent");

  check(5, !isConsistent(pairsOf(123456, 6, 123456, 5)) && isConsistent(pairsOf(123456, 5)),
    "the same guess with two different scores is rejected, while a lone score of 5 is possible "
      + "(the sixth digit comes from 0, 7, 8 or 9)");

  check(6, !isConsistent(mapOf(112233, 6)) && isConsistent(mapOf(112233, 2)),
    "a guess with repeated digits can never score 6 but can score less");

  let testNumber = 6;
  // Python also rejects a str guess and a float score; here a non-integer guess/score is rejected too, and a
  // pair of the wrong length is covered as well.
  const malformed = [
    pairsOf(12345, 1), pairsOf(1234567, 1), pairsOf(123456, 7), pairsOf(123456, -1), pairsOf(-12345, 1),
    [[123456]],
  ];
  const errors = [];
  for (const bad of malformed) {
    if (!throwsError(() => findCode(bad), RangeError)) {
      errors.push(bad[0].length > 0 ? String(bad[0][0]) : "?");
    }
  }
  testNumber++;
  check(testNumber, errors.length === 0,
    `malformed guesses or scores raise RangeError (IllegalArgument) | Accepted: [${errors.join(", ")}]`);

  const rng = new Random(165);
  testNumber++;
  let bad = [];
  for (let round = 0; round < 300; round++) {
    const secret = new Array(CODE_LENGTH).fill(0);
    secret[0] = 1 + rng.nextInt(9);
    const pool = [];
    for (let d = 0; d < 10; d++) {
      if (d !== secret[0]) {
        pool.push(d);
      }
    }
    shuffle(pool, rng);
    for (let i = 1; i < CODE_LENGTH; i++) {
      secret[i] = pool[i - 1];
    }
    const guesses = new Map();
    const games = 1 + rng.nextInt(5);
    for (let k = 0; k < games; k++) {
      let guess = 1 + rng.nextInt(9);
      for (let i = 1; i < CODE_LENGTH; i++) {
        guess = guess * 10 + rng.nextInt(10);
      }
      guesses.set(guess, score(secret, guess));
    }
    if (!isConsistent(guesses)) {
      bad.push(mapToString(guesses));
    }
  }
  check(testNumber, bad.length === 0,
    `300 seeded random games generated from a hidden secret are all reported consistent | Bad: [${bad.slice(0, 1).join(", ")}]`);

  testNumber++;
  bad = [];
  let inconsistent = 0;
  for (let round = 0; round < 40; round++) {
    const guesses = new Map();
    const games = 2 + rng.nextInt(3);
    for (let k = 0; k < games; k++) {
      guesses.set(100000 + rng.nextInt(900000), rng.nextInt(6));
    }
    const expected = isConsistentByBruteForce(guesses);
    if (!expected) {
      inconsistent++;
    }
    if (isConsistent(guesses) !== expected) {
      bad.push(mapToString(guesses));
    }
  }
  check(testNumber, bad.length === 0,
    `40 seeded random score sets (so ${inconsistent} are impossible) match the exhaustive check over all codes | Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
