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

"use strict";

/**
 * Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
 *   score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
 * until no score changes by more than `tolerance`. For d < 1 the update is a contraction, so it
 * converges to the unique fixed point.
 *
 * `links` is a Map from a site to the array of sites it links to. Sites that appear only as targets are
 * included. Repeated links count once, and a link from a site to itself is ignored (the prompt sums over
 * OTHER sites). A "dangling" site with no outgoing links would otherwise leak its score away; the standard
 * convention, used here, is to treat it as linking to every site equally, so scores always add up to 1.
 *
 * Returns a Map {site: score} (ordered by the site's string form, like Python's sort by repr). The damping d
 * must be in [0, 1), otherwise RangeError. Defaults: damping 0.85, tolerance 1e-12, at most 100000 iterations.
 *
 * Time Complexity: O(iterations * (N + E))
 * Space Complexity: O(N + E)
 */
function pagerank(links, damping = 0.85, tolerance = 1e-12, maxIterations = 100000) {
  if (!(0 <= damping && damping < 1)) {
    throw new RangeError("damping must be in [0, 1)");
  }
  const sites = sortedSites(links);
  const n = sites.length;
  if (n === 0) {
    return new Map();
  }
  const outgoing = outgoingIndices(links, sites);
  let scores = new Array(n).fill(1.0 / n);
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let dangling = 0;
    for (let s = 0; s < n; s++) {
      if (outgoing[s].length === 0) {
        dangling += scores[s];
      }
    }
    const base = (1 - damping) / n + (damping * dangling) / n;
    const next = new Array(n).fill(base);
    for (let s = 0; s < n; s++) {
      if (outgoing[s].length > 0) {
        const share = (damping * scores[s]) / outgoing[s].length;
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
function pagerankByLinearSolve(links, damping) {
  const sites = sortedSites(links);
  const n = sites.length;
  const outgoing = outgoingIndices(links, sites);
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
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
  const system = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      system[r][c] = (r === c ? 1.0 : 0.0) - damping * matrix[r][c];
    }
    system[r][n] = (1 - damping) / n;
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
  const scores = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    scores[i] = system[i][n] / system[i][i];
  }
  return toMap(sites, scores);
}

/** All sites (sources and targets), ordered by string form (ties keep first-seen order). */
function sortedSites(links) {
  const all = new Set(links.keys());
  for (const targets of links.values()) {
    for (const t of targets) {
      all.add(t);
    }
  }
  const sites = Array.from(all);
  sites.sort((a, b) => {
    const sa = String(a);
    const sb = String(b);
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  });
  return sites;
}

/** For each site index, the distinct other sites (as indices) it links to. */
function outgoingIndices(links, sites) {
  const index = new Map();
  for (let i = 0; i < sites.length; i++) {
    index.set(sites[i], i);
  }
  const outgoing = new Array(sites.length);
  for (let i = 0; i < sites.length; i++) {
    const targets = links.get(sites[i]);
    const distinct = new Set();
    if (targets !== undefined && targets !== null) {
      for (const target of targets) {
        if (i !== index.get(target)) {
          distinct.add(index.get(target));
        }
      }
    }
    outgoing[i] = Array.from(distinct);
  }
  return outgoing;
}

function toMap(sites, scores) {
  const result = new Map();
  for (let i = 0; i < sites.length; i++) {
    result.set(sites[i], scores[i]);
  }
  return result;
}

// --- Test Suite ---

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

/** Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function isClose(a, b, tol) {
  return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), tol);
}

function close(a, b, tol = 1e-9) {
  if (a.size !== b.size) return false;
  for (const key of a.keys()) {
    if (!b.has(key)) return false;
  }
  for (const [key, value] of a) {
    if (!isClose(value, b.get(key), tol)) return false;
  }
  return true;
}

function total(scores) {
  let sum = 0;
  for (const v of scores.values()) {
    sum += v;
  }
  return sum;
}

function show(map) {
  return "{" + Array.from(map, ([k, v]) => `${k}=${v}`).join(", ") + "}";
}

function runTests() {
  const twoSites = new Map([
    ["a", ["b"]],
    ["b", ["a"]],
  ]);
  let result = pagerank(twoSites);
  check(1, close(result, new Map([["a", 0.5], ["b", 0.5]])),
    `two sites linking to each other share the rank equally | Got: ${show(result)}`);

  const links = new Map([
    ["a", ["b", "c"]],
    ["b", ["c"]],
    ["c", ["a"]],
  ]);
  result = pagerank(links);
  check(2, isClose(total(result), 1, 1e-9) && result.get("c") > result.get("a") && result.get("a") > result.get("b"),
    `a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: ${show(result)}`);

  const first = result;
  const d = 0.85;
  const ok = isClose(first.get("a"), (1 - d) / 3 + d * first.get("c"), 1e-9)
    && isClose(first.get("b"), (1 - d) / 3 + (d * first.get("a")) / 2, 1e-9)
    && isClose(first.get("c"), (1 - d) / 3 + d * (first.get("a") / 2 + first.get("b")), 1e-9);
  check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

  check(4, pagerank(new Map()).size === 0, "no sites");

  const single = new Map([["x", []]]);
  check(5, close(pagerank(single), new Map([["x", 1.0]])), "a single site holds all the rank");

  const star = new Map([
    ["hub", []],
    ["s1", ["hub"]],
    ["s2", ["hub"]],
    ["s3", ["hub"]],
  ]);
  result = pagerank(star);
  check(6, isClose(total(result), 1, 1e-9) && result.get("hub") > 2 * result.get("s1")
      && isClose(result.get("s1"), result.get("s2"), 0),
    `a dangling hub (no outgoing links) keeps the total at 1 | Got: ${show(result)}`);

  const ring = new Map();
  const uniform = new Map();
  for (let i = 0; i < 6; i++) {
    ring.set(i, [(i + 1) % 6]);
    uniform.set(i, 1.0 / 6);
  }
  check(7, close(pagerank(ring), uniform), "a symmetric ring gives every site 1/6");

  check(8, close(pagerank(links, 0), new Map([["a", 1.0 / 3], ["b", 1.0 / 3], ["c", 1.0 / 3]])),
    "with damping 0 every site scores exactly 1/N");

  const errors = [];
  for (const bad of [1, 1.5, -0.1]) {
    if (!throwsError(() => pagerank(links, bad), RangeError)) {
      errors.push(bad);
    }
  }
  check(9, errors.length === 0, `damping outside [0, 1) raises RangeError | Accepted: [${errors.join(", ")}]`);

  const rng = new Random(143);
  const dampings = [0.5, 0.85, 0.99];
  let badCount = 0;
  for (let round = 0; round < 200; round++) {
    const n = 1 + rng.nextInt(8);
    const data = new Map();
    for (let i = 0; i < n; i++) {
      const targets = [];
      const count = rng.nextInt(4);
      for (let k = 0; k < count; k++) {
        targets.push(rng.nextInt(n));
      }
      data.set(i, targets);
    }
    const damping = dampings[rng.nextInt(dampings.length)];
    const iterated = pagerank(data, damping);
    if (!close(iterated, pagerankByLinearSolve(data, damping), 1e-8) || !isClose(total(iterated), 1, 1e-8)) {
      badCount++;
    }
  }
  check(10, badCount === 0,
    `200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: ${badCount}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
