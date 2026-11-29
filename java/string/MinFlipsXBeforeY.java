/*
 * This problem was asked by LinkedIn.
 *
 * You are given a string consisting of the letters x and y, such as
 * xyxxxyxyy. In addition, you have an operation called flip, which changes a
 * single x to y or vice versa.
 *
 * Determine how many times you would need to apply this operation to ensure
 * that all x's come before all y's. In the preceding example, it suffices to
 * flip the second and sixth characters, so you should return 2.
 */

import java.util.ArrayList;
import java.util.List;

public final class MinFlipsXBeforeY {

    private MinFlipsXBeforeY() {
    }

    /**
     * The finished string must look like x...xy...y: some split point, all x before it and all y after it.
     * Splitting after position i costs (number of y's in the prefix, each flipped to x) + (number of x's in the
     * suffix, each flipped to y). Scan once, tracking the y's seen so far and the x's still ahead, and take the
     * cheapest split (including the two extremes: all x's, and all y's).
     *
     * <p>Characters other than 'x' and 'y' throw {@link IllegalArgumentException}. The empty string needs no
     * flips.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int minFlips(String text) {
        int xAhead = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c != 'x' && c != 'y') {
                throw new IllegalArgumentException("the string may contain only 'x' and 'y'");
            }
            if (c == 'x') {
                xAhead++;
            }
        }
        int yBehind = 0;
        int best = xAhead;                          // split before everything: flip every x to y
        for (int i = 0; i < text.length(); i++) {
            if (text.charAt(i) == 'x') {
                xAhead--;
            } else {
                yBehind++;
            }
            best = Math.min(best, yBehind + xAhead);
        }
        return best;
    }

    /** Independent oracle: compare against every target string of the form x^i y^(n-i). */
    public static int minFlipsByBruteForce(String text) {
        int n = text.length();
        int best = Integer.MAX_VALUE;
        for (int i = 0; i <= n; i++) {
            int differences = 0;
            for (int j = 0; j < n; j++) {
                char target = j < i ? 'x' : 'y';
                if (text.charAt(j) != target) {
                    differences++;
                }
            }
            best = Math.min(best, differences);
        }
        return best;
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
        String[] texts = {"xyxxxyxyy", "", "x", "y", "xxyy", "yyxx", "yx", "xxxx", "yyyy", "yxyxyx"};
        int[] expecteds = {2, 0, 0, 0, 0, 2, 1, 0, 0, 3};
        int testNumber = 0;
        for (int i = 0; i < texts.length; i++) {
            testNumber++;
            int result = minFlips(texts[i]);
            check(testNumber, result == expecteds[i] && result == minFlipsByBruteForce(texts[i]),
                    "\"" + texts[i] + "\" | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        List<String> bad = new ArrayList<>();
        int total = 0;
        for (int n = 0; n <= 10; n++) {
            for (int mask = 0; mask < (1 << n); mask++) {
                StringBuilder sb = new StringBuilder();
                for (int bit = 0; bit < n; bit++) {
                    sb.append((mask >> bit & 1) == 0 ? 'x' : 'y');
                }
                String text = sb.toString();
                total++;
                if (minFlips(text) != minFlipsByBruteForce(text)) {
                    bad.add(text);
                }
            }
        }
        check(testNumber, bad.isEmpty() && total == 2047,
                "all 2047 strings of length 0-10 match the brute force | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        boolean threw = false;
        try {
            minFlips("xyz");
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(testNumber, threw, "other characters throw IllegalArgumentException");

        testNumber++;
        check(testNumber, minFlips("yx".repeat(100_000)) == 100_000, "200000 characters in linear time");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
