/*
 * This problem was asked by Facebook.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock once. You must
 * buy before you can sell it.
 *
 * For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
 * could buy the stock at 5 dollars and sell it at 10 dollars.
 */

export {};

/**
 * Single pass tracking the lowest price seen so far; at each day, the best possible profit from selling today
 * is today's price minus that running minimum. No future information is needed to know the best buy point up
 * to any given day. An empty array (or one that never rises) gives 0, meaning no trade. The Java version used a
 * `long` so differences of extreme int prices cannot overflow; here a `number` is exact because prices are
 * 32-bit ints, so every difference stays far below 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxProfit(prices: readonly number[]): number {
  if (prices.length === 0) {
    return 0;
  }

  let minPriceSoFar = prices[0];
  let bestProfit = 0;

  for (let i = 1; i < prices.length; i++) {
    bestProfit = Math.max(bestProfit, prices[i] - minPriceSoFar);
    minPriceSoFar = Math.min(minPriceSoFar, prices[i]);
  }

  return bestProfit;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [9, 11, 8, 5, 7, 10],
    [],
    [5],
    [7, 6, 5, 4, 3], // strictly decreasing, never profitable
    [1, 2, 3, 4, 5], // strictly increasing, buy first sell last
    [3, 3, 3], // no movement
  ];
  const expected: number[] = [5, 0, 0, 0, 4, 0];

  for (let i = 0; i < inputs.length; i++) {
    const result = maxProfit(inputs[i]);
    check(i + 1, result === expected[i],
      `Input: ${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
