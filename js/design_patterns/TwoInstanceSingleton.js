/*
 * This problem was asked by Microsoft.
 *
 * Implement the singleton pattern with a twist. First, instead of storing
 * one instance, store two instances. And in every even call of
 * getInstance(), return the first instance and in every odd call of
 * getInstance(), return the second instance
 */

"use strict";

// Module-private state: at most two instances for the whole program, plus the call counter.
const instances = [null, null];
let calls = 0;
// Only getInstance() holds this token, so callers cannot bypass the pattern with `new`.
const CREATE_TOKEN = Symbol("TwoInstanceSingleton.create");

/**
 * Holds at most two instances for the whole class and alternates between them on every getInstance() call.
 *
 * Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
 * the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
 *
 * Instances are created lazily, only when their slot is first needed. JS runs the synchronous getInstance() body
 * to completion on a single thread, so the call counter and creation are atomic: exactly two instances ever exist
 * even when many async tasks interleave their calls.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
class TwoInstanceSingleton {
  // Use getInstance(); the token check keeps callers from bypassing the pattern.
  constructor(slot, token) {
    if (token !== CREATE_TOKEN) {
      throw new TypeError("Use TwoInstanceSingleton.getInstance()");
    }
    this.slotIndex = slot;
  }

  /** Which of the two slots (0 = first, 1 = second) this instance occupies. */
  slot() {
    return this.slotIndex;
  }

  static getInstance() {
    const slot = calls % 2;
    calls++;
    if (instances[slot] === null) {
      instances[slot] = new TwoInstanceSingleton(slot, CREATE_TOKEN);
    }
    return instances[slot];
  }

  /** Test helper: forget all instances and the call counter. */
  static reset() {
    instances[0] = null;
    instances[1] = null;
    calls = 0;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

async function runTests() {
  const getInstance = () => TwoInstanceSingleton.getInstance();
  const reset = () => TwoInstanceSingleton.reset();

  // One class, five consecutive calls (the alternation is global state, so a fresh object per case would
  // hide a broken implementation).
  reset();
  const got = [];
  for (let i = 0; i < 5; i++) {
    got.push(getInstance());
  }

  const slots = got.map((instance) => instance.slot());
  check(
    1,
    slots.join(",") === [0, 1, 0, 1, 0].join(","),
    `five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: [${slots.join(", ")}]`,
  );

  const samePattern = got[0] === got[2] && got[2] === got[4] && got[1] === got[3];
  check(2, samePattern, "even calls share one object, odd calls the other");

  check(3, got[0] !== got[1], "the two instances are distinct objects");

  reset();
  const unique = new Set();
  for (let i = 0; i < 20; i++) {
    unique.add(getInstance());
  }
  check(4, unique.size === 2, `only two instances ever exist over 20 calls | Expected: 2, Got: ${unique.size}`);

  reset();
  getInstance();
  const lazy = instances[0] !== null && instances[1] === null;
  check(5, lazy, "second instance not created until needed");

  // Java uses 10 threads x 10 calls; JS is single-threaded, so 10 async tasks x 10 calls interleave at await points
  // instead. Whatever the interleaving, the counter alternates globally: each slot is returned exactly 50 times
  // and only two objects are ever created.
  reset();
  const results = [];
  const tasks = [];
  for (let t = 0; t < 10; t++) {
    tasks.push(
      (async () => {
        for (let i = 0; i < 10; i++) {
          await new Promise((resolve) => setImmediate(resolve));
          results.push(getInstance());
        }
      })(),
    );
  }
  await Promise.all(tasks);
  const perSlot = [0, 0];
  const distinct = new Set();
  for (const instance of results) {
    perSlot[instance.slot()]++;
    distinct.add(instance);
  }
  const ok = perSlot[0] === 50 && perSlot[1] === 50 && distinct.size === 2;
  check(
    6,
    ok,
    `thread-safe: 100 concurrent calls | Expected: {0: 50, 1: 50}, Got: {0: ${perSlot[0]}, 1: ${perSlot[1]}}`,
  );

  if (failures > 0) process.exitCode = 1;
}

runTests().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
