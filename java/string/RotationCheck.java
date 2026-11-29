/*
 * This problem was asked by Google.
 *
 * Given two strings A and B, return whether or not A can be shifted some
 * number of times to get B.
 *
 * For example, if A is abcde and B is cdeab, return true. If A is abc and
 * B is acb, return false.
 */

import java.util.Random;

public final class RotationCheck {

    private RotationCheck() {
    }

    /**
     * Every rotation of A appears as a contiguous substring of A + A, and every length-len(A) substring of
     * A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in A + A.
     * Zero shifts counts as "some number of times", so a string is a rotation of itself.
     *
     * <p>Time Complexity: O(n) with a linear-time substring search ({@code String.contains} is O(n * m) worst
     * case, typically near-linear)
     * <p>Space Complexity: O(n)
     */
    public static boolean canShiftTo(String a, String b) {
        return a.length() == b.length() && (a + a).contains(b);
    }

    /** Independent oracle: try every rotation explicitly. */
    public static boolean canShiftToByRotating(String a, String b) {
        if (a.length() != b.length()) {
            return false;
        }
        if (a.isEmpty()) {
            return true;
        }
        for (int shift = 0; shift < a.length(); shift++) {
            if ((a.substring(shift) + a.substring(0, shift)).equals(b)) {
                return true;
            }
        }
        return false;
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
        String[][] pairs = {
            {"abcde", "cdeab"},
            {"abc", "acb"},             // same letters, not a rotation
            {"", ""},
            {"a", "a"},
            {"abc", "abcd"},            // different lengths
            {"abab", "baba"},           // periodic string
            {"aab", "aba"},
            {"abcde", "abced"},
        };
        boolean[] expecteds = {true, false, true, true, false, true, true, false};

        int testNumber = 0;
        for (int i = 0; i < pairs.length; i++) {
            testNumber++;
            boolean result = canShiftTo(pairs[i][0], pairs[i][1]);
            check(testNumber, result == expecteds[i], "A='" + pairs[i][0] + "', B='" + pairs[i][1]
                    + "' | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 3000; round++) {
            String a = randomString(rng);
            String b = rng.nextBoolean() ? randomString(rng) : rotate(a, rng.nextInt(a.length() + 1));
            if (canShiftTo(a, b) != canShiftToByRotating(a, b)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "3000 seeded random pairs match trying every rotation | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static String randomString(Random rng) {
        int length = rng.nextInt(7);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append((char) ('a' + rng.nextInt(2)));
        }
        return sb.toString();
    }

    private static String rotate(String s, int shift) {
        if (s.isEmpty()) {
            return s;
        }
        shift %= s.length();
        return s.substring(shift) + s.substring(0, shift);
    }
}
