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

export {};

/** One level of the explicit stack: the iterator over a map's entries and the dotted key leading to it. */
interface Frame {
  items: Iterator<[unknown, unknown]>;
  prefix: string;
}

/**
 * Depth-first walk using an explicit stack of iterators (so very deep nesting can't overflow the call stack),
 * building each key from the path of keys leading to a non-map value. Insertion order of the original maps is
 * preserved in the result (JS Maps are insertion ordered).
 *
 * An empty nested map is kept as a leaf value (an empty map) under its dotted key rather than silently
 * disappearing. Non-map values, including arrays and null, are leaves. Keys are turned into text with
 * `String(key)`. The input is not modified.
 *
 * Time Complexity: O(total number of keys)
 * Space Complexity: O(depth) for the stack, plus the output
 */
function flatten(nested: Map<unknown, unknown>, separator: string = "."): Map<string, unknown> {
  const flat = new Map<string, unknown>();
  const stack: Frame[] = [{ items: nested.entries(), prefix: "" }];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const step = top.items.next();
    if (step.done) {
      stack.pop();
      continue;
    }
    const [key, value] = step.value;
    const fullKey = top.prefix === "" ? String(key) : top.prefix + separator + String(key);
    if (value instanceof Map && value.size > 0) {
      stack.push({ items: value.entries(), prefix: fullKey });
    } else {
      flat.set(fullKey, value);
    }
  }
  return flat;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Builds an insertion-ordered map from alternating keys and values (null values allowed). */
function map(...keysAndValues: unknown[]): Map<unknown, unknown> {
  const result = new Map<unknown, unknown>();
  for (let i = 0; i < keysAndValues.length; i += 2) {
    result.set(keysAndValues[i], keysAndValues[i + 1]);
  }
  return result;
}

/** Structural equality like Java's equals: maps ignore order, arrays compare element by element. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) {
      return false;
    }
    for (const [key, value] of a) {
      if (!b.has(key) || !deepEqual(value, b.get(key))) {
        return false;
      }
    }
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  return a === b;
}

/** Java-style text: {k=v, ...} for maps, [a, b] for lists, null for null. */
function fmt(value: unknown): string {
  if (value instanceof Map) {
    return `{${[...value].map(([k, v]) => `${fmt(k)}=${fmt(v)}`).join(", ")}}`;
  }
  if (Array.isArray(value)) {
    return `[${value.map(fmt).join(", ")}]`;
  }
  return String(value);
}

function promptInput(): Map<unknown, unknown> {
  return map("key", 3, "foo", map("a", 5, "bar", map("baz", 8)));
}

function main(): void {
  const prompt = promptInput();
  let result: Map<string, unknown> = flatten(prompt);
  const expected = map("key", 3, "foo.a", 5, "foo.bar.baz", 8);
  check(1, deepEqual(result, expected), `prompt example | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  check(
    2,
    deepEqual([...result.keys()], ["key", "foo.a", "foo.bar.baz"]),
    `key order follows the original | Got: ${fmt([...result.keys()])}`,
  );

  check(3, deepEqual(flatten(map()), map()), "empty dict");
  check(4, deepEqual(flatten(map("a", 1)), map("a", 1)), "already flat");

  result = flatten(map("a", map(), "b", map("c", map())));
  check(5, deepEqual(result, map("a", map(), "b.c", map())), `empty nested dicts are kept as leaves | Got: ${fmt(result)}`);

  result = flatten(map("a", [1, 2], "b", map("c", null, "d", 0)));
  check(6, deepEqual(result, map("a", [1, 2], "b.c", null, "b.d", 0)), `lists and falsy values are leaves | Got: ${fmt(result)}`);

  result = flatten(map("a", map("b", 1)), "/");
  check(7, deepEqual(result, map("a/b", 1)), `custom separator | Got: ${fmt(result)}`);

  const snapshot = promptInput();
  flatten(prompt);
  check(8, deepEqual(prompt, snapshot), "input is not modified");

  const deep = new Map<unknown, unknown>();
  let leaf = deep;
  for (let i = 0; i < 5000; i++) {
    const child = new Map<unknown, unknown>();
    leaf.set("k", child);
    leaf = child;
  }
  leaf.set("end", 1);
  result = flatten(deep);
  const onlyKey = result.keys().next().value as string;
  const dots = onlyKey.split(".").length - 1;
  check(9, deepEqual([...result.values()], [1]) && dots === 5000, "5000 levels deep without recursion");

  // Extra (Java-only) check: keys that are not strings are converted with String(key).
  result = flatten(map(1, map(2, "x"), 3, "y"));
  check(10, deepEqual(result, map("1.2", "x", "3", "y")), `non-string keys are converted to text | Got: ${fmt(result)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
