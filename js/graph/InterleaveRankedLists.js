/*
 * This problem was asked by Spotify.
 *
 * You have access to ranked lists of songs for various users. Each song is
 * represented as an integer, and more preferred songs appear earlier in each
 * list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
 * best, followed by songs 1 and 7.
 *
 * Given a set of these ranked lists, interleave them to create a playlist that
 * satisfies everyone's priorities.
 *
 * For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
 * this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]
 */

"use strict";

/** Small binary min-heap ordered by a comparator. */
class MinHeap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  add(value) {
    const items = this.items;
    items.push(value);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.compare(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.compare(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  next32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.next32() / 4294967296;
  }

  nextBoolean() {
    return this.nextInt(2) === 1;
  }

  /** In-place Fisher-Yates shuffle (like Collections.shuffle). */
  shuffle(list) {
    for (let i = list.length; i > 1; i--) {
      const j = this.nextInt(i);
      [list[i - 1], list[j]] = [list[j], list[i - 1]];
    }
  }
}

/**
 * A playlist satisfies everyone when, for every user, their songs appear in the playlist in the same relative
 * order as in their list. That is a topological ordering problem: each consecutive pair (a, b) in a list is an
 * edge a -> b ("a before b"), and consecutive pairs are enough because the order is transitive.
 * 1. Build the edge set and the in-degrees (duplicate edges from different users are counted once).
 * 2. Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A min-heap picks the smallest song
 *    number among the ready ones, so the answer is deterministic and is the lexicographically smallest valid
 *    playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].
 * 3. If songs remain when no song is ready, the users disagree in a cycle (one wants a before b, another b
 *    before a, possibly through other songs): no playlist exists, so RangeError.
 * Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
 * cannot be ranked and throws RangeError. Songs are integers (they need an ordering for the tie-break).
 *
 * Time Complexity: O(S log S + L) for S distinct songs and L total list length
 * Space Complexity: O(S + L)
 */
function buildPlaylist(rankedLists) {
  const successors = new Map();
  const inDegree = new Map();
  for (const ranking of rankedLists) {
    if (new Set(ranking).size !== ranking.length) {
      throw new RangeError("a ranked list repeats a song: " + fmt(ranking));
    }
    for (const song of ranking) {
      if (!successors.has(song)) successors.set(song, new Set());
      if (!inDegree.has(song)) inDegree.set(song, 0);
    }
    for (let i = 0; i + 1 < ranking.length; i++) {
      const earlier = ranking[i];
      const later = ranking[i + 1];
      const set = successors.get(earlier);
      if (!set.has(later)) {
        set.add(later);
        inDegree.set(later, inDegree.get(later) + 1);
      }
    }
  }

  const ready = new MinHeap((a, b) => a - b);
  for (const [song, degree] of inDegree) {
    if (degree === 0) ready.add(song);
  }
  const playlist = [];
  while (!ready.isEmpty()) {
    const song = ready.poll();
    playlist.push(song);
    for (const later of successors.get(song)) {
      const remaining = inDegree.get(later) - 1;
      inDegree.set(later, remaining);
      if (remaining === 0) ready.add(later);
    }
  }
  if (playlist.length !== inDegree.size) {
    throw new RangeError("the ranked lists contradict each other: no playlist satisfies everyone");
  }
  return playlist;
}

/** True if the playlist holds every song once and keeps each user's songs in their order. */
function satisfiesEveryone(playlist, rankedLists) {
  const songs = new Set();
  for (const ranking of rankedLists) {
    for (const s of ranking) songs.add(s);
  }
  const playlistSet = new Set(playlist);
  if (playlist.length !== playlistSet.size || playlistSet.size !== songs.size) {
    return false;
  }
  for (const s of songs) {
    if (!playlistSet.has(s)) return false;
  }
  const position = new Map();
  for (let i = 0; i < playlist.length; i++) {
    position.set(playlist[i], i);
  }
  for (const ranking of rankedLists) {
    for (let i = 0; i + 1 < ranking.length; i++) {
      if (position.get(ranking[i]) >= position.get(ranking[i + 1])) {
        return false;
      }
    }
  }
  return true;
}

/** Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or null. */
function bestPlaylistByBruteForce(rankedLists) {
  const sortedSet = new Set();
  for (const ranking of rankedLists) {
    for (const s of ranking) sortedSet.add(s);
  }
  const sorted = [...sortedSet].sort((a, b) => a - b);
  return search(sorted, [], new Array(sorted.length).fill(false), rankedLists);
}

/** Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins. */
function search(songs, prefix, used, rankedLists) {
  if (prefix.length === songs.length) {
    return satisfiesEveryone(prefix, rankedLists) ? prefix.slice() : null;
  }
  for (let i = 0; i < songs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    prefix.push(songs[i]);
    const found = search(songs, prefix, used, rankedLists);
    prefix.pop();
    used[i] = false;
    if (found !== null) return found;
  }
  return null;
}

function lists(...rows) {
  return rows.map((row) => row.slice());
}

function list(...values) {
  return values.slice();
}

/** Formats nested arrays like Java's List.toString / Arrays.deepToString. */
function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  return String(x);
}

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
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

function runTests() {
  const prompt = lists([1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]);
  const result = buildPlaylist(prompt);
  check(1, arraysEqual(result, list(2, 1, 6, 7, 3, 9, 5)) && satisfiesEveryone(result, prompt),
    "prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: " + fmt(result));

  check(2, satisfiesEveryone(list(2, 1, 6, 7, 3, 9, 5), prompt) && !satisfiesEveryone(list(1, 2, 6, 7, 3, 9, 5), prompt)
      && !satisfiesEveryone(list(2, 1, 6, 7, 3, 9), prompt),
    "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second "
      + "list; dropping 5 loses a song)");

  const inputs = [];
  const expecteds = [];
  inputs.push(lists());                                        inputs.push(lists([]));
  expecteds.push(list());                                      expecteds.push(list());
  inputs.push(lists([4, 1, 7]));                               expecteds.push(list(4, 1, 7));
  inputs.push(lists([3, 2, 1], [5, 4]));                       expecteds.push(list(3, 2, 1, 5, 4));  // independent lists: smallest ready song first
  inputs.push(lists([1, 2], [1, 2]));                          expecteds.push(list(1, 2));           // identical users
  inputs.push(lists([1, 3], [2, 3]));                          expecteds.push(list(1, 2, 3));
  inputs.push(lists([3, 1], [3, 2]));                          expecteds.push(list(3, 1, 2));
  inputs.push(lists([9], [8], [7]));                           expecteds.push(list(7, 8, 9));
  inputs.push(lists([1, 2, 3], [3, 4], [2, 4]));
  expecteds.push(list(1, 2, 3, 4));
  let testNumber = 2;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const got = buildPlaylist(inputs[i]);
    const oracle = bestPlaylistByBruteForce(inputs[i]);
    check(testNumber, arraysEqual(got, expecteds[i]) && arraysEqual(expecteds[i], oracle === null ? [] : oracle),
      fmt(inputs[i]) + " | Expected: " + fmt(expecteds[i]) + ", Got: " + fmt(got));
  }

  const conflicts = [
    lists([1, 2], [2, 1]),
    lists([1, 2], [2, 3], [3, 1]),
    lists([1, 2, 3], [3, 1]),
    lists([1, 1]),
    lists([1, 2, 1]),
  ];
  testNumber++;
  const accepted = [];
  for (const ranked of conflicts) {
    if (!throwsError(() => buildPlaylist(ranked), RangeError)) {
      accepted.push(ranked);
    }
  }
  check(testNumber, accepted.length === 0, "contradicting users (direct, three-way and long cycles) and a list that "
    + "repeats a song raise RangeError | Accepted: " + fmt(accepted));

  testNumber++;
  const rng = new SeededRandom(164);
  let firstBad = null;
  let bad = 0;
  let solved = 0;
  let impossible = 0;
  for (let round = 0; round < 1200; round++) {
    const pool = [];
    for (let s = 1; s < 30; s++) pool.push(s);
    rng.shuffle(pool);
    const universe = pool.slice(0, 1 + rng.nextInt(7));
    const ranked = [];
    if (rng.nextDouble() < 0.6) {
      const hidden = universe.slice();                     // users' tastes are consistent with one hidden order
      rng.shuffle(hidden);
      const users = 1 + rng.nextInt(4);
      for (let u = 0; u < users; u++) {
        const ranking = [];
        for (const s of hidden) {
          if (rng.nextDouble() < 0.6) ranking.push(s);
        }
        ranked.push(ranking);
      }
    } else {
      const users = 1 + rng.nextInt(4);
      for (let u = 0; u < users; u++) {
        const copy = universe.slice();
        rng.shuffle(copy);
        ranked.push(copy.slice(0, rng.nextInt(universe.length + 1)));
      }
    }
    const expected = bestPlaylistByBruteForce(ranked);
    let got;
    try {
      got = buildPlaylist(ranked);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      got = null;
    }
    if (!arraysEqual(got, expected)) {
      bad++;
      if (firstBad === null) firstBad = ranked;
    }
    if (got !== null && got.length > 0) solved++;
    if (got === null) impossible++;
  }
  check(testNumber, bad === 0 && solved > 300 && impossible > 100, "1200 seeded random inputs (" + solved
    + " solvable, " + impossible + " contradictory): result and failure both equal the lexicographically "
    + "smallest valid permutation from brute force | Bad: " + (firstBad === null ? "null" : fmt(firstBad)));

  testNumber++;
  const n = 50000;
  const evens = new Array(n / 2);
  const odds = new Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    evens[i] = 2 * i;
    odds[i] = 2 * i + 1;
  }
  const big = lists(evens, odds, [0, 1], [n - 2, n - 1]);
  const bigResult = buildPlaylist(big);
  check(testNumber, bigResult.length === n && satisfiesEveryone(bigResult, big),
    n + " songs across four lists in near-linear time, result satisfies everyone");

  if (failures > 0) process.exitCode = 1;
}

runTests();
