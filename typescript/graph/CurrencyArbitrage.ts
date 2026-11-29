/*
 * This problem was asked by Jane Street.
 *
 * Suppose you are given a table of currency exchange rates, represented as
 * a 2D array. Determine whether there is a possible arbitrage: that is,
 * whether there is some sequence of trades you can make, starting with some
 * amount A of any currency, so that you can end up with some amount greater
 * than A of that currency.
 *
 * There are no transaction costs and you can trade fractional quantities.
 */

export {};

/** -log(rate); a rate that is not a positive number has no logarithm (the Python math.log raises ValueError). */
function weight(rate: number): number {
  if (!(rate > 0)) {
    throw new Error(`exchange rates must be positive, got ${rate}`);
  }
  return -Math.log(rate);
}

/**
 * Converting currency i to currency j multiplies your amount by rates[i][j]. A profitable cycle exists iff
 * the product of rates around it exceeds 1, i.e. iff the sum of -log(rate) around it is negative -- a
 * negative cycle. Build that weighted graph and run Bellman-Ford from node 0; since the rate matrix is
 * complete (every pair of currencies has a direct rate), every node is reachable from node 0, so a single
 * run finds any negative cycle in the graph. The diagonal is ignored. A tolerance of 1e-9 absorbs
 * floating-point noise in the final check.
 *
 * Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
 * Space Complexity: O(V)
 */
function hasArbitrage(rates: number[][]): boolean {
  const n = rates.length;
  if (n === 0) {
    return false;
  }

  const dist: number[] = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  dist[0] = 0.0;

  for (let round = 0; round < n - 1; round++) {
    for (let u = 0; u < n; u++) {
      if (dist[u] === Number.POSITIVE_INFINITY) {
        continue;
      }
      for (let v = 0; v < n; v++) {
        if (u === v) {
          continue;
        }
        const w = weight(rates[u][v]);
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
        }
      }
    }
  }

  for (let u = 0; u < n; u++) {
    if (dist[u] === Number.POSITIVE_INFINITY) {
      continue;
    }
    for (let v = 0; v < n; v++) {
      if (u === v) {
        continue;
      }
      const w = weight(rates[u][v]);
      if (dist[u] + w < dist[v] - 1e-9) {
        return true;
      }
    }
  }

  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const noArbitrage: number[][] = [
    [1.0, 0.5, 0.25],
    [2.0, 1.0, 0.5],
    [4.0, 2.0, 1.0],
  ];

  const arbitrage: number[][] = [
    [1.0, 0.8, 0.57],
    [1.25, 1.0, 0.7],
    [1.9, 1.5, 1.0],
  ];

  const tables: number[][][] = [noArbitrage, arbitrage, [[1.0]], []];
  const expected: boolean[] = [false, true, false, false];
  const notes: string[] = ["consistent rates", "profitable cycle exists", "single currency, trivially no arbitrage", "empty table"];
  let number = 0;
  for (let i = 0; i < tables.length; i++) {
    number++;
    const result = hasArbitrage(tables[i]);
    check(number, result === expected[i], `${notes[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra checks.
  number++;
  check(number, hasArbitrage([[1.0, 2.0], [0.6, 1.0]]) && !hasArbitrage([[1.0, 2.0], [0.5, 1.0]]),
    "two currencies: 2 * 0.6 = 1.2 is a profit, 2 * 0.5 = 1 is not");

  number++;
  let threw = false;
  try {
    hasArbitrage([[1.0, 0.0], [1.0, 1.0]]);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(number, threw, "a zero exchange rate has no logarithm: IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
