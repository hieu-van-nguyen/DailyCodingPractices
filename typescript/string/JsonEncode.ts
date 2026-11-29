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
 * (In TypeScript the input is [null, 123n, ["a", "b"], new Map([["c", "d"]])], a value built from null, boolean,
 * bigint (Python int), number (Python float), string, Array (list), Tuple and Map values, and the result is
 * the string [null, 123, ["a", "b"], {"c": "d"}].)
 */

export {};

/** A Python tuple (Java Object[]): encoded like a list, but a distinct kind of value. */
class Tuple {
  readonly items: unknown[];

  constructor(items: unknown[]) {
    this.items = items;
  }
}

/** Counterpart of Java's IllegalArgumentException (Python ValueError). */
class ValueError extends Error {}

/**
 * Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes a backslash-u escape
 * with four lowercase hex digits (a surrogate pair above U+FFFF, which is exactly what the UTF-16 code units of a
 * JS string already are).
 */
function encodeString(text: string): string {
  let out = '"';
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    const code = text.charCodeAt(i);
    switch (c) {
      case '"':
        out += '\\"';
        break;
      case "\\":
        out += "\\\\";
        break;
      case "\n":
        out += "\\n";
        break;
      case "\r":
        out += "\\r";
        break;
      case "\t":
        out += "\\t";
        break;
      case "\b":
        out += "\\b";
        break;
      case "\f":
        out += "\\f";
        break;
      default:
        if (code >= 32 && code < 127) {
          out += c;
        } else {
          out += "\\u" + code.toString(16).padStart(4, "0");
        }
    }
  }
  return out + '"';
}

/**
 * Formats a finite double exactly like Python's `repr(float)`: the shortest digit string that reads
 * back to the same double, in fixed notation for decimal exponents -4..15 (always with a ".0" or fraction)
 * and otherwise as d[.ddd]e+XX / e-XX with at least two exponent digits.
 */
function pythonFloatRepr(value: number): string {
  if (value === 0) {
    return Object.is(value, -0) ? "-0.0" : "0.0";
  }
  const abs = Math.abs(value);
  let digits = "";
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
    out += digits.charAt(0);
    if (digits.length > 1) {
      out += "." + digits.substring(1);
    }
    out += "e" + (exponent < 0 ? "-" : "+");
    const magnitude = Math.abs(exponent);
    out += (magnitude < 10 ? "0" : "") + String(magnitude);
  }
  return out;
}

/**
 * Recursive encoder producing the same text as Python's json.dumps with default settings (", " between
 * items, ": " between key and value):
 * null -> null; boolean -> true/false; bigint (Python int) -> its decimal digits;
 * number (Python float) -> Python's float repr; string -> a quoted, escaped string; Array and Tuple (Python's
 * list and tuple) -> [..]; Map -> {..} with string keys, in iteration order (insertion order).
 *
 * NaN and the infinities have no JSON form and throw ValueError (Java IllegalArgumentException), as do
 * containers that contain themselves (checked with the identities of the containers on the current path).
 * Anything unsupported, or a map key that is not a string, throws TypeError (Java ClassCastException).
 *
 * Time Complexity: O(n) in the size of the encoded text
 * Space Complexity: O(depth) for the recursion plus the output
 */
function toJson(value: unknown): string {
  return encode(value, new Set<object>());
}

function encode(item: unknown, path: Set<object>): string {
  if (item === null) {
    return "null";
  }
  if (typeof item === "boolean") {
    return item ? "true" : "false";
  }
  if (typeof item === "bigint") {
    return item.toString();
  }
  if (typeof item === "number") {
    if (Number.isNaN(item) || !Number.isFinite(item)) {
      throw new ValueError(`${item} cannot be encoded in JSON`);
    }
    return pythonFloatRepr(item);
  }
  if (typeof item === "string") {
    return encodeString(item);
  }
  if (Array.isArray(item) || item instanceof Tuple || item instanceof Map) {
    if (path.has(item)) {
      throw new ValueError("circular reference");
    }
    path.add(item);
    let out: string;
    if (item instanceof Map) {
      out = "{";
      let first = true;
      for (const [key, entryValue] of item as Map<unknown, unknown>) {
        if (typeof key !== "string") {
          throw new TypeError(`dictionary keys must be strings, got ${String(key)}`);
        }
        if (!first) {
          out += ", ";
        }
        first = false;
        out += encodeString(key) + ": " + encode(entryValue, path);
      }
      out += "}";
    } else {
      const members: unknown[] = item instanceof Tuple ? item.items : (item as unknown[]);
      out = "[";
      let first = true;
      for (const member of members) {
        if (!first) {
          out += ", ";
        }
        first = false;
        out += encode(member, path);
      }
      out += "]";
    }
    path.delete(item);
    return out;
  }
  throw new TypeError(`${typeName(item)} is not JSON serialisable`);
}

function typeName(item: unknown): string {
  if (typeof item === "object" && item !== null) {
    return item.constructor.name;
  }
  return typeof item;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Minimal JSON reader (the stand-in for Python's json.loads): ints become bigint, other numbers number. */
class Parser {
  private readonly text: string;
  private pos: number = 0;

  constructor(text: string) {
    this.text = text;
  }

  static parse(text: string): unknown {
    const parser = new Parser(text);
    const result = parser.value();
    if (parser.pos !== text.length) {
      throw new Error(`trailing text at ${parser.pos}`);
    }
    return result;
  }

  private expect(literal: string): void {
    if (!this.text.startsWith(literal, this.pos)) {
      throw new Error(`expected ${literal} at ${this.pos}`);
    }
    this.pos += literal.length;
  }

  private value(): unknown {
    const c = this.text.charAt(this.pos);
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
      const list: unknown[] = [];
      if (this.text.charAt(this.pos) === "]") {
        this.pos++;
        return list;
      }
      while (true) {
        list.push(this.value());
        if (this.text.charAt(this.pos) === ",") {
          this.expect(", ");
        } else {
          this.expect("]");
          return list;
        }
      }
    }
    if (c === "{") {
      this.pos++;
      const map = new Map<string, unknown>();
      if (this.text.charAt(this.pos) === "}") {
        this.pos++;
        return map;
      }
      while (true) {
        const key = this.string();
        this.expect(": ");
        map.set(key, this.value());
        if (this.text.charAt(this.pos) === ",") {
          this.expect(", ");
        } else {
          this.expect("}");
          return map;
        }
      }
    }
    const start = this.pos;
    while (this.pos < this.text.length && "+-.0123456789eE".indexOf(this.text.charAt(this.pos)) >= 0) {
      this.pos++;
    }
    const number = this.text.substring(start, this.pos);
    if (number.length === 0) {
      throw new Error(`unexpected character at ${start}`);
    }
    return /^-?\d+$/.test(number) ? BigInt(number) : Number(number);
  }

  private string(): string {
    this.expect('"');
    let sb = "";
    while (this.text.charAt(this.pos) !== '"') {
      const c = this.text.charAt(this.pos++);
      if (c !== "\\") {
        sb += c;
        continue;
      }
      const escape = this.text.charAt(this.pos++);
      switch (escape) {
        case "n":
          sb += "\n";
          break;
        case "r":
          sb += "\r";
          break;
        case "t":
          sb += "\t";
          break;
        case "b":
          sb += "\b";
          break;
        case "f":
          sb += "\f";
          break;
        case "u":
          sb += String.fromCharCode(parseInt(this.text.substring(this.pos, this.pos + 4), 16));
          this.pos += 4;
          break;
        default:
          sb += escape;
      }
    }
    this.pos++;
    return sb;
  }
}

/** Converts a value to the shape Parser produces (tuples become arrays), so the two can be compared. */
function normalize(item: unknown): unknown {
  if (item instanceof Tuple) {
    return normalize(item.items);
  }
  if (Array.isArray(item)) {
    return (item as unknown[]).map(normalize);
  }
  if (item instanceof Map) {
    const result = new Map<unknown, unknown>();
    for (const [key, entryValue] of item as Map<unknown, unknown>) {
      result.set(key, normalize(entryValue));
    }
    return result;
  }
  return item;
}

/** Java-style equals on the shapes Parser produces: Object.is for scalars (so -0.0 differs from 0.0), deep for containers. */
function deepEquals(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((member, i) => deepEquals(member, b[i]));
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) {
      return false;
    }
    for (const [key, entryValue] of a as Map<unknown, unknown>) {
      if (!b.has(key) || !deepEquals(entryValue, b.get(key))) {
        return false;
      }
    }
    return true;
  }
  return Object.is(a, b);
}

function isAscii(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) >= 128) {
      return false;
    }
  }
  return true;
}

function mapOf(...keysAndValues: unknown[]): Map<string, unknown> {
  const map = new Map<string, unknown>();
  for (let i = 0; i < keysAndValues.length; i += 2) {
    map.set(keysAndValues[i] as string, keysAndValues[i + 1]);
  }
  return map;
}

function listOf(...members: unknown[]): unknown[] {
  return members.slice();
}

/** Returns the class of the error thrown by toJson(value), or null if it encoded without error. */
function thrownBy(value: unknown): Function | null {
  try {
    toJson(value);
    return null;
  } catch (e: unknown) {
    return e instanceof Error ? (e.constructor as Function) : Object;
  }
}

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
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

const ALPHABET: string[] = ["a", "Z", " ", '"', "\\", "\n", "\u00e9", "\u4e2d", "\uD83D\uDE00", "\u0000", "/"];

function randomString(rng: () => number, maxLength: number): string {
  let sb = "";
  const length = nextInt(rng, maxLength + 1);
  for (let i = 0; i < length; i++) {
    sb += ALPHABET[nextInt(rng, ALPHABET.length)];
  }
  return sb;
}

function randomValue(rng: () => number, depth: number): unknown {
  const kind = nextInt(rng, depth < 4 ? 8 : 5);
  switch (kind) {
    case 0:
      return null;
    case 1:
      return rng() < 0.5;
    case 2:
      // 64-bit Java long -> bigint
      return BigInt(Math.floor(rng() * 2_000_000_000_001)) - 1_000_000_000_000n;
    case 3: {
      const choices: number[] = [(rng() * 2 - 1) * 1e6, 1e-7, 123456789.125, 1e300];
      return choices[nextInt(rng, choices.length)];
    }
    case 4:
      return randomString(rng, 6);
    case 5:
    case 6: {
      const length = nextInt(rng, 5);
      const list: unknown[] = [];
      for (let i = 0; i < length; i++) {
        list.push(randomValue(rng, depth + 1));
      }
      return list;
    }
    default: {
      const length = nextInt(rng, 5);
      const map = new Map<string, unknown>();
      for (let i = 0; i < length; i++) {
        const key = randomString(rng, 3);
        map.set(key, randomValue(rng, depth + 1));
      }
      return map;
    }
  }
}

/** Java toString-style text of a value (used in test descriptions only). */
function describe(value: unknown): string {
  if (value instanceof Tuple) {
    return describe(value.items);
  }
  if (typeof value === "string") {
    return toJson(value);
  }
  if (Array.isArray(value)) {
    return `[${(value as unknown[]).map(plain).join(", ")}]`;
  }
  return plain(value);
}

function plain(value: unknown): string {
  if (value instanceof Tuple) {
    return plain(value.items);
  }
  if (Array.isArray(value)) {
    return `[${(value as unknown[]).map(plain).join(", ")}]`;
  }
  if (value instanceof Map) {
    return `{${[...(value as Map<unknown, unknown>)].map(([k, v]) => `${plain(k)}=${plain(v)}`).join(", ")}}`;
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toFixed(1) : String(value);
  }
  if (value instanceof Uint8Array) {
    return `[${[...value].join(", ")}]`;
  }
  return String(value);
}

function main(): void {
  const result = toJson(listOf(null, 123n, listOf("a", "b"), mapOf("c", "d")));
  const expectedPrompt = '[null, 123, ["a", "b"], {"c": "d"}]';
  check(1, result === expectedPrompt, `prompt example | Got: ${result}`);

  const testCases: [unknown, string][] = [
    [null, "null"], [true, "true"], [false, "false"], [0n, "0"], [-17n, "-17"], [3.5, "3.5"], [1e22, "1e+22"],
    [-0.0, "-0.0"],
    ["", '""'], ["hi", '"hi"'], [listOf(), "[]"], [mapOf(), "{}"],
    [new Tuple([1n, 2n]), "[1, 2]"], // a Python tuple
    [listOf(listOf(), mapOf()), "[[], {}]"],
    ['say "hi"\n\ttab\\', '"say \\"hi\\"\\n\\ttab\\\\"'], ["caf\u00e9", '"caf\\u00e9"'],
    ["\uD83D\uDE00", '"\\ud83d\\ude00"'], ["\u0001", '"\\u0001"'],
    [mapOf("a", listOf(1n, mapOf("b", null)), "c", true), '{"a": [1, {"b": null}], "c": true}'],
    [10n ** 30n, "1000000000000000000000000000000"],
  ];
  let testNumber = 1;
  for (const [value, expected] of testCases) {
    testNumber++;
    const encoded = toJson(value);
    // json.dumps is not available: reading the text back and comparing with the value stands in for it.
    const readsBack = deepEquals(Parser.parse(encoded), normalize(value));
    check(testNumber, encoded === expected && readsBack && isAscii(encoded), `${describe(value)} | Expected: ${expected}, Got: ${encoded}`);
  }

  testNumber++;
  const outcomes: string[] = [];
  const rejected: [unknown, Function][] = [
    [Number.NaN, ValueError], [Number.POSITIVE_INFINITY, ValueError],
    [Number.NEGATIVE_INFINITY, ValueError],
    [new Map<unknown, unknown>([[1n, "a"]]), TypeError],
    [new Set<unknown>([1n, 2n]), TypeError],
    [new Object(), TypeError],
    [new Uint8Array([120]), TypeError], // Java byte[]
  ];
  for (const [value, errorClass] of rejected) {
    if (thrownBy(value) !== errorClass) {
      outcomes.push(describe(value));
    }
  }
  const loop: unknown[] = [];
  loop.push(loop);
  if (thrownBy(loop) !== ValueError) {
    outcomes.push("circular list");
  }
  const selfMap = new Map<string, unknown>();
  selfMap.set("me", listOf(selfMap));
  if (thrownBy(selfMap) !== ValueError) {
    outcomes.push("circular map");
  }
  const shared = listOf(1n);
  const okShared = toJson(listOf(shared, shared)) === "[[1], [1]]";
  check(
    testNumber,
    outcomes.length === 0 && okShared,
    "NaN/inf, non-string keys, sets, byte arrays, objects and circular references are rejected; the same " +
      `list used twice (not circular) is fine | Accepted: [${outcomes.join(", ")}]`,
  );

  testNumber++;
  const rng = mulberry32(184);
  const bad: string[] = [];
  for (let i = 0; i < 1500; i++) {
    const value = randomValue(rng, 0);
    const encoded = toJson(value);
    let ok: boolean;
    try {
      const parsed = Parser.parse(encoded);
      ok = deepEquals(parsed, normalize(value)) && isAscii(encoded);
    } catch (e: unknown) {
      ok = false;
    }
    if (!ok) {
      bad.push(encoded);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    "1500 seeded random nested values: the text is pure ASCII and a JSON reader reads it back to the same " +
      `value | Bad: [${bad.slice(0, 1).join(", ")}]`,
  );

  // Extra: Python's float repr rules (fixed notation for exponents -4..15, shortest round-trip digits).
  testNumber++;
  const floats: [number, string][] = [
    [0.1, "0.1"], [100.0, "100.0"], [1e15, "1000000000000000.0"], [1e16, "1e+16"], [1.5e16, "1.5e+16"],
    [0.0001, "0.0001"], [0.00001, "1e-05"], [1e-7, "1e-07"], [1e300, "1e+300"], [123456789.125, "123456789.125"],
    [5e-324, "5e-324"], [Number.MAX_VALUE, "1.7976931348623157e+308"], [-2.5e-10, "-2.5e-10"],
    [1.0 / 3, "0.3333333333333333"], [0.1 + 0.2, "0.30000000000000004"], [2e-3, "0.002"],
  ];
  const wrong: string[] = [];
  for (const [value, expected] of floats) {
    const got = toJson(value);
    if (got !== expected) {
      wrong.push(`${plain(value)} -> ${got}`);
    }
  }
  check(testNumber, wrong.length === 0, `floats are written exactly like Python's repr | Wrong: [${wrong.join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
