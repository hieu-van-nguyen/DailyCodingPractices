/*
 * This problem was asked by Twitter.
 *
 * A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
 *
 * Create a program that finds all strobogrammatic numbers with N digits.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class StrobogrammaticNumbers {

    private static final String[][] PAIRS = {{"0", "0"}, {"1", "1"}, {"8", "8"}, {"6", "9"}, {"9", "6"}};
    private static final String[] CENTERS = {"0", "1", "8"};   // digits that look the same upside down

    private StrobogrammaticNumbers() {
    }

    /**
     * Rotating by 180 degrees reverses the digit order and turns each digit upside down: 0, 1, 8 stay, 6 and 9
     * swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when digit i and digit
     * N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has a
     * self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
     * ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
     * number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
     *
     * <p>Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
     * otherwise {@link IllegalArgumentException}. The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2)
     * for odd N &gt;= 3.
     *
     * <p>Time Complexity: O(N * count)
     * <p>Space Complexity: O(N * count)
     */
    public static List<String> strobogrammaticNumbers(int n) {
        if (n < 1) {
            throw new IllegalArgumentException("n must be a positive integer");
        }
        List<String> layer = new ArrayList<>();
        if (n % 2 == 0) {
            layer.add("");
        } else {
            Collections.addAll(layer, CENTERS);
        }
        int width = layer.get(0).length();
        while (width < n) {
            boolean outermost = width + 2 == n;
            List<String> next = new ArrayList<>();
            for (String middle : layer) {
                for (String[] pair : PAIRS) {
                    if (outermost && pair[0].equals("0")) {
                        continue;
                    }
                    next.add(pair[0] + middle + pair[1]);
                }
            }
            layer = next;
            width += 2;
        }
        if (n == 1) {
            layer.removeIf(d -> d.equals("0"));
        }
        Collections.sort(layer);
        return layer;
    }

    /** Rotate the digits explicitly and compare. */
    public static boolean isStrobogrammatic(String text) {
        StringBuilder rotated = new StringBuilder();
        for (int i = text.length() - 1; i >= 0; i--) {
            char c = text.charAt(i);
            switch (c) {
                case '0', '1', '8' -> rotated.append(c);
                case '6' -> rotated.append('9');
                case '9' -> rotated.append('6');
                default -> {
                    return false;
                }
            }
        }
        return rotated.toString().equals(text);
    }

    /** Independent oracle: check every N-digit number (N between 1 and 18 so the range fits in a long). */
    public static List<String> strobogrammaticByBruteForce(int n) {
        if (n < 1 || n > 18) {
            throw new IllegalArgumentException("n must be between 1 and 18");
        }
        long low = 1;
        for (int i = 1; i < n; i++) {
            low *= 10;
        }
        long high = low * 10;   // exclusive
        List<String> result = new ArrayList<>();
        for (long v = low; v < high; v++) {
            String s = Long.toString(v);
            if (isStrobogrammatic(s)) {
                result.add(s);
            }
        }
        return result;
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
        check(1, isStrobogrammatic("16891") && !isStrobogrammatic("1689") && !isStrobogrammatic("12"),
                "prompt example: 16891 is strobogrammatic (sanity check of the rotation test)");

        int[] ns = {1, 2, 3};
        List<List<String>> expecteds = List.of(
                List.of("1", "8"),
                List.of("11", "69", "88", "96"),
                List.of("101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986"));
        int number = 1;
        for (int i = 0; i < ns.length; i++) {
            number++;
            List<String> result = strobogrammaticNumbers(ns[i]);
            check(number, result.equals(expecteds.get(i)),
                    "N=" + ns[i] + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        number++;
        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n < 8; n++) {
            if (!strobogrammaticNumbers(n).equals(strobogrammaticByBruteForce(n))) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "N = 1..7 equals the brute-force check of every N-digit number | Bad N: " + bad);

        number++;
        List<String> five = strobogrammaticNumbers(5);
        check(number, five.contains("16891") && five.size() == 60,
                "N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got " + five.size());

        number++;
        List<Long> counts = new ArrayList<>();
        List<Long> formula = new ArrayList<>();
        for (int n = 2; n <= 12; n++) {
            counts.add((long) strobogrammaticNumbers(n).size());
            long pow = 1;
            if (n % 2 == 0) {
                for (int i = 0; i < n / 2 - 1; i++) {
                    pow *= 5;
                }
                formula.add(4 * pow);
            } else {
                for (int i = 0; i < (n - 3) / 2; i++) {
                    pow *= 5;
                }
                formula.add(12 * pow);
            }
        }
        check(number, counts.equals(formula), "counts for N = 2..12 follow the closed form | Got: " + counts);

        number++;
        List<String> ten = strobogrammaticNumbers(10);
        Set<String> distinct = new HashSet<>(ten);
        boolean ok = distinct.size() == ten.size();
        for (String x : ten) {
            ok &= isStrobogrammatic(x) && x.charAt(0) != '0' && x.length() == 10;
        }
        check(number, ok, "N=10: " + ten.size() + " distinct valid numbers, none starting with 0");

        // Python also rejects 2.5, "3", None and True here (type errors); in Java the parameter is an int, so
        // the nearest meaningful check is the extreme and non-positive values.
        number++;
        List<Integer> errors = new ArrayList<>();
        for (int badInput : new int[]{0, -3, Integer.MIN_VALUE, -1}) {
            try {
                strobogrammaticNumbers(badInput);
                errors.add(badInput);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, errors.isEmpty(), "N below 1 raises IllegalArgumentException | Accepted: " + errors);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
