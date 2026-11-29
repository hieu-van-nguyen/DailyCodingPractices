/*
 * This problem was asked by Affirm.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock. You're also given
 * a number fee that represents a transaction fee for each buy and sell
 * transaction.
 *
 * You must buy before you can sell the stock, but you can make as many
 * transactions as you like.
 *
 * For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
 * since you could buy the stock at 1 dollar, and sell at 8 dollars, and
 * then buy it at 4 dollars and sell it at 10 dollars. Since we did two
 * transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
 * 4 dollars of fees.
 */

export {};

const INT64_MIN = -(2n ** 63n);
const INT64_MAX = 2n ** 63n - 1n;

function exact(x: bigint): bigint {
  if (x < INT64_MIN || x > INT64_MAX) {
    throw new RangeError("long overflow");
  }
  return x;
}

/** Java Math.addExact on long (bigint here): throws RangeError beyond the signed 64-bit range. */
function addExact(a: bigint, b: bigint): bigint {
  return exact(a + b);
}

/** Java Math.subtractExact on long (bigint here). */
function subtractExact(a: bigint, b: bigint): bigint {
  return exact(a - b);
}

function max(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

/**
 * Two-state DP, one pass. `cash` is the best profit while holding no stock, `held` the best profit
 * while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
 * example does: two transactions, a $4 fee), here at the moment of sale:
 *
 *     cash = max(cash, held + price - fee)    // sell today, or stay out
 *     held = max(held, cash - price)          // buy today, or keep holding
 *
 * `held` starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
 * a boolean flag plays that role so no sentinel value can overflow. The answer is `cash` after the last
 * day; because doing nothing is allowed, it is never negative. Arithmetic uses overflow-checked helpers
 * (Java Math.*Exact on long, so bigint here), so values beyond the long range throw RangeError rather than
 * silently wrapping.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxProfitWithFee(prices: bigint[], fee: bigint): bigint {
  let cash = 0n;
  let held = 0n;
  let canHold = false;
  for (const price of prices) {
    if (canHold) {
      cash = max(cash, subtractExact(addExact(held, price), fee));
    }
    const buy = subtractExact(cash, price);
    if (!canHold || buy > held) {
      held = buy;
      canHold = true;
    }
  }
  return cash;
}

/** Independent oracle: try every do-nothing / buy / sell choice per day (n small). */
function maxProfitWithFeeBruteForce(prices: bigint[], fee: bigint): bigint {
  const best: bigint[] = [0n];
  explore(prices, fee, 0, false, 0n, best);
  return best[0];
}

function explore(prices: bigint[], fee: bigint, day: number, holding: boolean, profit: bigint, best: bigint[]): void {
  if (day === prices.length) {
    if (!holding) {
      best[0] = max(best[0], profit);
    }
    return;
  }
  explore(prices, fee, day + 1, holding, profit, best); // do nothing
  if (holding) {
    explore(prices, fee, day + 1, false, profit + prices[day] - fee, best); // sell, pay the fee
  } else {
    explore(prices, fee, day + 1, true, profit - prices[day], best); // buy
  }
}

// --- Test Suite ---

/** Mulberry32 seeded generator (the stream differs from java.util.Random). */
class Rng {
  private next: () => number;

  constructor(seed: number) {
    let a = seed >>> 0;
    this.next = (): number => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextInt(n: number): number {
    return Math.floor(this.next() * n);
  }
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.toString: [1, 2, 3]. */
function fmt(a: readonly bigint[]): string {
  return `[${a.join(", ")}]`;
}

function main(): void {
  const pricesCases: bigint[][] = [
    [1n, 3n, 2n, 8n, 4n, 10n],
    [],
    [5n],
    [5n, 4n, 3n, 2n, 1n], // prices only fall: never trade
    [1n, 2n, 3n, 4n, 5n], // one long hold: 5 - 1 - 1
    [1n, 3n, 7n, 5n, 10n, 3n], // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
    [1n, 5n], // the fee exceeds the gain
    [1n, 4n, 1n, 4n], // two trips of 3, fee 1 each
    [2n, 2n, 2n],
  ];
  const fees = [2n, 2n, 1n, 0n, 1n, 3n, 10n, 1n, 0n];
  const expecteds = [9n, 0n, 0n, 0n, 3n, 6n, 0n, 4n, 0n];
  let number = 0;
  for (let i = 0; i < pricesCases.length; i++) {
    number++;
    const result = maxProfitWithFee(pricesCases[i], fees[i]);
    check(
      number,
      result === expecteds[i],
      `prices=${fmt(pricesCases[i])}, fee=${fees[i]} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  number++;
  const rng = new Rng(13);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const prices: bigint[] = new Array<bigint>(rng.nextInt(9)).fill(0n);
    for (let i = 0; i < prices.length; i++) {
      prices[i] = BigInt(1 + rng.nextInt(12));
    }
    const fee = BigInt(rng.nextInt(5));
    if (maxProfitWithFee(prices, fee) !== maxProfitWithFeeBruteForce(prices, fee)) {
      bad++;
    }
  }
  check(number, bad === 0, `300 seeded random cases match the exhaustive search | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
