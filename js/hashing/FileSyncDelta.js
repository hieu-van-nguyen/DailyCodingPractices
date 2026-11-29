/*
 * This problem was asked by Google.
 *
 * Implement a file syncing algorithm for two computers over a low-bandwidth
 * network. What if we know the files in the two computers are mostly the
 * same?
 */

"use strict";

const crypto = require("node:crypto");

const BLOCK_SIZE = 4;

const COPY = "COPY";
const LITERAL = "LITERAL";

/**
 * One instruction of a sync plan: either copy(index) (take block index of the data the receiver
 * already has) or literal(bytes) (the raw bytes, which must be transmitted).
 */
class Instruction {
  constructor(action, index, literalBytes) {
    this._action = action;
    this._index = index;
    this._literal = literalBytes;
  }

  static copy(index) {
    return new Instruction(COPY, index, null);
  }

  static literal(bytes) {
    return new Instruction(LITERAL, -1, Uint8Array.from(bytes));
  }

  action() {
    return this._action;
  }

  /** Index of the old block to copy (COPY only). */
  index() {
    return this._index;
  }

  /** The transmitted bytes (LITERAL only). */
  literal() {
    return Uint8Array.from(this._literal);
  }

  equals(other) {
    return (
      other instanceof Instruction &&
      this._action === other._action &&
      this._index === other._index &&
      bytesEqual(this._literal, other._literal)
    );
  }

  toString() {
    return this._action === COPY
      ? `copy(${this._index})`
      : `literal(${Buffer.from(this._literal).toString("latin1")})`;
  }
}

function bytesEqual(a, b) {
  if (a === null || b === null) {
    return a === b;
  }
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function hashBlock(block) {
  return crypto.createHash("sha256").update(block).digest("hex");
}

function split(data, blockSize) {
  const blocks = [];
  for (let i = 0; i < data.length; i += blockSize) {
    blocks.push(data.slice(i, Math.min(data.length, i + blockSize)));
  }
  return blocks;
}

/**
 * A simplified version of the rsync idea: instead of resending the whole file, split the data the
 * receiver already has (oldData) into fixed-size blocks and hash each one. Then walk the
 * sender's newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
 * just a tiny copy(index) reference instead of the raw bytes; otherwise transmit the literal bytes.
 * Only the delta (hashes plus literal/copy instructions) needs to cross the low-bandwidth link, not the whole
 * file.
 *
 * Simplification: matches are block-aligned only (no rolling window), so an insertion/deletion that shifts
 * later content out of alignment with the old block boundaries will fall back to literal blocks for
 * everything after the shift. A production implementation (true rsync) uses a rolling checksum to find
 * matches at any byte offset.
 *
 * Time Complexity: O(n + m), where n/m are the lengths of old/new data
 * Space Complexity: O(n) for the old-block hash index
 */
function computeSyncPlan(oldData, newData, blockSize = BLOCK_SIZE) {
  if (blockSize < 1) {
    throw new RangeError("blockSize must be at least 1");
  }
  const oldBlocks = split(oldData, blockSize);
  const hashToIndex = new Map();
  for (let index = 0; index < oldBlocks.length; index++) {
    const h = hashBlock(oldBlocks[index]);
    if (!hashToIndex.has(h)) {
      hashToIndex.set(h, index);
    }
  }

  const plan = [];
  for (const chunk of split(newData, blockSize)) {
    const oldIndex = hashToIndex.get(hashBlock(chunk));
    if (oldIndex !== undefined && bytesEqual(oldBlocks[oldIndex], chunk)) {
      plan.push(Instruction.copy(oldIndex));
    } else {
      plan.push(Instruction.literal(chunk));
    }
  }
  return plan;
}

/**
 * Reconstructs the new file on the receiving side: for each copy(index) instruction, pull the
 * corresponding block straight out of the data already on disk; for each literal(bytes) instruction,
 * use the bytes that were actually transmitted. Deliberately independent of computeSyncPlan: it must
 * work from the plan alone, the way a real receiver (which never sees newData) would.
 */
function applySyncPlan(oldData, plan, blockSize = BLOCK_SIZE) {
  if (blockSize < 1) {
    throw new RangeError("blockSize must be at least 1");
  }
  const oldBlocks = split(oldData, blockSize);
  const pieces = [];
  let total = 0;
  for (const instruction of plan) {
    const bytes = instruction.action() === COPY ? oldBlocks[instruction.index()] : instruction.literal();
    pieces.push(bytes);
    total += bytes.length;
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const piece of pieces) {
    result.set(piece, offset);
    offset += piece.length;
  }
  return result;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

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

function bytes(text) {
  return new Uint8Array(Buffer.from(text, "latin1"));
}

function all(plan, action) {
  return plan.every((instruction) => instruction.action() === action);
}

function any(plan, action) {
  return plan.some((instruction) => instruction.action() === action);
}

function runTests() {
  const oldData = bytes("the quick brown fox jumps over the lazy dog");

  // Identical files: every block should be a copy reference.
  const plan1 = computeSyncPlan(oldData, oldData);
  const reconstructed1 = applySyncPlan(oldData, plan1);
  check(1, all(plan1, COPY) && bytesEqual(reconstructed1, oldData), "Identical files -> all copy instructions, round-trips");

  // Completely different file: every block should be literal.
  const newData2 = bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
  const plan2 = computeSyncPlan(oldData, newData2);
  const reconstructed2 = applySyncPlan(oldData, plan2);
  check(2, all(plan2, LITERAL) && bytesEqual(reconstructed2, newData2), "Completely different file -> all literal, round-trips");

  // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
  // still be copies.
  const newData3 = bytes("the quick GREEN fox jumps over the lazy dog");
  const plan3 = computeSyncPlan(oldData, newData3);
  const reconstructed3 = applySyncPlan(oldData, plan3);
  const hasMix = any(plan3, COPY) && any(plan3, LITERAL);
  check(3, hasMix && bytesEqual(reconstructed3, newData3), "Partial change -> mix of copy/literal, round-trips");

  // Empty old file: nothing to copy from, everything must be literal.
  const plan4 = computeSyncPlan(new Uint8Array(0), newData2);
  const reconstructed4 = applySyncPlan(new Uint8Array(0), plan4);
  check(4, all(plan4, LITERAL) && bytesEqual(reconstructed4, newData2), "Empty old file -> all literal, round-trips");

  // Empty new file: empty plan, empty reconstruction.
  const plan5 = computeSyncPlan(oldData, new Uint8Array(0));
  const reconstructed5 = applySyncPlan(oldData, plan5);
  check(5, plan5.length === 0 && reconstructed5.length === 0, "Empty new file -> empty plan, empty round-trip");

  // Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
  const shifted = bytes("XX" + Buffer.from(oldData).toString("latin1"));
  const plan6 = computeSyncPlan(oldData, shifted);
  check(6, bytesEqual(applySyncPlan(oldData, plan6), shifted), "an insertion that shifts block alignment still round-trips (via literals)");

  const rng = new Random(77);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const before = new Uint8Array(rng.nextInt(40));
    for (let i = 0; i < before.length; i++) {
      before[i] = "a".charCodeAt(0) + rng.nextInt(3);
    }
    const after = Uint8Array.from(before);
    for (let i = 0; i < after.length; i++) {
      if (rng.nextInt(10) === 0) {
        after[i] = "a".charCodeAt(0) + rng.nextInt(3);
      }
    }
    const blockSize = 1 + rng.nextInt(6);
    if (!bytesEqual(applySyncPlan(before, computeSyncPlan(before, after, blockSize), blockSize), after)) {
      bad++;
    }
  }
  check(7, bad === 0, `300 seeded random edits with random block sizes all round-trip | Bad: ${bad}`);

  check(8, throwsError(() => computeSyncPlan(oldData, oldData, 0), RangeError), "block size < 1 raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
