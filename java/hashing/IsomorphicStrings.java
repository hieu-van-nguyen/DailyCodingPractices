/*
 * This problem was asked by Bloomberg.
 *
 * Determine whether there exists a one-to-one character mapping from one
 * string s1 to another s2.
 *
 * For example, given s1 = abc and s2 = bcd, return true since we can map a
 * to b, b to c, and c to d.
 *
 * Given s1 = foo and s2 = bar, return false since the o cannot map to two
 * characters
 */

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

public final class IsomorphicStrings {

    private IsomorphicStrings() {
    }

    /**
     * Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
     * (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
     * (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
     * fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
     * position. Characters are Unicode code points.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), k = distinct characters
     */
    public static boolean hasOneToOneMapping(String s1, String s2) {
        int[] a = s1.codePoints().toArray();
        int[] b = s2.codePoints().toArray();
        if (a.length != b.length) {
            return false;
        }

        Map<Integer, Integer> forward = new HashMap<>();
        Map<Integer, Integer> backward = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer mapped = forward.putIfAbsent(a[i], b[i]);
            if (mapped != null && mapped != b[i]) {
                return false;
            }
            Integer source = backward.putIfAbsent(b[i], a[i]);
            if (source != null && source != a[i]) {
                return false;
            }
        }
        return true;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Independent oracle: both strings follow the same first-occurrence pattern. */
    private static String pattern(String s) {
        Map<Integer, Integer> firstSeen = new HashMap<>();
        StringBuilder sb = new StringBuilder();
        s.codePoints().forEach(cp -> sb.append(firstSeen.computeIfAbsent(cp, k -> firstSeen.size())).append(','));
        return sb.toString();
    }

    public static void main(String[] args) {
        Object[][] testCases = {
            {"abc", "bcd", true},
            {"foo", "bar", false},          // 'o' would map to both 'a' and 'r'
            {"egg", "add", true},
            {"ab", "cc", false},            // two characters can't map to one
            {"aa", "bb", true},
            {"", "", true},
            {"abc", "ab", false},           // lengths differ
            {"a", "a", true},               // identity mapping
            {"paper", "title", true},
            {"badc", "baba", false},
            {"ab", "ba", true},             // a swap is still one-to-one
        };

        int number = 0;
        for (Object[] testCase : testCases) {
            number++;
            String s1 = (String) testCase[0];
            String s2 = (String) testCase[1];
            boolean expected = (Boolean) testCase[2];
            boolean result = hasOneToOneMapping(s1, s2);
            check(number, result == expected,
                    "s1=\"" + s1 + "\", s2=\"" + s2 + "\" | Expected: " + expected + ", Got: " + result);
        }

        // Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
        // the first-occurrence-pattern oracle.
        number++;
        String smileA = "\uD83D\uDE00";
        String smileB = "\uD83D\uDE01";
        check(number, hasOneToOneMapping(smileA + smileB, "ab") && !hasOneToOneMapping(smileA + smileB, "aa")
                        && !hasOneToOneMapping(smileA + smileA, "ab") && !hasOneToOneMapping(smileA, "ab"),
                "emoji count as single characters (they share a high surrogate)");

        number++;
        Random rng = new Random(58);
        int bad = 0;
        int trues = 0;
        for (int round = 0; round < 3000; round++) {
            int length = rng.nextInt(7);
            StringBuilder x = new StringBuilder();
            StringBuilder y = new StringBuilder();
            for (int i = 0; i < length; i++) {
                x.append((char) ('a' + rng.nextInt(3)));
                y.append((char) ('p' + rng.nextInt(3)));
            }
            boolean oracle = pattern(x.toString()).equals(pattern(y.toString()));
            trues += oracle ? 1 : 0;
            if (hasOneToOneMapping(x.toString(), y.toString()) != oracle) {
                bad++;
            }
        }
        check(number, bad == 0 && trues > 100,
                "3000 seeded random string pairs agree with the first-occurrence-pattern oracle (" + trues
                        + " isomorphic) | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
