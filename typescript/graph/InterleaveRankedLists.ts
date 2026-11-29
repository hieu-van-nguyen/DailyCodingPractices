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

export {};

/** Minimal binary min-heap of numbers (stands in for java.util.PriorityQueue<Integer>). */
class MinHeap {
  private readonly items: number[] = [];

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(value: number): void {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent] <= a[i]) {
        break;
      }
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }

  poll(): number {
    const a = this.items;
    const top = a[0];
    const last = a.pop() as number;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < a.length && a[l] < a[smallest]) {
          smallest = l;
        }
        if (r < a.length && a[r] < a[smallest]) {
          smallest = r;
        }
        if (smallest === i) {
          break;
        }
        [a[smallest], a[i]] = [a[i], a[smallest]];
        i = smallest;
      }
    }
    return top;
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
 *    before a, possibly through other songs): no playlist exists, so an Error is thrown.
 *
 * Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
 * cannot be ranked and throws an Error. Songs are integers (they need an ordering for the tie-break).
 *
 * Time Complexity: O(S log S + L) for S distinct songs and L total list length
 * Space Complexity: O(S + L)
 */
function buildPlaylist(rankedLists: number[][]): number[] {
  const successors = new Map<number, Set<number>>();
  const inDegree = new Map<number, number>();
  for (const ranking of rankedLists) {
    if (new Set(ranking).size !== ranking.length) {
      throw new Error(`a ranked list repeats a song: ${fmt(ranking)}`);
    }
    for (const song of ranking) {
      if (!successors.has(song)) {
        successors.set(song, new Set());
      }
      if (!inDegree.has(song)) {
        inDegree.set(song, 0);
      }
    }
    for (let i = 0; i + 1 < ranking.length; i++) {
      const earlier = ranking[i];
      const later = ranking[i + 1];
      const out = successors.get(earlier) as Set<number>;
      if (!out.has(later)) {
        out.add(later);
        inDegree.set(later, (inDegree.get(later) as number) + 1);
      }
    }
  }

  const ready = new MinHeap();
  for (const [song, degree] of inDegree) {
    if (degree === 0) {
      ready.add(song);
    }
  }
  const playlist: number[] = [];
  while (!ready.isEmpty()) {
    const song = ready.poll();
    playlist.push(song);
    for (const later of successors.get(song) as Set<number>) {
      const remaining = (inDegree.get(later) as number) - 1;
      inDegree.set(later, remaining);
      if (remaining === 0) {
        ready.add(later);
      }
    }
  }
  if (playlist.length !== inDegree.size) {
    throw new Error("the ranked lists contradict each other: no playlist satisfies everyone");
  }
  return playlist;
}

/** True if the playlist holds every song once and keeps each user's songs in their order. */
function satisfiesEveryone(playlist: number[], rankedLists: number[][]): boolean {
  const songs = new Set<number>();
  for (const ranking of rankedLists) {
    for (const s of ranking) {
      songs.add(s);
    }
  }
  const playlistSet = new Set(playlist);
  if (playlist.length !== playlistSet.size || playlistSet.size !== songs.size) {
    return false;
  }
  for (const s of playlistSet) {
    if (!songs.has(s)) {
      return false;
    }
  }
  const position = new Map<number, number>();
  for (let i = 0; i < playlist.length; i++) {
    position.set(playlist[i], i);
  }
  for (const ranking of rankedLists) {
    for (let i = 0; i + 1 < ranking.length; i++) {
      if ((position.get(ranking[i]) as number) >= (position.get(ranking[i + 1]) as number)) {
        return false;
      }
    }
  }
  return true;
}

/** Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or null. */
function bestPlaylistByBruteForce(rankedLists: number[][]): number[] | null {
  const sortedSet = new Set<number>();
  for (const ranking of rankedLists) {
    for (const s of ranking) {
      sortedSet.add(s);
    }
  }
  const sorted = [...sortedSet].sort((a, b) => a - b);
  return search(sorted, [], new Array<boolean>(sorted.length).fill(false), rankedLists);
}

/** Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins. */
function search(songs: number[], prefix: number[], used: boolean[], rankedLists: number[][]): number[] | null {
  if (prefix.length === songs.length) {
    return satisfiesEveryone(prefix, rankedLists) ? [...prefix] : null;
  }
  for (let i = 0; i < songs.length; i++) {
    if (used[i]) {
      continue;
    }
    used[i] = true;
    prefix.push(songs[i]);
    const found = search(songs, prefix, used, rankedLists);
    prefix.pop();
    used[i] = false;
    if (found !== null) {
      return found;
    }
  }
  return null;
}

/** Java List.toString() style: [1, 2, 3]. */
function fmt(values: readonly number[]): string {
  return `[${values.join(", ")}]`;
}

function fmtLists(values: readonly (readonly number[])[]): string {
  return `[${values.map((v) => fmt(v)).join(", ")}]`;
}

function sameList(a: readonly number[] | null, b: readonly number[] | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Seeded PRNG (Java's Random stream is not reproduced). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Fisher-Yates shuffle in place. */
function shuffle<T>(items: T[], rng: () => number): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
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

function main(): void {
  const prompt: number[][] = [[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]];
  const result = buildPlaylist(prompt);
  check(
    1,
    sameList(result, [2, 1, 6, 7, 3, 9, 5]) && satisfiesEveryone(result, prompt),
    `prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: ${fmt(result)}`,
  );

  check(
    2,
    satisfiesEveryone([2, 1, 6, 7, 3, 9, 5], prompt) &&
      !satisfiesEveryone([1, 2, 6, 7, 3, 9, 5], prompt) &&
      !satisfiesEveryone([2, 1, 6, 7, 3, 9], prompt),
    "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second " +
      "list; dropping 5 loses a song)",
  );

  const inputs: number[][][] = [];
  const expecteds: number[][] = [];
  inputs.push([]);
  expecteds.push([]);
  inputs.push([[]]);
  expecteds.push([]);
  inputs.push([[4, 1, 7]]);
  expecteds.push([4, 1, 7]);
  inputs.push([[3, 2, 1], [5, 4]]);
  expecteds.push([3, 2, 1, 5, 4]); // independent lists: smallest ready song first
  inputs.push([[1, 2], [1, 2]]);
  expecteds.push([1, 2]); // identical users
  inputs.push([[1, 3], [2, 3]]);
  expecteds.push([1, 2, 3]);
  inputs.push([[3, 1], [3, 2]]);
  expecteds.push([3, 1, 2]);
  inputs.push([[9], [8], [7]]);
  expecteds.push([7, 8, 9]);
  inputs.push([[1, 2, 3], [3, 4], [2, 4]]);
  expecteds.push([1, 2, 3, 4]);
  let testNumber = 2;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const got = buildPlaylist(inputs[i]);
    const oracle = bestPlaylistByBruteForce(inputs[i]);
    check(
      testNumber,
      sameList(got, expecteds[i]) && sameList(expecteds[i], oracle === null ? [] : oracle),
      `${fmtLists(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(got)}`,
    );
  }

  const conflicts: number[][][] = [
    [[1, 2], [2, 1]],
    [[1, 2], [2, 3], [3, 1]],
    [[1, 2, 3], [3, 1]],
    [[1, 1]],
    [[1, 2, 1]],
  ];
  testNumber++;
  const accepted: number[][][] = [];
  for (const ranked of conflicts) {
    try {
      buildPlaylist(ranked);
      accepted.push(ranked);
    } catch (e: unknown) {
      // expected
    }
  }
  check(
    testNumber,
    accepted.length === 0,
    "contradicting users (direct, three-way and long cycles) and a list that " +
      `repeats a song raise an Error | Accepted: ${fmtLists(accepted.map((a) => a.flat()))}`,
  );

  testNumber++;
  const rng = mulberry32(164);
  let firstBad: number[][] | null = null;
  let bad = 0;
  let solved = 0;
  let impossible = 0;
  for (let round = 0; round < 1200; round++) {
    const pool: number[] = [];
    for (let s = 1; s < 30; s++) {
      pool.push(s);
    }
    shuffle(pool, rng);
    const universe = pool.slice(0, 1 + nextInt(rng, 7));
    const ranked: number[][] = [];
    if (rng() < 0.6) {
      const hidden = [...universe]; // users' tastes are consistent with one hidden order
      shuffle(hidden, rng);
      const users = 1 + nextInt(rng, 4);
      for (let u = 0; u < users; u++) {
        const ranking: number[] = [];
        for (const s of hidden) {
          if (rng() < 0.6) {
            ranking.push(s);
          }
        }
        ranked.push(ranking);
      }
    } else {
      const users = 1 + nextInt(rng, 4);
      for (let u = 0; u < users; u++) {
        const copy = [...universe];
        shuffle(copy, rng);
        ranked.push(copy.slice(0, nextInt(rng, universe.length + 1)));
      }
    }
    const expected = bestPlaylistByBruteForce(ranked);
    let got: number[] | null;
    try {
      got = buildPlaylist(ranked);
    } catch (e: unknown) {
      got = null;
    }
    if (!sameList(got, expected)) {
      bad++;
      if (firstBad === null) {
        firstBad = ranked;
      }
    }
    if (got !== null && got.length > 0) {
      solved++;
    }
    if (got === null) {
      impossible++;
    }
  }
  check(
    testNumber,
    bad === 0 && solved > 300 && impossible > 100,
    `1200 seeded random inputs (${solved} solvable, ${impossible} contradictory): result and failure both equal ` +
      `the lexicographically smallest valid permutation from brute force | Bad: ${firstBad === null ? "null" : fmtLists(firstBad)}`,
  );

  testNumber++;
  const n = 50_000;
  const evens: number[] = [];
  const odds: number[] = [];
  for (let i = 0; i < n / 2; i++) {
    evens.push(2 * i);
    odds.push(2 * i + 1);
  }
  const big: number[][] = [evens, odds, [0, 1], [n - 2, n - 1]];
  const bigResult = buildPlaylist(big);
  check(
    testNumber,
    bigResult.length === n && satisfiesEveryone(bigResult, big),
    `${n} songs across four lists in near-linear time, result satisfies everyone`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
