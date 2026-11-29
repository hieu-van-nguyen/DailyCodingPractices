/*
 * This problem was asked by Facebook.
 *
 * On a mysterious island there are creatures known as Quxes which come in
 * three colors: red, green, and blue. One power of the Qux is that if two of
 * them are standing next to each other, they can transform into a single
 * creature of the third color.
 *
 * Given N Quxes standing in a line, determine the smallest number of them
 * remaining after any possible sequence of such transformations.
 *
 * For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
 * end up with a single Qux through the following steps:
 *
 *         Arrangement       |   Change
 * ----------------------------------------
 * ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
 * ['B', 'B', 'G', 'B']      | (B, G) -> R
 * ['B', 'R', 'B']           | (R, B) -> G
 * ['B', 'G']                | (B, G) -> R
 * ['R']                     |
 *
 * (In Java the line of Quxes is a String such as "RGBGB", one character per Qux.)
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class QuxesMinRemaining {

    private QuxesMinRemaining() {
    }

    /**
     * Closed form, from one invariant. A transformation changes the three colour counts (R, G, B) by
     * (-1, -1, +1) in some order, so every count flips parity at once: the parities of the three counts always
     * differ from each other in the same pattern. If all three counts have the same parity, that stays true
     * after every move; one Qux left would be parities (1, 0, 0), which is impossible, so at least 2 must
     * remain. Otherwise the line can always be reduced to a single Qux.
     * Therefore, with counts r, g, b:
     * <ul>
     * <li>only one colour present (two counts are 0): nothing can combine, the answer is N;</li>
     * <li>otherwise, if r, g and b all have the same parity: 2;</li>
     * <li>otherwise: 1.</li>
     * </ul>
     * (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise {@link IllegalArgumentException}.
     *
     * <p>The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the tests
     * confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
     *
     * <p>Time Complexity: O(N)
     * <p>Space Complexity: O(1)
     */
    public static int minQuxesRemaining(String quxes) {
        int r = 0;
        int g = 0;
        int b = 0;
        for (int i = 0; i < quxes.length(); i++) {
            switch (quxes.charAt(i)) {
                case 'R' -> r++;
                case 'G' -> g++;
                case 'B' -> b++;
                default -> throw new IllegalArgumentException("quxes must be 'R', 'G' or 'B'");
            }
        }
        int zeros = (r == 0 ? 1 : 0) + (g == 0 ? 1 : 0) + (b == 0 ? 1 : 0);
        if (zeros >= 2) {
            return quxes.length();
        }
        if (r % 2 == g % 2 && g % 2 == b % 2) {
            return 2;
        }
        return 1;
    }

    /** Independent oracle: try every possible sequence of merges (memoised on the arrangement). */
    public static int minQuxesRemainingBySearch(String quxes) {
        return best(quxes, new HashMap<>());
    }

    private static char third(char a, char b) {
        return (char) ('R' + 'G' + 'B' - a - b);
    }

    private static int best(String line, Map<String, Integer> memo) {
        Integer cached = memo.get(line);
        if (cached != null) {
            return cached;
        }
        int smallest = line.length();
        for (int i = 0; i + 1 < line.length(); i++) {
            if (line.charAt(i) != line.charAt(i + 1)) {
                String merged = line.substring(0, i) + third(line.charAt(i), line.charAt(i + 1)) + line.substring(i + 2);
                smallest = Math.min(smallest, best(merged, memo));
            }
        }
        memo.put(line, smallest);
        return smallest;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Every string over R, G, B of the given length. */
    private static void allLines(String prefix, int length, List<String> out) {
        if (prefix.length() == length) {
            out.add(prefix);
            return;
        }
        for (char c : "RGB".toCharArray()) {
            allLines(prefix + c, length, out);
        }
    }

    public static void main(String[] args) {
        int result = minQuxesRemaining("RGBGB");
        check(1, result == 1, "prompt example reduces to a single Qux | Expected: 1, Got: " + result);

        String[] lines = {"", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG"};
        int[] expected = {0, 1, 3, 1, 2, 2, 1, 2, 1};
        int number = 1;
        for (int i = 0; i < lines.length; i++) {
            number++;
            result = minQuxesRemaining(lines[i]);
            int oracle = minQuxesRemainingBySearch(lines[i]);
            check(number, result == expected[i] && expected[i] == oracle, (lines[i].isEmpty() ? "(empty)" : lines[i])
                    + " | Expected: " + expected[i] + ", Got: " + result + ", search says: " + oracle);
        }

        number++;
        List<String> bad = new ArrayList<>();
        int total = 0;
        for (int length = 0; length <= 8; length++) {
            List<String> all = new ArrayList<>();
            allLines("", length, all);
            for (String line : all) {
                total++;
                if (minQuxesRemaining(line) != minQuxesRemainingBySearch(line)) {
                    bad.add(line);
                }
            }
        }
        check(number, bad.isEmpty() && total == 9841, "all " + total + " lines of 0-8 Quxes match exhaustive search | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        java.util.Random rng = new java.util.Random(110);
        bad = new ArrayList<>();
        for (int round = 0; round < 60; round++) {
            StringBuilder sb = new StringBuilder();
            int length = 9 + rng.nextInt(3);
            for (int i = 0; i < length; i++) {
                sb.append("RGB".charAt(rng.nextInt(3)));
            }
            String line = sb.toString();
            if (minQuxesRemaining(line) != minQuxesRemainingBySearch(line)) {
                bad.add(line);
            }
        }
        check(number, bad.isEmpty(), "60 seeded random lines of 9-11 Quxes also match | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<String> sixes = new ArrayList<>();
        allLines("", 6, sixes);
        Set<Integer> results = new HashSet<>();
        for (String line : sixes) {
            results.add(minQuxesRemaining(line));
        }
        check(number, results.equals(Set.of(1, 2, 6)), "on 6 Quxes the answers 1, 2 and 6 all occur | Got: "
                + new java.util.TreeSet<>(results));

        number++;
        try {
            minQuxesRemaining("RX");
            check(number, false, "colour 'X' | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "an unknown colour raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
