/*
 * This problem was asked by Google.
 *
 * PageRank is an algorithm used by Google to rank the importance of different
 * websites. While there have been changes over the years, the central idea is
 * to assign each site a score based on the importance of other pages that
 * link to that page.
 *
 * More mathematically, suppose there are N sites, and each site i has a
 * certain count Ci of outgoing links. Then the score for a particular site Sj
 * is defined as :
 *
 * score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
 * score(Sz) / Cz))
 *
 * Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
 * outgoing links to Sj, and d is a damping factor, usually set to around
 * 0.85, used to model the probability that a user will stop searching.
 *
 * Given a directed graph of links between various websites, write a program
 * that calculates each site's page rank.
 */

export {};

/**
 * Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
 * `score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)`
 * until no score changes by more than `tolerance`. For d < 1 the update is a contraction, so it
 * converges to the unique fixed point. Defaults: damping 0.85, tolerance 1e-12, at most 100000 iterations.
 *
 * `links` maps a site to the sites it links to. Sites that appear only as targets are included.
 * Repeated links count once, and a link from a site to itself is ignored (the prompt sums over OTHER sites).
 * A "dangling" site with no outgoing links would otherwise leak its score away; the standard convention,
 * used here, is to treat it as linking to every site equally, so scores always add up to 1.
 *
 * Returns {site: score} (ordered by the site's string form, like Python's sort by repr). The damping d
 * must be in [0, 1), otherwise an Error is thrown.
 *
 * Time Complexity: O(iterations * (N + E))
 * Space Complexity: O(N + E)
 */
function pagerank<T>(links: Map<T, Iterable<T>>, damping: number = 0.85, tolerance: number = 1e-12,
                     maxIterations: number = 100_000): Map<T, number> {
  if (!(0 <= damping && damping < 1)) {
    throw new Error("damping must be in [0, 1)");
  }
  const sites = sortedSites(links);
  const n = sites.length;
  if (n === 0) {
    return new Map<T, number>();
  }
  const outgoing = outgoingIndices(links, sites);
  let scores: number[] = new Array<number>(n).fill(1.0 / n);
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let dangling = 0;
    for (let s = 0; s < n; s++) {
      if (outgoing[s].length === 0) {
        dangling += scores[s];
      }
    }
    const base = (1 - damping) / n + damping * dangling / n;
    const next: number[] = new Array<number>(n).fill(base);
    for (let s = 0; s < n; s++) {
      if (outgoing[s].length > 0) {
        const share = damping * scores[s] / outgoing[s].length;
        for (const target of outgoing[s]) {
          next[target] += share;
        }
      }
    }
    let change = 0;
    for (let s = 0; s < n; s++) {
      change = Math.max(change, Math.abs(next[s] - scores[s]));
    }
    scores = next;
    if (change < tolerance) {
      break;
    }
  }
  return toMap(sites, scores);
}

/**
 * Independent oracle: the scores are the solution of the linear system (I - d * M) s = (1 - d) / N * 1, with
 * M the column-stochastic link matrix (dangling columns uniform). Solved by Gaussian elimination with
 * partial pivoting, no iteration.
 */
function pagerankByLinearSolve<T>(links: Map<T, Iterable<T>>, damping: number): Map<T, number> {
  const sites = sortedSites(links);
  const n = sites.length;
  const outgoing = outgoingIndices(links, sites);
  const matrix: number[][] = [];
  for (let r = 0; r < n; r++) {
    matrix.push(new Array<number>(n).fill(0));
  }
  for (let column = 0; column < n; column++) {
    if (outgoing[column].length > 0) {
      for (const target of outgoing[column]) {
        matrix[target][column] += 1.0 / outgoing[column].length;
      }
    } else {
      for (let row = 0; row < n; row++) {
        matrix[row][column] += 1.0 / n;
      }
    }
  }
  const system: number[][] = [];
  for (let r = 0; r < n; r++) {
    const line: number[] = new Array<number>(n + 1).fill(0);
    for (let c = 0; c < n; c++) {
      line[c] = (r === c ? 1.0 : 0.0) - damping * matrix[r][c];
    }
    line[n] = (1 - damping) / n;
    system.push(line);
  }
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(system[r][col]) > Math.abs(system[pivot][col])) {
        pivot = r;
      }
    }
    const swap = system[col];
    system[col] = system[pivot];
    system[pivot] = swap;
    for (let row = 0; row < n; row++) {
      if (row !== col) {
        const factor = system[row][col] / system[col][col];
        for (let k = col; k <= n; k++) {
          system[row][k] -= factor * system[col][k];
        }
      }
    }
  }
  const scores: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    scores[i] = system[i][n] / system[i][i];
  }
  return toMap(sites, scores);
}

/** All sites (sources and targets), ordered by string form (ties keep first-seen order). */
function sortedSites<T>(links: Map<T, Iterable<T>>): T[] {
  const all = new Set<T>(links.keys());
  for (const targets of links.values()) {
    for (const target of targets) {
      all.add(target);
    }
  }
  const sites = [...all];
  sites.sort((a, b) => {
    const x = String(a);
    const y = String(b);
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return sites;
}

/** For each site index, the distinct other sites (as indices) it links to. */
function outgoingIndices<T>(links: Map<T, Iterable<T>>, sites: T[]): number[][] {
  const index = new Map<T, number>();
  for (let i = 0; i < sites.length; i++) {
    index.set(sites[i], i);
  }
  const outgoing: number[][] = [];
  for (let i = 0; i < sites.length; i++) {
    const targets = links.get(sites[i]);
    const distinct = new Set<number>();
    if (targets !== undefined) {
      for (const target of targets) {
        const j = index.get(target) as number;
        if (i !== j) {
          distinct.add(j);
        }
      }
    }
    outgoing.push([...distinct]);
  }
  return outgoing;
}

function toMap<T>(sites: T[], scores: number[]): Map<T, number> {
  const result = new Map<T, number>();
  for (let i = 0; i < sites.length; i++) {
    result.set(sites[i], scores[i]);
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

/** Java-style double text: integral values print with one decimal. */
function fmtNum(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

/** Java Map.toString style: {a=0.5, b=0.5}. */
function fmtMap<T>(m: Map<T, number>): string {
  return `{${[...m].map(([k, v]) => `${String(k)}=${fmtNum(v)}`).join(", ")}}`;
}

function isClose(a: number, b: number, tol: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), tol);
}

function close<T>(a: Map<T, number>, b: Map<T, number>, tol: number = 1e-9): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    if (!b.has(key)) {
      return false;
    }
    if (!isClose(value, b.get(key) as number, tol)) {
      return false;
    }
  }
  return true;
}

function total(scores: Map<unknown, number>): number {
  let sum = 0;
  for (const v of scores.values()) {
    sum += v;
  }
  return sum;
}

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const twoSites = new Map<string, string[]>([["a", ["b"]], ["b", ["a"]]]);
  let result: Map<string, number> = pagerank(twoSites);
  check(1, close(result, new Map([["a", 0.5], ["b", 0.5]])),
    `two sites linking to each other share the rank equally | Got: ${fmtMap(result)}`);

  const links = new Map<string, string[]>([["a", ["b", "c"]], ["b", ["c"]], ["c", ["a"]]]);
  result = pagerank(links);
  const ra = result.get("a") as number;
  const rb = result.get("b") as number;
  const rc = result.get("c") as number;
  check(2, isClose(total(result), 1, 1e-9) && rc > ra && ra > rb,
    `a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: ${fmtMap(result)}`);

  const first = result;
  const d = 0.85;
  const fa = first.get("a") as number;
  const fb = first.get("b") as number;
  const fc = first.get("c") as number;
  const ok = isClose(fa, (1 - d) / 3 + d * fc, 1e-9)
    && isClose(fb, (1 - d) / 3 + d * fa / 2, 1e-9)
    && isClose(fc, (1 - d) / 3 + d * (fa / 2 + fb), 1e-9);
  check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

  check(4, pagerank(new Map<string, string[]>()).size === 0, "no sites");

  const single = new Map<string, string[]>([["x", []]]);
  check(5, close(pagerank(single), new Map([["x", 1.0]])), "a single site holds all the rank");

  const star = new Map<string, string[]>([["hub", []], ["s1", ["hub"]], ["s2", ["hub"]], ["s3", ["hub"]]]);
  result = pagerank(star);
  check(6, isClose(total(result), 1, 1e-9) && (result.get("hub") as number) > 2 * (result.get("s1") as number)
      && isClose(result.get("s1") as number, result.get("s2") as number, 0),
    `a dangling hub (no outgoing links) keeps the total at 1 | Got: ${fmtMap(result)}`);

  const ring = new Map<number, number[]>();
  const uniform = new Map<number, number>();
  for (let i = 0; i < 6; i++) {
    ring.set(i, [(i + 1) % 6]);
    uniform.set(i, 1.0 / 6);
  }
  check(7, close(pagerank(ring), uniform), "a symmetric ring gives every site 1/6");

  check(8, close(pagerank(links, 0), new Map([["a", 1.0 / 3], ["b", 1.0 / 3], ["c", 1.0 / 3]])),
    "with damping 0 every site scores exactly 1/N");

  const errors: number[] = [];
  for (const bad of [1, 1.5, -0.1]) {
    try {
      pagerank(links, bad);
      errors.push(bad);
    } catch (expected: unknown) {
      // expected
    }
  }
  check(9, errors.length === 0,
    `damping outside [0, 1) raises an Error | Accepted: [${errors.map(fmtNum).join(", ")}]`);

  const rand = mulberry32(143);
  const nextInt = (bound: number): number => Math.floor(rand() * bound);
  const dampings = [0.5, 0.85, 0.99];
  let bad = 0;
  for (let round = 0; round < 200; round++) {
    const n = 1 + nextInt(8);
    const data = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const targets: number[] = [];
      const count = nextInt(4);
      for (let k = 0; k < count; k++) {
        targets.push(nextInt(n));
      }
      data.set(i, targets);
    }
    const damping = dampings[nextInt(dampings.length)];
    const iterated = pagerank(data, damping);
    if (!close(iterated, pagerankByLinearSolve(data, damping), 1e-8) || !isClose(total(iterated), 1, 1e-8)) {
      bad++;
    }
  }
  check(10, bad === 0,
    `200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
