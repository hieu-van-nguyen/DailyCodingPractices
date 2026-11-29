/*
 * This problem was asked by Microsoft.
 *
 * Implement the singleton pattern with a twist. First, instead of storing
 * one instance, store two instances. And in every even call of
 * getInstance(), return the first instance and in every odd call of
 * getInstance(), return the second instance
 */

export {};

/**
 * Holds at most two instances for the whole class and alternates between them on every getInstance() call.
 *
 * Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
 * the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
 *
 * Instances are created lazily, only when their slot is first needed. JavaScript runs getInstance() to completion
 * on a single thread (it contains no await), so the call counter and creation are atomic even when many async
 * tasks interleave, and exactly two instances ever exist.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
class TwoInstanceSingleton {
  // Package-visible in Java (the lazy-creation test reads it); not private here for the same reason.
  static readonly instances: (TwoInstanceSingleton | null)[] = [null, null];
  // number is fine for the counter: it would need 2^53 calls to lose precision.
  private static calls = 0;

  private readonly slotIndex: number;

  // Use getInstance(); the private constructor keeps callers from bypassing the pattern.
  private constructor(slot: number) {
    this.slotIndex = slot;
  }

  /** Which of the two slots (0 = first, 1 = second) this instance occupies. */
  slot(): number {
    return this.slotIndex;
  }

  static getInstance(): TwoInstanceSingleton {
    const slot = TwoInstanceSingleton.calls % 2;
    TwoInstanceSingleton.calls++;
    let instance = TwoInstanceSingleton.instances[slot];
    if (instance === null || instance === undefined) {
      instance = new TwoInstanceSingleton(slot);
      TwoInstanceSingleton.instances[slot] = instance;
    }
    return instance;
  }

  /** Test helper: forget all instances and the call counter. */
  static reset(): void {
    TwoInstanceSingleton.instances[0] = null;
    TwoInstanceSingleton.instances[1] = null;
    TwoInstanceSingleton.calls = 0;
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

async function main(): Promise<void> {
  // One class, five consecutive calls (the alternation is global state, so a fresh object per case would
  // hide a broken implementation).
  TwoInstanceSingleton.reset();
  const got: TwoInstanceSingleton[] = [];
  for (let i = 0; i < 5; i++) {
    got.push(TwoInstanceSingleton.getInstance());
  }

  const slots: number[] = got.map((instance) => instance.slot());
  check(
    1,
    JSON.stringify(slots) === JSON.stringify([0, 1, 0, 1, 0]),
    `five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: [${slots.join(", ")}]`,
  );

  const samePattern = got[0] === got[2] && got[2] === got[4] && got[1] === got[3];
  check(2, samePattern, "even calls share one object, odd calls the other");

  check(3, got[0] !== got[1], "the two instances are distinct objects");

  TwoInstanceSingleton.reset();
  const unique = new Set<TwoInstanceSingleton>(); // Set uses reference identity for objects
  for (let i = 0; i < 20; i++) {
    unique.add(TwoInstanceSingleton.getInstance());
  }
  check(4, unique.size === 2, `only two instances ever exist over 20 calls | Expected: 2, Got: ${unique.size}`);

  TwoInstanceSingleton.reset();
  TwoInstanceSingleton.getInstance();
  const lazy = TwoInstanceSingleton.instances[0] !== null && TwoInstanceSingleton.instances[1] === null;
  check(5, lazy, "second instance not created until needed");

  // 10 async tasks x 10 calls = 100 calls, interleaved at every await. Whatever the interleaving, the counter
  // alternates globally: each slot is returned exactly 50 times and only two objects are ever created.
  TwoInstanceSingleton.reset();
  const results: TwoInstanceSingleton[] = [];
  const tasks: Promise<void>[] = [];
  for (let t = 0; t < 10; t++) {
    tasks.push(
      (async (): Promise<void> => {
        for (let i = 0; i < 10; i++) {
          results.push(TwoInstanceSingleton.getInstance());
          await Promise.resolve();
        }
      })(),
    );
  }
  await Promise.all(tasks);
  const perSlot = [0, 0];
  const distinct = new Set<TwoInstanceSingleton>();
  for (const instance of results) {
    perSlot[instance.slot()] = (perSlot[instance.slot()] as number) + 1;
    distinct.add(instance);
  }
  const ok = perSlot[0] === 50 && perSlot[1] === 50 && distinct.size === 2;
  check(
    6,
    ok,
    `thread-safe: 100 concurrent calls | Expected: {0: 50, 1: 50}, Got: {0: ${perSlot[0]}, 1: ${perSlot[1]}}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
