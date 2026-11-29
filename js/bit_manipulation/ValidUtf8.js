/*
 * This problem was asked by Google.
 *
 * UTF-8 is a character encoding that maps each symbol to one, two, three, or
 * four bytes.
 *
 * For example, the Euro sign, (U+20AC), corresponds to the three bytes 11100010
 * 10000010 10101100. The rules for mapping characters are as follows:
 *
 * For a single-byte character, the first bit must be zero.
 * For an n-byte character, the first byte starts with n ones and a zero. The
 * other n - 1 bytes all start with 10.
 * Visually, this can be represented as follows.
 *
 *  Bytes   |           Byte format
 * -----------------------------------------------
 *    1     | 0xxxxxxx
 *    2     | 110xxxxx 10xxxxxx
 *    3     | 1110xxxx 10xxxxxx 10xxxxxx
 *    4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
 * Write a program that takes in an array of integers representing byte values,
 * and returns whether it is a valid UTF-8 encoding.
 */

"use strict";

/**
 * Returns whether the array of byte values is a valid UTF-8 encoding.
 *
 * Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
 * With masks:
 *   - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
 *     characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
 *     10xxxxxx, or 11111xxx) cannot start a character;
 *   - expecting a continuation byte: it must match 10xxxxxx.
 * Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
 * characters and is valid.
 *
 * This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
 * decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
 * U+10FFFF, because the prompt's rules allow them.
 *
 * Every element must be an integer in 0..255, otherwise RangeError (that is not a byte at all, as opposed
 * to an invalid encoding). As in the Python version the check happens while scanning, so an invalid encoding
 * found earlier returns false before a later non-byte element is looked at.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isValidUtf8(data) {
  let needed = 0;
  for (const value of data) {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError(`${value} is not a byte value`);
    }
    if (needed !== 0) {
      if ((value & 0xc0) !== 0x80) {
        return false;
      }
      needed--;
    } else if ((value & 0x80) === 0x00) {
      continue;
    } else if ((value & 0xe0) === 0xc0) {
      needed = 1;
    } else if ((value & 0xf0) === 0xe0) {
      needed = 2;
    } else if ((value & 0xf8) === 0xf0) {
      needed = 3;
    } else {
      return false;
    }
  }
  return needed === 0;
}

const TABLE = new RegExp(
  "^(?:[\\x00-\\x7f]|[\\xc0-\\xdf][\\x80-\\xbf]|[\\xe0-\\xef][\\x80-\\xbf]{2}|[\\xf0-\\xf7][\\x80-\\xbf]{3})*$",
);

/** Independent oracle: the prompt's table written as a regular expression over raw bytes (as Latin-1 chars). */
function isValidUtf8ByRegex(data) {
  let raw = "";
  for (const value of data) {
    raw += String.fromCharCode(value);
  }
  return TABLE.test(raw);
}

/** Node's strict (fatal) UTF-8 decoder, used only as a cross-check in the tests. */
function isValidUtf8Strict(data) {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(data));
    return true;
  } catch (e) {
    return false;
  }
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

/** Seeded PRNG (mulberry32) standing in for java.util.Random. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    if (bound === undefined) return this.nextUint32() | 0;
    return Math.floor(this.nextDouble() * bound);
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextBoolean() {
    return this.nextUint32() >= 0x80000000;
  }
}

function unsigned(bytes) {
  return Array.from(bytes, (b) => b & 0xff);
}

function runTests() {
  const MIN_VALUE = -2147483648;
  const MAX_VALUE = 2147483647;
  const encoder = new TextEncoder();

  const euro = [0b11100010, 0b10000010, 0b10101100];
  check(1, isValidUtf8(euro), "the prompt's Euro sign | Expected: true");
  check(2, isValidUtf8(unsigned(encoder.encode("\u20AC"))), "the bytes JS produces for the Euro sign match");

  const cases = [
    ["empty array", [], true],
    ["ASCII", [72, 105], true],
    ["two-byte character", [0xc3, 0xa9], true],
    ["four-byte character", [0xf0, 0x9f, 0x98, 0x80], true],
    ["mixed lengths", [0x41, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80, 0x7a], true],
    ["stray continuation byte", [0x80], false],
    ["continuation byte after ASCII", [0x41, 0xa9], false],
    ["truncated 2-byte character", [0xc3], false],
    ["truncated 3-byte character", [0xe2, 0x82], false],
    ["truncated 4-byte at the end", [0x41, 0xf0, 0x9f, 0x98], false],
    ["lead byte where a continuation is needed", [0xe2, 0x82, 0x41], false],
    ["5-byte lead 11111000", [0xf8, 0x80, 0x80, 0x80, 0x80], false],
    ["0xFF", [0xff], false],
    ["two lead bytes in a row", [0xc3, 0xc3, 0xa9], false],
    ["too many continuation bytes", [0xc3, 0xa9, 0xa9], false],
  ];
  let number = 2;
  for (const c of cases) {
    number++;
    const result = isValidUtf8(c[1]);
    const expected = c[2];
    check(number, result === expected, `${c[0]} | Expected: ${expected}, Got: ${result}`);
  }

  number++;
  check(
    number,
    isValidUtf8([0xc0, 0x80]) && !isValidUtf8Strict([0xc0, 0x80]),
    "documented leniency: the overlong C0 80 matches the prompt's table, though the strict decoder rejects it",
  );

  // The Python version also rejects non-int elements (1.5, "a", None); here only out-of-range values (and
  // non-integers) are tested, all of which must raise RangeError.
  number++;
  let accepted = 0;
  for (const data of [[256], [-1], [MAX_VALUE], [MIN_VALUE], [1.5]]) {
    if (!throwsError(() => isValidUtf8(data), RangeError)) accepted++;
  }
  check(
    number,
    accepted === 0,
    `non-byte values raise RangeError (type checks of the Python test are covered by the integer check) | Accepted: ${accepted}`,
  );

  const rng = new Random(101);
  const pool = [
    0x00, 0x41, 0x7f, 0x80, 0xa9, 0xbf, 0xc0, 0xc3, 0xdf, 0xe0, 0xe2, 0xef, 0xf0, 0xf4, 0xf7, 0xf8, 0xff, 0x82,
    0xac, 0x9f, 0x98,
  ];

  number++;
  let bad = 0;
  let validCount = 0;
  let invalidCount = 0;
  for (let round = 0; round < 5000; round++) {
    const data = new Array(rng.nextInt(7));
    for (let i = 0; i < data.length; i++) {
      data[i] = pool[rng.nextInt(pool.length)];
    }
    const result = isValidUtf8(data);
    if (result) validCount++;
    else invalidCount++;
    if (result !== isValidUtf8ByRegex(data)) bad++;
  }
  check(
    number,
    bad === 0 && validCount > 300 && invalidCount > 300,
    `5000 seeded random byte arrays equal the regex form of the prompt's table (${validCount} valid, ${invalidCount} invalid) | Bad: ${bad}`,
  );

  number++;
  const widePool = pool.slice();
  for (let i = 0; i < 256; i++) {
    widePool.push(i);
  }
  bad = 0;
  let strictAccepts = 0;
  let lenientOnly = 0;
  for (let round = 0; round < 3000; round++) {
    const data = new Array(rng.nextInt(6));
    for (let i = 0; i < data.length; i++) {
      data[i] = widePool[rng.nextInt(widePool.length)];
    }
    const ours = isValidUtf8(data);
    const strict = isValidUtf8Strict(data);
    if (strict) strictAccepts++;
    if (ours && !strict) lenientOnly++;
    if (strict && !ours) bad++;
  }
  check(
    number,
    bad === 0 && strictAccepts > 100 && lenientOnly > 0,
    `anything the strict decoder accepts is accepted here (${strictAccepts} such arrays; ${lenientOnly} accepted only by the more lenient structural check) | Bad: ${bad}`,
  );

  number++;
  bad = 0;
  for (let round = 0; round < 1000; round++) {
    let text = "";
    const length = rng.nextInt(7);
    for (let i = 0; i < length; i++) {
      let codePoint;
      switch (rng.nextInt(4)) {
        case 0:
          codePoint = 0x20 + rng.nextInt(0x7e - 0x20 + 1);
          break;
        case 1:
          codePoint = 0xa0 + rng.nextInt(0x7ff - 0xa0 + 1);
          break;
        case 2:
          codePoint = 0x800 + rng.nextInt(0xd7ff - 0x800 + 1);
          break;
        default:
          codePoint = 0x10000 + rng.nextInt(0x10ffff - 0x10000 + 1);
      }
      text += String.fromCodePoint(codePoint);
    }
    if (!isValidUtf8(unsigned(encoder.encode(text)))) bad++;
  }
  check(number, bad === 0, `1000 random strings encoded by the JS encoder are accepted | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
