/*
 * This problem was asked by Google.
 *
 * Implement a file syncing algorithm for two computers over a low-bandwidth
 * network. What if we know the files in the two computers are mostly the
 * same?
 */

import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";

const BLOCK_SIZE = 4;

const Action = { COPY: "COPY", LITERAL: "LITERAL" } as const;
type Action = (typeof Action)[keyof typeof Action];

/**
 * One instruction of a sync plan: either `copy(index)` (take block `index` of the data the receiver
 * already has) or `literal(bytes)` (the raw bytes, which must be transmitted).
 */
class Instruction {
  readonly #action: Action;
  readonly #index: number;
  readonly #literal: Uint8Array | null;

  private constructor(action: Action, index: number, literal: Uint8Array | null) {
    this.#action = action;
    this.#index = index;
    this.#literal = literal;
  }

  static copy(index: number): Instruction {
    return new Instruction(Action.COPY, index, null);
  }

  static literal(bytes: Uint8Array): Instruction {
    return new Instruction(Action.LITERAL, -1, bytes.slice());
  }

  action(): Action {
    return this.#action;
  }

  /** Index of the old block to copy (COPY only). */
  index(): number {
    return this.#index;
  }

  /** The transmitted bytes (LITERAL only). */
  literal(): Uint8Array {
    return (this.#literal as Uint8Array).slice();
  }

  equals(o: unknown): boolean {
    return (
      o instanceof Instruction &&
      this.#action === o.#action &&
      this.#index === o.#index &&
      (this.#literal === null || o.#literal === null ? this.#literal === o.#literal : bytesEqual(this.#literal, o.#literal))
    );
  }

  toString(): string {
    return this.#action === Action.COPY
      ? `copy(${this.#index})`
      : `literal(${Buffer.from(this.#literal as Uint8Array).toString("latin1")})`;
  }
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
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

function hashBlock(block: Uint8Array): string {
  return createHash("sha256").update(block).digest("hex");
}

function split(data: Uint8Array, blockSize: number): Uint8Array[] {
  const blocks: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += blockSize) {
    blocks.push(data.slice(i, Math.min(data.length, i + blockSize)));
  }
  return blocks;
}

/**
 * A simplified version of the rsync idea: instead of resending the whole file, split the data the
 * receiver already has (oldData) into fixed-size blocks and hash each one. Then walk the
 * sender's newData in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
 * just a tiny `copy(index)` reference instead of the raw bytes; otherwise transmit the literal bytes.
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
function computeSyncPlan(oldData: Uint8Array, newData: Uint8Array, blockSize: number = BLOCK_SIZE): Instruction[] {
  if (blockSize < 1) {
    throw new Error("blockSize must be at least 1");
  }
  const oldBlocks = split(oldData, blockSize);
  const hashToIndex = new Map<string, number>();
  for (let index = 0; index < oldBlocks.length; index++) {
    const hash = hashBlock(oldBlocks[index]);
    if (!hashToIndex.has(hash)) {
      hashToIndex.set(hash, index);
    }
  }

  const plan: Instruction[] = [];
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
 * Reconstructs the new file on the receiving side: for each `copy(index)` instruction, pull the
 * corresponding block straight out of the data already on disk; for each `literal(bytes)` instruction,
 * use the bytes that were actually transmitted. Deliberately independent of computeSyncPlan: it must
 * work from the plan alone, the way a real receiver (which never sees newData) would.
 */
function applySyncPlan(oldData: Uint8Array, plan: Instruction[], blockSize: number = BLOCK_SIZE): Uint8Array {
  if (blockSize < 1) {
    throw new Error("blockSize must be at least 1");
  }
  const oldBlocks = split(oldData, blockSize);
  const parts: Uint8Array[] = [];
  let total = 0;
  for (const instruction of plan) {
    const bytes = instruction.action() === Action.COPY ? oldBlocks[instruction.index()] : instruction.literal();
    parts.push(bytes);
    total += bytes.length;
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function bytes(text: string): Uint8Array {
  return new Uint8Array(Buffer.from(text, "latin1"));
}

function all(plan: Instruction[], action: Action): boolean {
  return plan.every((instruction) => instruction.action() === action);
}

function any(plan: Instruction[], action: Action): boolean {
  return plan.some((instruction) => instruction.action() === action);
}

/** Seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const oldData = bytes("the quick brown fox jumps over the lazy dog");

  // Identical files: every block should be a copy reference.
  const plan1 = computeSyncPlan(oldData, oldData);
  const reconstructed1 = applySyncPlan(oldData, plan1);
  check(1, all(plan1, Action.COPY) && bytesEqual(reconstructed1, oldData), "Identical files -> all copy instructions, round-trips");

  // Completely different file: every block should be literal.
  const newData2 = bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
  const plan2 = computeSyncPlan(oldData, newData2);
  const reconstructed2 = applySyncPlan(oldData, plan2);
  check(2, all(plan2, Action.LITERAL) && bytesEqual(reconstructed2, newData2), "Completely different file -> all literal, round-trips");

  // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
  // still be copies.
  const newData3 = bytes("the quick GREEN fox jumps over the lazy dog");
  const plan3 = computeSyncPlan(oldData, newData3);
  const reconstructed3 = applySyncPlan(oldData, plan3);
  const hasMix = any(plan3, Action.COPY) && any(plan3, Action.LITERAL);
  check(3, hasMix && bytesEqual(reconstructed3, newData3), "Partial change -> mix of copy/literal, round-trips");

  // Empty old file: nothing to copy from, everything must be literal.
  const plan4 = computeSyncPlan(new Uint8Array(0), newData2);
  const reconstructed4 = applySyncPlan(new Uint8Array(0), plan4);
  check(4, all(plan4, Action.LITERAL) && bytesEqual(reconstructed4, newData2), "Empty old file -> all literal, round-trips");

  // Empty new file: empty plan, empty reconstruction.
  const plan5 = computeSyncPlan(oldData, new Uint8Array(0));
  const reconstructed5 = applySyncPlan(oldData, plan5);
  check(5, plan5.length === 0 && reconstructed5.length === 0, "Empty new file -> empty plan, empty round-trip");

  // Extra (Java-only) checks: a shifted insertion still round-trips, and bad block sizes are rejected.
  const shifted = bytes("XX" + Buffer.from(oldData).toString("latin1"));
  const plan6 = computeSyncPlan(oldData, shifted);
  check(6, bytesEqual(applySyncPlan(oldData, plan6), shifted), "an insertion that shifts block alignment still round-trips (via literals)");

  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const before = new Uint8Array(nextInt(rng, 40));
    for (let i = 0; i < before.length; i++) {
      before[i] = 97 + nextInt(rng, 3);
    }
    const after = before.slice();
    for (let i = 0; i < after.length; i++) {
      if (nextInt(rng, 10) === 0) {
        after[i] = 97 + nextInt(rng, 3);
      }
    }
    const blockSize = 1 + nextInt(rng, 6);
    if (!bytesEqual(applySyncPlan(before, computeSyncPlan(before, after, blockSize), blockSize), after)) {
      bad++;
    }
  }
  check(7, bad === 0, `300 seeded random edits with random block sizes all round-trip | Bad: ${bad}`);

  let rejected = false;
  try {
    computeSyncPlan(oldData, oldData, 0);
  } catch (expected: unknown) {
    rejected = true;
  }
  check(8, rejected, "block size < 1 raises an error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
