/*
 * This problem was asked by Google.
 *
 * UTF-8 is a character encoding that maps each symbol to one, two, three, or
 * four bytes.
 *
 * For example, the Euro sign, €, corresponds to the three bytes 11100010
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

export {};

/**
 * Returns whether the array of byte values is a valid UTF-8 encoding.
 *
 * Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
 * With masks:
 * - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
 *   characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
 *   10xxxxxx, or 11111xxx) cannot start a character;
 * - expecting a continuation byte: it must match 10xxxxxx.
 *
 * Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
 * characters and is valid.
 *
 * This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
 * decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
 * U+10FFFF, because the prompt's rules allow them.
 *
 * Every element must be an integer in 0..255, otherwise an Error is thrown (that is not a
 * byte at all, as opposed to an invalid encoding). As in the Python version the check happens while scanning,
 * so an invalid encoding found earlier returns false before a later non-byte element is looked at.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isValidUtf8(data: number[]): boolean {
  let needed = 0;
  for (const value of data) {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new Error(`${value} is not a byte value`);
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

const TABLE = /^(?:[\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*$/;

/** Independent oracle: the prompt's table written as a regular expression over raw bytes (as Latin-1 chars). */
function isValidUtf8ByRegex(data: number[]): boolean {
  let raw = "";
  for (const value of data) {
    raw += String.fromCharCode(value);
  }
  return TABLE.test(raw);
}

/** The runtime's strict UTF-8 decoder (fatal TextDecoder), used only as a cross-check in the tests. */
function isValidUtf8Strict(data: number[]): boolean {
  const bytes = Uint8Array.from(data, (v) => v & 0xff);
  try {
    new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    return true;
  } catch (e: unknown) {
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

function unsigned(bytes: Uint8Array): number[] {
  return Array.from(bytes);
}

// Seeded PRNG (the stream differs from Java's Random).
function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

interface Case {
  name: string;
  data: number[];
  expected: boolean;
}

function main(): void {
  const euro = [0b11100010, 0b10000010, 0b10101100];
  check(1, isValidUtf8(euro), "the prompt's Euro sign | Expected: true");
  check(2, isValidUtf8(unsigned(new TextEncoder().encode("\u20ac"))), "the bytes JavaScript produces for the Euro sign match");

  const cases: Case[] = [
    { name: "empty array", data: [], expected: true },
    { name: "ASCII", data: [72, 105], expected: true },
    { name: "two-byte character", data: [0xc3, 0xa9], expected: true },
    { name: "four-byte character", data: [0xf0, 0x9f, 0x98, 0x80], expected: true },
    { name: "mixed lengths", data: [0x41, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80, 0x7a], expected: true },
    { name: "stray continuation byte", data: [0x80], expected: false },
    { name: "continuation byte after ASCII", data: [0x41, 0xa9], expected: false },
    { name: "truncated 2-byte character", data: [0xc3], expected: false },
    { name: "truncated 3-byte character", data: [0xe2, 0x82], expected: false },
    { name: "truncated 4-byte at the end", data: [0x41, 0xf0, 0x9f, 0x98], expected: false },
    { name: "lead byte where a continuation is needed", data: [0xe2, 0x82, 0x41], expected: false },
    { name: "5-byte lead 11111000", data: [0xf8, 0x80, 0x80, 0x80, 0x80], expected: false },
    { name: "0xFF", data: [0xff], expected: false },
    { name: "two lead bytes in a row", data: [0xc3, 0xc3, 0xa9], expected: false },
    { name: "too many continuation bytes", data: [0xc3, 0xa9, 0xa9], expected: false },
  ];
  let number = 2;
  for (const c of cases) {
    number++;
    const result = isValidUtf8(c.data);
    check(number, result === c.expected, `${c.name} | Expected: ${c.expected}, Got: ${result}`);
  }

  number++;
  check(
    number,
    isValidUtf8([0xc0, 0x80]) && !isValidUtf8Strict([0xc0, 0x80]),
    "documented leniency: the overlong C0 80 matches the prompt's table, though the strict decoder rejects it",
  );

  // The Python version also rejects non-int elements (1.5, "a", None); a number[] of integers cannot hold those
  // meaningfully, so only out-of-range values remain to be tested.
  number++;
  let accepted = 0;
  for (const data of [[256], [-1], [2147483647], [-2147483648]]) {
    try {
      isValidUtf8(data);
      accepted++;
    } catch (expected: unknown) {
      // expected
    }
  }
  check(number, accepted === 0, `non-byte values raise IllegalArgumentException (type checks of the Python test do not apply to int[]) | Accepted: ${accepted}`);

  const rng = mulberry32(101);
  const pool = [0x00, 0x41, 0x7f, 0x80, 0xa9, 0xbf, 0xc0, 0xc3, 0xdf, 0xe0, 0xe2, 0xef, 0xf0, 0xf4, 0xf7, 0xf8, 0xff, 0x82, 0xac, 0x9f, 0x98];

  number++;
  let bad = 0;
  let validCount = 0;
  let invalidCount = 0;
  for (let round = 0; round < 5000; round++) {
    const data: number[] = [];
    const length = nextInt(rng, 7);
    for (let i = 0; i < length; i++) {
      data.push(pool[nextInt(rng, pool.length)]);
    }
    const result = isValidUtf8(data);
    if (result) {
      validCount++;
    } else {
      invalidCount++;
    }
    if (result !== isValidUtf8ByRegex(data)) {
      bad++;
    }
  }
  check(
    number,
    bad === 0 && validCount > 300 && invalidCount > 300,
    `5000 seeded random byte arrays equal the regex form of the prompt's table (${validCount} valid, ${invalidCount} invalid) | Bad: ${bad}`,
  );

  number++;
  const widePool: number[] = [...pool];
  for (let i = 0; i < 256; i++) {
    widePool.push(i);
  }
  bad = 0;
  let strictAccepts = 0;
  let lenientOnly = 0;
  for (let round = 0; round < 3000; round++) {
    const data: number[] = [];
    const length = nextInt(rng, 6);
    for (let i = 0; i < length; i++) {
      data.push(widePool[nextInt(rng, widePool.length)]);
    }
    const ours = isValidUtf8(data);
    const strict = isValidUtf8Strict(data);
    if (strict) {
      strictAccepts++;
    }
    if (ours && !strict) {
      lenientOnly++;
    }
    if (strict && !ours) {
      bad++;
    }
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
    const length = nextInt(rng, 7);
    for (let i = 0; i < length; i++) {
      let codePoint: number;
      switch (nextInt(rng, 4)) {
        case 0:
          codePoint = 0x20 + nextInt(rng, 0x7e - 0x20 + 1);
          break;
        case 1:
          codePoint = 0xa0 + nextInt(rng, 0x7ff - 0xa0 + 1);
          break;
        case 2:
          codePoint = 0x800 + nextInt(rng, 0xd7ff - 0x800 + 1);
          break;
        default:
          codePoint = 0x10000 + nextInt(rng, 0x10ffff - 0x10000 + 1);
          break;
      }
      text += String.fromCodePoint(codePoint);
    }
    if (!isValidUtf8(unsigned(new TextEncoder().encode(text)))) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 random strings encoded by the runtime's own encoder are accepted | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
