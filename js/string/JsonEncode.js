/*
 * This problem was asked by Coinbase.
 *
 * Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.
 *
 * For example, given the following input:
 *
 * [None, 123, ["a", "b"], {"c":"d"}]
 * You should return the following, as a string:
 *
 * '[null, 123, ["a", "b"], {"c": "d"}]'
 *
 * (In JavaScript the input is [null, 123, ["a", "b"], new Map([["c", "d"]])], a value built from null, boolean,
 * number, bigint, PyFloat, string, Array, Map and plain-object values, and the result is the string
 * [null, 123, ["a", "b"], {"c": "d"}].)
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * Marks a number as a floating-point value (Python float / Java Double). JavaScript has a single Number
 * type, so toJson treats a plain Number as an integer when it is a safe integer (and not -0) and as a float
 * otherwise; wrap the value in PyFloat to force float output, e.g. new PyFloat(100) -> "100.0".
 */
class PyFloat {
  constructor(value) {
    this.value = value;
  }
}

/**
 * Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes a backslash-u escape
 * with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the UTF-16 code units of a
 * JavaScript string already are).
 */
function encodeString(text, out) {
  out.push('"');
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    switch (c) {
      case 0x22: out.push('\\"'); break;
      case 0x5c: out.push("\\\\"); break;
      case 0x0a: out.push("\\n"); break;
      case 0x0d: out.push("\\r"); break;
      case 0x09: out.push("\\t"); break;
      case 0x08: out.push("\\b"); break;
      case 0x0c: out.push("\\f"); break;
      default:
        if (c >= 32 && c < 127) {
          out.push(text[i]);
        } else {
          out.push("\\u" + c.toString(16).padStart(4, "0"));
        }
    }
  }
  out.push('"');
}

/**
 * Formats a finite double exactly like Python's repr(float): the shortest digit string that reads
 * back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or fraction)
 * and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
 */
function pythonFloatRepr(value) {
  if (value === 0) {
    return Object.is(value, -0) ? "-0.0" : "0.0";
  }
  const abs = Math.abs(value);
  let digits = null;
  let exponent = 0;
  for (let precision = 1; precision <= 17; precision++) {
    const candidate = abs.toExponential(precision - 1);
    if (Number(candidate) === abs) {
      const e = candidate.indexOf("e");
      digits = candidate.substring(0, e).replace(".", "");
      exponent = parseInt(candidate.substring(e + 1), 10);
      break;
    }
  }
  while (digits.length > 1 && digits.endsWith("0")) {
    digits = digits.substring(0, digits.length - 1);
  }
  let out = "";
  if (value < 0) {
    out += "-";
  }
  if (exponent >= -4 && exponent < 16) {
    if (exponent >= 0) {
      if (digits.length <= exponent + 1) {
        out += digits + "0".repeat(exponent + 1 - digits.length) + ".0";
      } else {
        out += digits.substring(0, exponent + 1) + "." + digits.substring(exponent + 1);
      }
    } else {
      out += "0." + "0".repeat(-exponent - 1) + digits;
    }
  } else {
    out += digits[0];
    if (digits.length > 1) {
      out += "." + digits.substring(1);
    }
    out += "e" + (exponent < 0 ? "-" : "+");
    const magnitude = Math.abs(exponent);
    out += (magnitude < 10 ? "0" : "") + magnitude;
  }
  return out;
}

function isPlainObject(item) {
  if (item === null || typeof item !== "object") {
    return false;
  }
  const proto = Object.getPrototypeOf(item);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursive encoder producing the same text as Python's json.dumps with default settings (", " between
 * items, ": " between key and value):
 * null -> null; boolean -> true/false; bigint and safe-integer Number -> their decimal digits;
 * other Number and PyFloat -> Python's float repr; string -> a quoted, escaped string; Array (Python's list
 * and tuple) -> [..]; Map and plain object -> {..} with string keys, in iteration order (a Map keeps
 * insertion order for every key; a plain object follows JavaScript's own property order).
 *
 * NaN and the infinities have no JSON form and throw RangeError (Python ValueError), as do containers that
 * contain themselves (checked with the identities of the containers on the current path). Anything
 * unsupported (undefined, Set, typed arrays, class instances, ...), or a Map key that is not a string,
 * throws TypeError (Python TypeError).
 *
 * Time Complexity: O(n) in the size of the encoded text
 * Space Complexity: O(depth) for the recursion plus the output
 */
function toJson(value) {
  const out = [];
  encode(value, new Set(), out);
  return out.join("");
}

function encodeFloat(d, out) {
  if (Number.isNaN(d) || d === Infinity || d === -Infinity) {
    throw new RangeError(d + " cannot be encoded in JSON");
  }
  out.push(pythonFloatRepr(d));
}

function encode(item, path, out) {
  if (item === null) {
    out.push("null");
  } else if (typeof item === "boolean") {
    out.push(item ? "true" : "false");
  } else if (typeof item === "bigint") {
    out.push(item.toString());
  } else if (typeof item === "number") {
    if (Number.isSafeInteger(item) && !Object.is(item, -0)) {
      out.push(String(item));
    } else {
      encodeFloat(item, out);
    }
  } else if (item instanceof PyFloat) {
    encodeFloat(item.value, out);
  } else if (typeof item === "string") {
    encodeString(item, out);
  } else if (Array.isArray(item) || item instanceof Map || isPlainObject(item)) {
    if (path.has(item)) {
      throw new RangeError("circular reference");
    }
    path.add(item);
    if (Array.isArray(item)) {
      out.push("[");
      let first = true;
      for (const member of item) {
        if (!first) {
          out.push(", ");
        }
        first = false;
        encode(member, path, out);
      }
      out.push("]");
    } else {
      const entries = item instanceof Map ? item.entries() : Object.entries(item);
      out.push("{");
      let first = true;
      for (const [key, entryValue] of entries) {
        if (typeof key !== "string") {
          throw new TypeError("dictionary keys must be strings, got " + String(key));
        }
        if (!first) {
          out.push(", ");
        }
        first = false;
        encodeString(key, out);
        out.push(": ");
        encode(entryValue, path, out);
      }
      out.push("}");
    }
    path.delete(item);
  } else {
    const kind = item === undefined ? "undefined" : (item.constructor && item.constructor.name) || typeof item;
    throw new TypeError(kind + " is not JSON serialisable");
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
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

/** Minimal JSON reader (the stand-in for Python's json.loads): ints become BigInt, other numbers Number. */
class Parser {
  constructor(text) {
    this.text = text;
    this.pos = 0;
  }

  static parse(text) {
    const parser = new Parser(text);
    const result = parser.value();
    if (parser.pos !== text.length) {
      throw new Error("trailing text at " + parser.pos);
    }
    return result;
  }

  expect(literal) {
    if (!this.text.startsWith(literal, this.pos)) {
      throw new Error("expected " + literal + " at " + this.pos);
    }
    this.pos += literal.length;
  }

  value() {
    const text = this.text;
    const c = text[this.pos];
    if (c === "n") {
      this.expect("null");
      return null;
    }
    if (c === "t") {
      this.expect("true");
      return true;
    }
    if (c === "f") {
      this.expect("false");
      return false;
    }
    if (c === '"') {
      return this.string();
    }
    if (c === "[") {
      this.pos++;
      const list = [];
      if (text[this.pos] === "]") {
        this.pos++;
        return list;
      }
      while (true) {
        list.push(this.value());
        if (text[this.pos] === ",") {
          this.expect(", ");
        } else {
          this.expect("]");
          return list;
        }
      }
    }
    if (c === "{") {
      this.pos++;
      const map = new Map();
      if (text[this.pos] === "}") {
        this.pos++;
        return map;
      }
      while (true) {
        const key = this.string();
        this.expect(": ");
        map.set(key, this.value());
        if (text[this.pos] === ",") {
          this.expect(", ");
        } else {
          this.expect("}");
          return map;
        }
      }
    }
    const start = this.pos;
    while (this.pos < text.length && "+-.0123456789eE".indexOf(text[this.pos]) >= 0) {
      this.pos++;
    }
    const number = text.substring(start, this.pos);
    if (number.length === 0) {
      throw new Error("unexpected character at " + start);
    }
    return /^-?\d+$/.test(number) ? BigInt(number) : Number(number);
  }

  string() {
    this.expect('"');
    const text = this.text;
    let sb = "";
    while (text[this.pos] !== '"') {
      if (this.pos >= text.length) {
        throw new Error("unterminated string");
      }
      const c = text[this.pos++];
      if (c !== "\\") {
        sb += c;
        continue;
      }
      const escape = text[this.pos++];
      switch (escape) {
        case "n": sb += "\n"; break;
        case "r": sb += "\r"; break;
        case "t": sb += "\t"; break;
        case "b": sb += "\b"; break;
        case "f": sb += "\f"; break;
        case "u":
          sb += String.fromCharCode(parseInt(text.substring(this.pos, this.pos + 4), 16));
          this.pos += 4;
          break;
        default: sb += escape;
      }
    }
    this.pos++;
    return sb;
  }
}

/** Converts a JS value to the shape Parser produces, so the two can be compared structurally. */
function normalize(item) {
  if (typeof item === "number" && Number.isSafeInteger(item) && !Object.is(item, -0)) {
    return BigInt(item);
  }
  if (item instanceof PyFloat) {
    return item.value;
  }
  if (Array.isArray(item)) {
    return item.map(normalize);
  }
  if (item instanceof Map || isPlainObject(item)) {
    const result = new Map();
    for (const [key, entryValue] of item instanceof Map ? item.entries() : Object.entries(item)) {
      result.set(key, normalize(entryValue));
    }
    return result;
  }
  return item;
}

function isAscii(text) {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) >= 128) {
      return false;
    }
  }
  return true;
}

function mapOf(...keysAndValues) {
  const map = new Map();
  for (let i = 0; i < keysAndValues.length; i += 2) {
    map.set(keysAndValues[i], keysAndValues[i + 1]);
  }
  return map;
}

function listOf(...members) {
  return members.slice();
}

const ALPHABET = ["a", "Z", " ", "\"", "\\", "\n", "\u00e9", "\u4e2d", "\u{1F600}", "\u0000", "/"];

function randomString(rng, maxLength) {
  let sb = "";
  const length = rng.nextInt(maxLength + 1);
  for (let i = 0; i < length; i++) {
    sb += ALPHABET[rng.nextInt(ALPHABET.length)];
  }
  return sb;
}

function randomValue(rng, depth) {
  const kind = rng.nextInt(depth < 4 ? 8 : 5);
  switch (kind) {
    case 0:
      return null;
    case 1:
      return rng.nextBoolean();
    case 2:
      return Math.trunc(rng.nextDouble() * 2000000000001.0) - 1000000000000;
    case 3: {
      const choices = [(rng.nextDouble() * 2 - 1) * 1e6, 1e-7, 123456789.125, 1e300];
      return new PyFloat(choices[rng.nextInt(choices.length)]);
    }
    case 4:
      return randomString(rng, 6);
    case 5:
    case 6: {
      const length = rng.nextInt(5);
      const list = [];
      for (let i = 0; i < length; i++) {
        list.push(randomValue(rng, depth + 1));
      }
      return list;
    }
    default: {
      const length = rng.nextInt(5);
      const map = new Map();
      for (let i = 0; i < length; i++) {
        const key = randomString(rng, 3);
        map.set(key, randomValue(rng, depth + 1));
      }
      return map;
    }
  }
}

/** Human-readable label for a test value (never asserted on). */
function describe(value) {
  if (value instanceof Uint8Array) {
    return "[" + Array.from(value).join(", ") + "]";
  }
  try {
    return toJson(value);
  } catch (e) {
    return String(value instanceof Set ? "Set(" + Array.from(value).join(", ") + ")" : value);
  }
}

function readsBackAs(encoded, value) {
  return isDeepStrictEqual(Parser.parse(encoded), normalize(value));
}

function runTests() {
  let result = toJson(listOf(null, 123, listOf("a", "b"), mapOf("c", "d")));
  const expectedPrompt = "[null, 123, [\"a\", \"b\"], {\"c\": \"d\"}]";
  check(1, result === expectedPrompt, "prompt example | Got: " + result);

  const testCases = [
    [null, "null"], [true, "true"], [false, "false"], [0, "0"], [-17, "-17"], [3.5, "3.5"], [1e22, "1e+22"],
    [-0, "-0.0"],
    ["", "\"\""], ["hi", "\"hi\""], [listOf(), "[]"], [mapOf(), "{}"],
    [[1, 2], "[1, 2]"],                                     // a Python tuple (arrays cover both here)
    [listOf(listOf(), mapOf()), "[[], {}]"],
    ["say \"hi\"\n\ttab\\", "\"say \\\"hi\\\"\\n\\ttab\\\\\""], ["caf\u00e9", "\"caf\\u00e9\""],
    ["\u{1F600}", "\"\\ud83d\\ude00\""], ["\u0001", "\"\\u0001\""],
    [mapOf("a", listOf(1, mapOf("b", null)), "c", true), "{\"a\": [1, {\"b\": null}], \"c\": true}"],
    [10n ** 30n, "1000000000000000000000000000000"],
  ];
  let testNumber = 1;
  for (const testCase of testCases) {
    testNumber++;
    const value = testCase[0];
    const expected = testCase[1];
    const encoded = toJson(value);
    // json.dumps is not available here: reading the text back and comparing with the value stands in for it.
    const readsBack = readsBackAs(encoded, value);
    check(testNumber, encoded === expected && readsBack && isAscii(encoded),
        describe(value) + " | Expected: " + expected + ", Got: " + encoded);
  }

  testNumber++;
  const outcomes = [];
  // Java's `new Object()` is a plain object here (which encodes as {}), so an instance of an empty class stands in.
  class Opaque {}
  const rejected = [
    [NaN, RangeError], [Infinity, RangeError], [-Infinity, RangeError],
    [new PyFloat(NaN), RangeError],
    [new Map([[1, "a"]]), TypeError],
    [new Set([1, 2]), TypeError],
    [new Opaque(), TypeError],
    [new Uint8Array([120]), TypeError],
    [undefined, TypeError],
  ];
  for (const entry of rejected) {
    if (!throwsError(() => toJson(entry[0]), entry[1])) {
      outcomes.push(describe(entry[0]));
    }
  }
  const loop = [];
  loop.push(loop);
  if (!throwsError(() => toJson(loop), RangeError)) {
    outcomes.push("circular list");
  }
  const selfMap = new Map();
  selfMap.set("me", listOf(selfMap));
  if (!throwsError(() => toJson(selfMap), RangeError)) {
    outcomes.push("circular map");
  }
  const shared = listOf(1);
  const okShared = toJson(listOf(shared, shared)) === "[[1], [1]]";
  check(testNumber, outcomes.length === 0 && okShared,
      "NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same "
      + "list used twice (not circular) is fine | Accepted: [" + outcomes.join(", ") + "]");

  testNumber++;
  const rng = new Random(184);
  const bad = [];
  for (let i = 0; i < 1500; i++) {
    const value = randomValue(rng, 0);
    const encoded = toJson(value);
    let ok;
    try {
      ok = readsBackAs(encoded, value) && isAscii(encoded);
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      bad.push(encoded);
    }
  }
  check(testNumber, bad.length === 0,
      "1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same "
      + "value | Bad: [" + bad.slice(0, 1).join(", ") + "]");

  // Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
  testNumber++;
  const floats = [
    [0.1, "0.1"], [100.0, "100.0"], [1e15, "1000000000000000.0"], [1e16, "1e+16"], [1.5e16, "1.5e+16"],
    [0.0001, "0.0001"], [0.00001, "1e-05"], [1e-7, "1e-07"], [1e300, "1e+300"], [123456789.125, "123456789.125"],
    [5e-324, "5e-324"], [Number.MAX_VALUE, "1.7976931348623157e+308"], [-2.5e-10, "-2.5e-10"],
    [1.0 / 3, "0.3333333333333333"], [0.1 + 0.2, "0.30000000000000004"], [2e-3, "0.002"],
  ];
  const wrong = [];
  for (const entry of floats) {
    const got = toJson(new PyFloat(entry[0]));
    if (got !== entry[1]) {
      wrong.push(entry[0] + " -> " + got);
    }
  }
  check(testNumber, wrong.length === 0, "floats are written exactly like Python's repr | Wrong: [" + wrong.join(", ") + "]");

  // Extra (JS only): plain Numbers are ints when safe integers and floats otherwise; plain objects are dictionaries.
  testNumber++;
  const plain = toJson({ b: [1, 2.5, new PyFloat(2), 2 ** 60, 9007199254740991n], a: null });
  const expectedPlain = "{\"b\": [1, 2.5, 2.0, 1.152921504606847e+18, 9007199254740991], \"a\": null}";
  check(testNumber, plain === expectedPlain, "plain objects and Number/PyFloat/bigint mix | Expected: " + expectedPlain
      + ", Got: " + plain);

  if (failures > 0) process.exitCode = 1;
}

runTests();
