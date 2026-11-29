/*
 * This problem was asked by Amazon.
 *
 * Given a string, determine whether any permutation of it is a palindrome.
 *
 * For example, carrace should return true, since it can be rearranged to
 * form racecar, which is a palindrome. daily should return false, since
 * there's no rearrangement that can form a palindrome
 */

import java.util.HashMap;
import java.util.Map;

public final class PalindromePermutation {

    private PalindromePermutation() {
    }

    /**
     * A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
     * character needs a partner on the other half, except possibly one in the middle (and only when the length
     * is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
     * characters.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), where k is the number of distinct characters
     */
    public static boolean canFormPalindrome(String s) {
        Map<Integer, Integer> counts = new HashMap<>();
        s.codePoints().forEach(cp -> counts.merge(cp, 1, Integer::sum));
        int oddCounts = 0;
        for (int count : counts.values()) {
            if (count % 2 == 1) {
                oddCounts++;
            }
        }
        return oddCounts <= 1;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        String[] inputs = {"carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd"};
        boolean[] expecteds = {true, false, true, true, true, false,
            true,       // odd length, one odd count
            true,       // even length, all even counts
            true, false /* two odd counts */, false /* case-sensitive */,
            true,       // the space is a character: a, ' ', a
            true, false /* c and d each appear once */};
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            boolean result = canFormPalindrome(inputs[i]);
            check(number, result == expecteds[i], "s=\"" + inputs[i] + "\" | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        String smiley = "😀";   // one character outside the BMP (two UTF-16 units)
        String grin = "😁";
        check(number, canFormPalindrome(smiley + smiley) && canFormPalindrome(smiley + "a" + smiley)
                        && !canFormPalindrome(smiley + grin),
                "characters outside the BMP are counted as single characters, not as UTF-16 halves");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
