/*
 * This problem was asked by Stripe.
 *
 * Write a function to flatten a nested dictionary. Namespace the keys with
 * a period.
 *
 * For example, given the following dictionary:
 *
 * {
 *     "key": 3,
 *     "foo": {
 *         "a": 5,
 *         "bar": {
 *             "baz": 8
 *         }
 *     }
 * }
 *
 * it should become:
 *
 * {
 *     "key": 3,
 *     "foo.a": 5,
 *     "foo.bar.baz": 8
 * }
 *
 * You can assume keys do not contain dots in them, i.e. no clobbering will
 * occur.
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** A "dictionary" is a Map (any key type, insertion ordered) or a plain object. */
function isDict(value) {
  if (value instanceof Map) {
    return true;
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function dictSize(dict) {
  return dict instanceof Map ? dict.size : Object.keys(dict).length;
}

function dictEntries(dict) {
  return dict instanceof Map ? dict.entries() : Object.entries(dict)[Symbol.iterator]();
}

/**
 * Depth-first walk using an explicit stack of iterators (so very deep nesting can't overflow the call stack),
 * building each key from the path of keys leading to a non-dictionary value. Insertion order of the original
 * dictionaries is preserved in the result (Map, or plain objects with non-integer-like keys).
 *
 * An empty nested dictionary is kept as a leaf value (an empty dictionary) under its dotted key rather than
 * silently disappearing. Non-dictionary values, including arrays and null, are leaves. Keys are turned into text
 * with String(key). The input is not modified. The result is a Map (so keys stay in order).
 *
 * Time Complexity: O(total number of keys)
 * Space Complexity: O(depth) for the stack, plus the output
 */
function flatten(nested, separator = ".") {
  const flat = new Map();
  const stack = [{ items: dictEntries(nested), prefix: "" }];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const step = top.items.next();
    if (step.done) {
      stack.pop();
      continue;
    }
    const [key, value] = step.value;
    const fullKey = top.prefix === "" ? String(key) : top.prefix + separator + key;
    if (isDict(value) && dictSize(value) > 0) {
      stack.push({ items: dictEntries(value), prefix: fullKey });
    } else {
      flat.set(fullKey, value);
    }
  }
  return flat;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Builds an insertion-ordered map from alternating keys and values (null values allowed). */
function map(...keysAndValues) {
  const result = new Map();
  for (let i = 0; i < keysAndValues.length; i += 2) {
    result.set(keysAndValues[i], keysAndValues[i + 1]);
  }
  return result;
}

function show(value) {
  if (value instanceof Map) {
    return `{${[...value].map(([k, v]) => `${k}=${show(v)}`).join(", ")}}`;
  }
  if (Array.isArray(value)) {
    return `[${value.map(show).join(", ")}]`;
  }
  return String(value);
}

function promptInput() {
  return map("key", 3, "foo", map("a", 5, "bar", map("baz", 8)));
}

function runTests() {
  const input = promptInput();
  let result = flatten(input);
  const expected = map("key", 3, "foo.a", 5, "foo.bar.baz", 8);
  check(1, isDeepStrictEqual(result, expected), `prompt example | Expected: ${show(expected)}, Got: ${show(result)}`);
  check(
    2,
    isDeepStrictEqual([...result.keys()], ["key", "foo.a", "foo.bar.baz"]),
    `key order follows the original | Got: [${[...result.keys()].join(", ")}]`,
  );

  check(3, isDeepStrictEqual(flatten(map()), map()), "empty dict");
  check(4, isDeepStrictEqual(flatten(map("a", 1)), map("a", 1)), "already flat");

  result = flatten(map("a", map(), "b", map("c", map())));
  check(
    5,
    isDeepStrictEqual(result, map("a", map(), "b.c", map())),
    `empty nested dicts are kept as leaves | Got: ${show(result)}`,
  );

  result = flatten(map("a", [1, 2], "b", map("c", null, "d", 0)));
  check(
    6,
    isDeepStrictEqual(result, map("a", [1, 2], "b.c", null, "b.d", 0)),
    `lists and falsy values are leaves | Got: ${show(result)}`,
  );

  result = flatten(map("a", map("b", 1)), "/");
  check(7, isDeepStrictEqual(result, map("a/b", 1)), `custom separator | Got: ${show(result)}`);

  const snapshot = promptInput();
  flatten(input);
  check(8, isDeepStrictEqual(input, snapshot), "input is not modified");

  const deep = new Map();
  let leaf = deep;
  for (let i = 0; i < 5000; i++) {
    const child = new Map();
    leaf.set("k", child);
    leaf = child;
  }
  leaf.set("end", 1);
  result = flatten(deep);
  const onlyKey = result.keys().next().value;
  const dots = onlyKey.split(".").length - 1;
  check(9, isDeepStrictEqual([...result.values()], [1]) && dots === 5000, "5000 levels deep without recursion");

  // Extra (Java-only) check: keys that are not strings are converted with String(key).
  result = flatten(map(1, map(2, "x"), 3, "y"));
  check(10, isDeepStrictEqual(result, map("1.2", "x", "3", "y")), `non-string keys are converted to text | Got: ${show(result)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
