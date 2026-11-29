/*
 * This problem was asked by Amazon.
 *
 * Given a string, determine whether any permutation of it is a palindrome.
 *
 * For example, carrace should return true, since it can be rearranged to
 * form racecar, which is a palindrome. daily should return false, since
 * there's no rearrangement that can form a palindrome
 */

export {};

/**
 * A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
 * character needs a partner on the other half, except possibly one in the middle (and only when the length
 * is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
 * characters.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the number of distinct characters
 */
function canFormPalindrome(s: string): boolean {
  const counts = new Map<number, number>();
  for (const ch of s) {   // iterates by code point, like Java's String.codePoints()
    const cp = ch.codePointAt(0) as number;
    counts.set(cp, (counts.get(cp) ?? 0) + 1);
  }
  let oddCounts = 0;
  for (const count of counts.values()) {
    if (count % 2 === 1) {
      oddCounts++;
    }
  }
  return oddCounts <= 1;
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
  const inputs = ["carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd"];
  const expecteds = [true, false, true, true, true, false,
    true,       // odd length, one odd count
    true,       // even length, all even counts
    true, false /* two odd counts */, false /* case-sensitive */,
    true,       // the space is a character: a, ' ', a
    true, false /* c and d each appear once */];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = canFormPalindrome(inputs[i]);
    check(number, result === expecteds[i], `s="${inputs[i]}" | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const smiley = "\u{1F600}";   // one character outside the BMP (two UTF-16 units)
  const grin = "\u{1F601}";
  check(number, canFormPalindrome(smiley + smiley) && canFormPalindrome(smiley + "a" + smiley)
      && !canFormPalindrome(smiley + grin),
    "characters outside the BMP are counted as single characters, not as UTF-16 halves");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
