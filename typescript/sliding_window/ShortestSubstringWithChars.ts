/*
 * This problem was asked by Square.
 *
 * Given a string and a set of characters, return the shortest substring
 * containing all the characters in the set.
 *
 * For example, given the string "figehaeci" and the set of characters
 * {a, e, i}, you should return "aeci".
 *
 * If there is no substring containing all the characters in the set,
 * return null.
 */

export {};

/**
 * Variable-size sliding window. Expand `right` one character at a time, tracking how many times each
 * needed character appears in the window and how many distinct needed characters are currently
 * covered (`formed`). Whenever every needed character is covered, record the window if it's the
 * shortest so far, then shrink from `left` until coverage breaks, and keep expanding.
 *
 * An empty character set is trivially satisfied by the empty string. Ties for shortest return the
 * leftmost window. Returns null when no substring contains every character of the set.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the size of the character set
 */
function shortestSubstring(s: string, chars: ReadonlySet<string>): string | null {
  const need = new Set(chars);
  if (need.size === 0) {
    return "";
  }

  const counts = new Map<string, number>();
  let formed = 0;
  let bestStart = -1;
  let bestEnd = -1;
  let left = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s.charAt(right);
    if (need.has(ch)) {
      const count = (counts.get(ch) ?? 0) + 1;
      counts.set(ch, count);
      if (count === 1) {
        formed++;
      }
    }

    while (formed === need.size) {
      if (bestStart < 0 || right - left + 1 < bestEnd - bestStart) {
        bestStart = left;
        bestEnd = right + 1;
      }
      const leftCh = s.charAt(left);
      if (need.has(leftCh)) {
        const count = (counts.get(leftCh) ?? 0) - 1;
        counts.set(leftCh, count);
        if (count === 0) {
          formed--;
        }
      }
      left++;
    }
  }

  return bestStart < 0 ? null : s.substring(bestStart, bestEnd);
}

/** Independent oracle: check every substring, shortest first, leftmost first. */
function shortestSubstringBruteForce(s: string, chars: ReadonlySet<string>): string | null {
  if (chars.size === 0) {
    return "";
  }
  for (let length = 1; length <= s.length; length++) {
    for (let start = 0; start + length <= s.length; start++) {
      const candidate = s.substring(start, start + length);
      let all = true;
      for (const c of chars) {
        if (candidate.indexOf(c) < 0) {
          all = false;
          break;
        }
      }
      if (all) {
        return candidate;
      }
    }
  }
  return null;
}

// --- Test Suite ---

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

/** Java TreeSet-style rendering: sorted, "[a, e, i]". */
function fmtSet(set: ReadonlySet<string>): string {
  return `[${[...set].sort().join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const strings = ["figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"];
  const sets: Set<string>[] = [
    new Set(["a", "e", "i"]),
    new Set(["z"]),
    new Set(["a"]),
    new Set(["a", "b"]),
    new Set(["a"]),
    new Set<string>(),
    new Set(["A", "B", "C"]),
  ];
  const expecteds: (string | null)[] = ["aeci", null, "a", "ab", null, "", "BANC"]; // "aab" shrinks past the duplicate 'a'

  let number = 0;
  for (let i = 0; i < strings.length; i++) {
    number++;
    const result = shortestSubstring(strings[i] as string, sets[i] as Set<string>);
    const ok = expecteds[i] === null ? result === null : expecteds[i] === result;
    check(
      number,
      ok,
      `s="${strings[i]}", chars=${fmtSet(sets[i] as Set<string>)} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  // Extra (Java): seeded random strings match the exhaustive oracle.
  number++;
  const rng = mulberry32(61);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    let s = "";
    const length = nextInt(rng, 16);
    for (let i = 0; i < length; i++) {
      s += String.fromCharCode(97 + nextInt(rng, 5));
    }
    const chars = new Set<string>();
    const count = nextInt(rng, 4);
    for (let i = 0; i < count; i++) {
      chars.add(String.fromCharCode(97 + nextInt(rng, 5)));
    }
    const got = shortestSubstring(s, chars);
    const want = shortestSubstringBruteForce(s, chars);
    if (got === null ? want !== null : got !== want) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random strings match the exhaustive oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
