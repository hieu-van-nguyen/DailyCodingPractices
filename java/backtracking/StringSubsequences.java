/*
 * This problem was asked by Microsoft.
 *
 * Given a string, generate all possible subsequences of the string.
 *
 * For example, given the string xyz, return an array or set with the following strings:
 *
 * ```
 * x
 * y
 * z
 * xy
 * xz
 * yz
 * xyz
 * ```
 *
 * Note that zx is not a valid subsequence since it is not in the order of the given string.
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class StringSubsequences {

    private StringSubsequences() {
    }

    /**
     * A subsequence keeps some of the characters in their original order, so it is a choice of positions: for
     * each length 1..n take every combination of that many positions (generated in increasing position order,
     * which preserves the string's order). Results come out by length, then left to right, exactly as listed in
     * the prompt for "xyz".
     *
     * <p>The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
     * sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
     * list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
     * beyond about 20 is impractical.
     *
     * <p>Time Complexity: O(n * 2^n)
     * <p>Space Complexity: O(n * 2^n) for the result
     */
    public static List<String> subsequences(String s) {
        int n = s.length();
        Set<String> seen = new LinkedHashSet<>();
        for (int length = 1; length <= n; length++) {
            int[] positions = new int[length];
            for (int i = 0; i < length; i++) {
                positions[i] = i;
            }
            while (true) {
                StringBuilder text = new StringBuilder(length);
                for (int position : positions) {
                    text.append(s.charAt(position));
                }
                seen.add(text.toString());

                // advance to the next combination of positions in lexicographic order
                int i = length - 1;
                while (i >= 0 && positions[i] == n - length + i) {
                    i--;
                }
                if (i < 0) {
                    break;
                }
                positions[i]++;
                for (int j = i + 1; j < length; j++) {
                    positions[j] = positions[j - 1] + 1;
                }
            }
        }
        return new ArrayList<>(seen);
    }

    /**
     * Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct
     * non-empty ones as a set. Requires {@code s.length() <= 30}.
     */
    public static Set<String> subsequencesByBitmask(String s) {
        if (s.length() > 30) {
            throw new IllegalArgumentException("string too long for the bitmask oracle");
        }
        Set<String> result = new HashSet<>();
        for (int mask = 1; mask < (1 << s.length()); mask++) {
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < s.length(); i++) {
                if ((mask >> i & 1) == 1) {
                    text.append(s.charAt(i));
                }
            }
            result.add(text.toString());
        }
        return result;
    }

    /** True if candidate's characters appear in s in the same order. */
    public static boolean isSubsequence(String candidate, String s) {
        int next = 0;
        for (int i = 0; i < s.length() && next < candidate.length(); i++) {
            if (s.charAt(i) == candidate.charAt(next)) {
                next++;
            }
        }
        return next == candidate.length();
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
        List<String> result = subsequences("xyz");
        check(1, result.equals(List.of("x", "y", "z", "xy", "xz", "yz", "xyz")),
                "prompt example in the prompt's order | Got: " + result);

        check(2, !result.contains("zx") && !isSubsequence("zx", "xyz") && isSubsequence("xz", "xyz"),
                "zx is not a subsequence (order matters)");

        String[] texts = {"", "a", "ab", "aa", "aab"};
        List<List<String>> expected = List.of(List.of(), List.of("a"), List.of("a", "b", "ab"), List.of("a", "aa"),
                List.of("a", "b", "aa", "ab", "aab"));
        int number = 2;
        for (int i = 0; i < texts.length; i++) {
            number++;
            List<String> got = subsequences(texts[i]);
            check(number, got.equals(expected.get(i)),
                    "'" + texts[i] + "' | Expected: " + expected.get(i) + ", Got: " + got);
        }

        number++;
        List<Integer> sizes = new ArrayList<>();
        boolean sizesOk = true;
        for (int n = 0; n <= 10; n++) {
            int size = subsequences("abcdefghij".substring(0, n)).size();
            sizes.add(size);
            sizesOk &= size == (1 << n) - 1;
        }
        check(number, sizesOk, "n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: " + sizes);

        number++;
        Random rng = new Random(185);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(10);
            for (int i = 0; i < length; i++) {
                sb.append("abc".charAt(rng.nextInt(3)));
            }
            String text = sb.toString();
            List<String> subs = subsequences(text);
            boolean ok = new HashSet<>(subs).equals(subsequencesByBitmask(text))
                    && subs.size() == new HashSet<>(subs).size();
            for (String sub : subs) {
                ok &= isSubsequence(sub, text);
            }
            if (!ok) {
                bad.add(text);
            }
        }
        check(number, bad.isEmpty(), "500 seeded random strings (many repeated letters): the same set as the "
                + "bitmask method, no duplicates, and every item is a real subsequence | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<String> eight = subsequences("abcdefgh");
        boolean sorted = true;
        for (int i = 1; i < eight.size(); i++) {
            sorted &= eight.get(i - 1).length() <= eight.get(i).length();
        }
        check(number, sorted, "results are ordered by length");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
