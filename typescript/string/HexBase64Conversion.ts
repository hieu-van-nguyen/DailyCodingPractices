/*
 * This problem was asked by Paypal.
 *
 * Read this Wikipedia article on Base64 encoding.
 *
 * Implement a function that converts a hex string to base64.
 *
 * For example, the string:
 *
 * deadbeef
 * should produce:
 *
 * 3q2+7w==
 *
 * This problem was asked by Google.
 *
 * Yesterday you implemented a function that encodes a hexadecimal string into Base64.
 *
 * Write a function to decode a Base64 string back to a hexadecimal string.
 *
 * For example, the following string:
 *
 * 3q2+7w==
 * should produce:
 *
 * deadbeef
 */

import { Buffer } from "node:buffer";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const HEX = "0123456789abcdef";

function hexValue(c: string): number {
  if (c >= "0" && c <= "9") {
    return c.charCodeAt(0) - 48;
  }
  if (c >= "a" && c <= "f") {
    return c.charCodeAt(0) - 97 + 10;
  }
  if (c >= "A" && c <= "F") {
    return c.charCodeAt(0) - 65 + 10;
  }
  return -1;
}

/**
 * Base64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
 * 1. Turn each pair of hex digits into one byte.
 * 2. For each group of 3 bytes, glue them into a 24-bit number and cut it into four 6-bit values, each an
 *    index into the 64-character alphabet.
 * 3. A final group of 1 byte gives 2 characters and is padded with '=='; a final group of 2 bytes gives
 *    3 characters and one '='.
 * deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone -> '7w' + '==' = 3q2+7w==.
 *
 * Hex digits may be upper or lower case. An odd number of digits or a non-hex character (signs, spaces
 * and underscores included) throws Error. No Buffer/btoa is used in the solution.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function hexToBase64(hexString: string): string {
  if (hexString.length % 2 !== 0) {
    throw new Error("a hex string needs an even number of digits");
  }
  const data: number[] = new Array<number>(hexString.length / 2).fill(0);
  for (let i = 0; i < data.length; i++) {
    const high = hexValue(hexString.charAt(2 * i));
    const low = hexValue(hexString.charAt(2 * i + 1));
    if (high < 0 || low < 0) {
      throw new Error("not a hexadecimal string");
    }
    data[i] = high * 16 + low;
  }
  const output: string[] = [];
  for (let start = 0; start < data.length; start += 3) {
    const chunk = Math.min(3, data.length - start);
    const padding = 3 - chunk;
    let bits = 0;
    for (let i = 0; i < 3; i++) {
      bits = (bits << 8) | (i < chunk ? data[start + i] : 0);
    }
    for (let shift = 18, produced = 0; produced < 4 - padding; shift -= 6, produced++) {
      output.push(ALPHABET.charAt((bits >> shift) & 63));
    }
    output.push("=".repeat(padding));
  }
  return output.join("");
}

/**
 * The inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
 * 1. Validate: the length is a multiple of 4, '=' appears only as 1 or 2 padding characters at the very
 *    end, and everything else is in the alphabet.
 * 2. Look each character up to get its 6 bits, join the four values into a 24-bit number and split it
 *    into 3 bytes; with '==' keep only the first byte, with '=' the first two.
 * 3. Write every byte as two lowercase hex digits.
 * 3q2+7w== -> DE AD BE EF -> deadbeef.
 *
 * Throws Error for any malformed input (bad length, characters outside the
 * alphabet, misplaced padding).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function base64ToHex(encoded: string): string {
  if (encoded.length % 4 !== 0) {
    throw new Error("a base64 string has a length that is a multiple of 4");
  }
  let bodyLength = encoded.length;
  while (bodyLength > 0 && encoded.charAt(bodyLength - 1) === "=") {
    bodyLength--;
  }
  const padding = encoded.length - bodyLength;
  if (padding > 2) {
    throw new Error("too much padding");
  }
  for (let i = 0; i < bodyLength; i++) {
    if (ALPHABET.indexOf(encoded.charAt(i)) < 0) {
      throw new Error("invalid base64 character");
    }
  }
  const result: string[] = [];
  for (let start = 0; start < encoded.length; start += 4) {
    let count = 0;
    let bits = 0;
    for (let i = start; i < start + 4; i++) {
      const c = encoded.charAt(i);
      if (c !== "=") {
        bits = (bits << 6) | ALPHABET.indexOf(c);
        count++;
      }
    }
    bits <<= 6 * (4 - count);
    const bytes = Math.trunc((count * 6) / 8);
    for (let b = 0; b < bytes; b++) {
      const value = (bits >> (16 - 8 * b)) & 0xff;
      result.push(HEX.charAt(value >> 4) + HEX.charAt(value & 15));
    }
  }
  return result.join("");
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Oracle: Node's Buffer codecs (stands in for java.util.Base64 + HexFormat). */
function oracleEncode(hexText: string): string {
  return Buffer.from(hexText, "hex").toString("base64");
}

/** Seeded PRNG returning values in [0, 1). The stream differs from java.util.Random. */
function mulberry32(seed: number): () => number {
  let a = seed | 0;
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
  let result = hexToBase64("deadbeef");
  check(1, result === "3q2+7w==", `prompt example: deadbeef -> 3q2+7w== | Got: ${result}`);

  result = base64ToHex("3q2+7w==");
  check(2, result === "deadbeef", `prompt example: 3q2+7w== -> deadbeef | Got: ${result}`);

  const cases: [string, string][] = [["", ""], ["00", "AA=="], ["ff", "/w=="], ["0000", "AAA="], ["ffff", "//8="],
    ["000000", "AAAA"], ["ffffff", "////"], ["4d616e", "TWFu"], ["4d61", "TWE="], ["4d", "TQ=="],
    ["DEADBEEF", "3q2+7w=="]];
  let number = 2;
  for (const c of cases) {
    number++;
    result = hexToBase64(c[0]);
    check(number, result === c[1] && result === oracleEncode(c[0]),
      `'${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  number++;
  let accepted = "";
  for (const bad of ["abc", "zz", "0g", "+1", " 1", "1_", "-1"]) {
    try {
      hexToBase64(bad);
      accepted += bad + " ";
    } catch (e: unknown) {
      // expected
    }
  }
  check(number, accepted.length === 0,
    `odd length and non-hex input (including signs, spaces, underscores) raise IllegalArgumentException | Accepted: [${accepted}]`);

  number++;
  accepted = "";
  for (const bad of ["abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===", "\u00e9bcd"]) {
    try {
      base64ToHex(bad);
      accepted += bad + " ";
    } catch (e: unknown) {
      // expected
    }
  }
  check(number, accepted.length === 0,
    `bad length, bad characters and misplaced padding raise IllegalArgumentException when decoding | Accepted: [${accepted}]`);

  number++;
  const rng = mulberry32(186);
  let badCount = 0;
  for (let round = 0; round < 2000; round++) {
    const data = new Uint8Array(nextInt(rng, 41));
    for (let i = 0; i < data.length; i++) {
      data[i] = nextInt(rng, 256);
    }
    const hexText = Buffer.from(data).toString("hex");
    const encoded = hexToBase64(hexText);
    if (encoded !== Buffer.from(data).toString("base64") || base64ToHex(encoded) !== hexText) {
      badCount++;
    }
  }
  check(number, badCount === 0,
    `2000 seeded random byte strings (every length mod 3): encoding equals the Buffer base64 codec and decoding returns the original hex | Bad: ${badCount}`);

  number++;
  const data = new Uint8Array(256 * 400);
  for (let i = 0; i < data.length; i++) {
    data[i] = i & 0xff;
  }
  const hexText = Buffer.from(data).toString("hex");
  const encoded = Buffer.from(data).toString("base64");
  check(number, hexToBase64(hexText) === encoded && base64ToHex(encoded) === hexText, "102400 bytes round trip");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
