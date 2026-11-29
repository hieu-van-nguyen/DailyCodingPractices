/*
 * This problem was asked by YouTube.
 *
 * Write a program that computes the length of the longest common
 * subsequence of three given strings. For example, given "epidemiologist",
 * "refrigeration", and "supercalifragilisticexpialodocious", it should
 * return 5, since the longest common subsequence is "eieio"
 */

export {};

/**
 * The two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of the prefixes
 * a[:i], b[:j], c[:k]:
 *
 *     if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
 *     else: the best of dropping the last character of one string:
 *           max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
 *
 * Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept.
 *
 * Time Complexity: O(n * m * p)
 * Space Complexity: O(m * p)
 */
function lcs3Length(a: string, b: string, c: string): number {
  const m = b.length;
  const p = c.length;
  const layer = (): number[][] => {
    const grid: number[][] = [];
    for (let j = 0; j <= m; j++) {
      grid.push(new Array<number>(p + 1).fill(0));
    }
    return grid;
  };
  let previous: number[][] = layer();
  for (let i = 1; i <= a.length; i++) {
    const current: number[][] = layer();
    for (let j = 1; j <= m; j++) {
      for (let k = 1; k <= p; k++) {
        if (a.charAt(i - 1) === b.charAt(j - 1) && b.charAt(j - 1) === c.charAt(k - 1)) {
          current[j][k] = previous[j - 1][k - 1] + 1;
        } else {
          current[j][k] = Math.max(previous[j][k], Math.max(current[j - 1][k], current[j][k - 1]));
        }
      }
    }
    previous = current;
  }
  return previous[m][p];
}

function bitCount(x: number): number {
  let n = x >>> 0;
  let total = 0;
  while (n !== 0) {
    total += n & 1;
    n >>>= 1;
  }
  return total;
}

/**
 * Independent oracle: longest subsequence of the shortest string that is also one of the others (every
 * subset of the shortest string's positions is tried, so the shortest string may have at most 30
 * characters).
 */
function lcs3BruteForce(a: string, b: string, c: string): number {
  const sorted: string[] = [a, b, c].sort((x, y) => x.length - y.length);
  const shortest = sorted[0];
  if (shortest.length > 30) {
    throw new Error("the brute-force oracle supports at most 30 characters");
  }
  let best = 0;
  for (let mask = 1; mask < 1 << shortest.length; mask++) {
    const length = bitCount(mask);
    if (length <= best) {
      continue;
    }
    let candidate = "";
    for (let i = 0; i < shortest.length; i++) {
      if (((mask >> i) & 1) === 1) {
        candidate += shortest.charAt(i);
      }
    }
    if (isSubsequence(candidate, sorted[1]) && isSubsequence(candidate, sorted[2])) {
      best = length;
    }
  }
  return best;
}

function isSubsequence(small: string, big: string): boolean {
  let at = 0;
  for (let i = 0; i < big.length && at < small.length; i++) {
    if (big.charAt(i) === small.charAt(at)) {
      at++;
    }
  }
  return at === small.length;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  let result = lcs3Length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious");
  check(1, result === 5, `prompt example (eieio) | Expected: 5, Got: ${result}`);

  const triples: string[][] = [
    ["abc", "abc", "abc"],
    ["abc", "def", "ghi"],
    ["", "abc", "abc"],
    ["abcd", "acbd", "abdc"], // "abd" is in all three
    ["aaaa", "aa", "aaa"],
    ["xyz", "xyz", ""],
    ["axbycz", "abc", "aabbcc"],
  ];
  const expected: number[] = [3, 0, 0, 3, 2, 0, 3];
  let number = 1;
  for (let i = 0; i < triples.length; i++) {
    number++;
    result = lcs3Length(triples[i][0], triples[i][1], triples[i][2]);
    check(
      number,
      result === expected[i],
      `'${triples[i][0]}', '${triples[i][1]}', '${triples[i][2]}' | Expected: ${expected[i]}, Got: ${result}`,
    );
  }

  number++;
  const ok =
    lcs3Length("abcde", "bdxe", "xbde") === 3 &&
    lcs3Length("xbde", "abcde", "bdxe") === 3 &&
    lcs3Length("bdxe", "xbde", "abcde") === 3;
  check(number, ok, "argument order does not matter (bde) | Expected: 3");

  number++;
  const rng = mulberry32(35);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    const strings: string[] = [];
    for (let s = 0; s < 3; s++) {
      let sb = "";
      const length = nextInt(rng, 8);
      for (let i = 0; i < length; i++) {
        sb += "abc".charAt(nextInt(rng, 3));
      }
      strings.push(sb);
    }
    if (lcs3Length(strings[0], strings[1], strings[2]) !== lcs3BruteForce(strings[0], strings[1], strings[2])) {
      bad.push(strings.join("/"));
    }
  }
  check(
    number,
    bad.length === 0,
    `300 seeded random triples match the subsequence-enumeration oracle | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
