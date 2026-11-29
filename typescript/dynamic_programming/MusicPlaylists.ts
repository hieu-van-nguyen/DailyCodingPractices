/*
 * This problem was asked by Apple.
 *
 * You are going on a road trip, and would like to create a suitable music
 * playlist.
 *
 * The trip will require N songs, though you only have M songs downloaded,
 * where M < N. A valid playlist should select each song at least once, and
 * guarantee a buffer of B songs between repeats.
 *
 * Given N, M, and B, determine the number of valid playlists.
 */

export {};

/**
 * Counts ordered playlists of N slots over M distinct songs such that
 * every song is used at least once and two plays of the same song always
 * have at least B other songs between them (so equal songs are at least
 * B + 1 positions apart).
 *
 * DP over the slots, tracking j, the number of DISTINCT songs used so far.
 * Let ways[j] count playlists of the slots filled so far that have used
 * exactly j distinct songs. The next slot is either
 * - a song not used yet: M - j choices (from a state with j used, to
 *   j + 1 used); or
 * - a repeat: the song must not be among the last B played. Those last
 *   B plays are B distinct songs whenever j > B (anything closer would
 *   already have broken the buffer), so there are j - B eligible songs
 *   (none if j <= B).
 * After N slots the answer is ways[M]: all M songs used. The counts are
 * exact bigints (no modulus).
 *
 * If N < M, a playlist cannot use every song, so there are 0. Negative
 * arguments raise an Error (IllegalArgumentException in Java).
 *
 * Time Complexity: O(N * M)
 * Space Complexity: O(M)
 */
function countPlaylists(n: number, m: number, b: number): bigint {
  if (n < 0 || m < 0 || b < 0) {
    throw new Error("N, M and B must not be negative");
  }
  let ways: bigint[] = new Array<bigint>(m + 1).fill(0n);
  ways[0] = 1n;
  for (let slot = 0; slot < n; slot++) {
    const next: bigint[] = new Array<bigint>(m + 1).fill(0n);
    for (let used = 0; used <= m; used++) {
      if (ways[used] === 0n) {
        continue;
      }
      if (used < m) {
        next[used + 1] += ways[used] * BigInt(m - used);
      }
      if (used > b) {
        next[used] += ways[used] * BigInt(used - b);
      }
    }
    ways = next;
  }
  return ways[m];
}

/** Independent oracle: build every sequence of N songs out of M and test the two rules directly. */
function countPlaylistsByEnumeration(n: number, m: number, b: number): number {
  const playlist: number[] = new Array<number>(n).fill(0);
  return enumerate(playlist, 0, m, b);
}

function enumerate(playlist: number[], position: number, m: number, b: number): number {
  if (position === playlist.length) {
    const seen: boolean[] = new Array<boolean>(m).fill(false);
    let distinct = 0;
    for (const song of playlist) {
      if (!seen[song]) {
        seen[song] = true;
        distinct++;
      }
    }
    if (distinct !== m) {
      return 0;
    }
    const lastSeen: number[] = new Array<number>(m).fill(-1);
    for (let p = 0; p < playlist.length; p++) {
      const song = playlist[p];
      if (lastSeen[song] >= 0 && p - lastSeen[song] <= b) {
        return 0;
      }
      lastSeen[song] = p;
    }
    return 1;
  }
  let count = 0;
  for (let song = 0; song < m; song++) {
    playlist[position] = song;
    count += enumerate(playlist, position + 1, m, b);
  }
  return count;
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
  const testCases: number[][] = [
    [3, 3, 1, 6],                 // no repeats possible: every ordering of the three songs
    [3, 2, 0, 6],                 // with no buffer, any sequence that uses both songs
    [3, 2, 1, 2],                 // a repeat needs one song between: ABA and BAB
    [2, 3, 1, 0],                 // fewer slots than songs: cannot use them all
    [0, 0, 0, 1],                 // nothing to play, nothing to choose
    [4, 2, 1, 2],                 // ABAB, BABA
    [4, 2, 2, 0],                 // a buffer of 2 cannot be kept with only 2 songs
    [5, 3, 1, 42],
    [1, 1, 5, 1],
  ];
  let testNumber = 0;
  for (const tc of testCases) {
    testNumber++;
    const result = countPlaylists(tc[0], tc[1], tc[2]);
    const oracle = countPlaylistsByEnumeration(tc[0], tc[1], tc[2]);
    check(testNumber, result === BigInt(tc[3]) && tc[3] === oracle,
      `N=${tc[0]}, M=${tc[1]}, B=${tc[2]} | Expected: ${tc[3]}, Got: ${result}, enumeration: ${oracle}`);
  }

  testNumber++;
  const bad: string[] = [];
  for (let m = 0; m < 5; m++) {
    for (let n = 0; n < 8; n++) {
      for (let b = 0; b < 4; b++) {
        if (Math.pow(m, n) <= 20000
          && countPlaylists(n, m, b) !== BigInt(countPlaylistsByEnumeration(n, m, b))) {
          bad.push(`(${n}, ${m}, ${b})`);
        }
      }
    }
  }
  check(testNumber, bad.length === 0, `every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: [${bad.slice(0, 3).join(", ")}]`);

  testNumber++;
  let ok = true;
  let factorial = 1n;
  for (let m = 0; m < 12; m++) {
    if (m > 0) {
      factorial *= BigInt(m);
    }
    for (let b = 0; b < 14; b++) {
      ok = ok && countPlaylists(m, m, b) === factorial;
    }
  }
  check(testNumber, ok, "with N = M (each song exactly once) the answer is M! whatever the buffer");

  testNumber++;
  const value = countPlaylists(200, 100, 20);
  check(testNumber, value > 10n ** 300n && countPlaylists(200, 100, 20) === value,
    `N = 200, M = 100, B = 20 is an exact ${value.toString().length}-digit integer`);

  testNumber++;
  const invalid: number[][] = [[-1, 2, 1], [3, -2, 1], [3, 2, -1]];
  const accepted: string[] = [];
  for (const args3 of invalid) {
    try {
      countPlaylists(args3[0], args3[1], args3[2]);
      accepted.push(`[${args3.join(", ")}]`);
    } catch (expected: unknown) {
      // expected
    }
  }
  check(testNumber, accepted.length === 0, `negative arguments raise an Error (IllegalArgumentException in Java) | Accepted: [${accepted.join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
