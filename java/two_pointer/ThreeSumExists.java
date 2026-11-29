/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers and a number k, determine if there are three
 * entries in the array which add up to the specified number k.
 *
 * For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
 * 25 = 49
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class ThreeSumExists {

    private ThreeSumExists() {
    }

    /**
     * Sort a copy, fix the first entry, and look for the other two with the classic two-pointer sweep over the
     * rest: if the pair is too small move the left pointer up, if too large move the right pointer down. That is
     * O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying every triple. The three entries must
     * be at three different POSITIONS (a value that occurs once cannot be used twice). Sums are computed in
     * longs, so int inputs never overflow.
     *
     * <p>Returns a triple {a, b, c} of values with a &lt;= b &lt;= c adding to k, or null. The input is not
     * modified.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n) for the sorted copy
     */
    public static int[] findThreeSum(int[] numbers, long k) {
        int[] ordered = numbers.clone();
        Arrays.sort(ordered);
        int n = ordered.length;
        for (int first = 0; first < n - 2; first++) {
            if (first > 0 && ordered[first] == ordered[first - 1]) {
                continue;
            }
            int low = first + 1;
            int high = n - 1;
            while (low < high) {
                long total = (long) ordered[first] + ordered[low] + ordered[high];
                if (total == k) {
                    return new int[]{ordered[first], ordered[low], ordered[high]};
                }
                if (total < k) {
                    low++;
                } else {
                    high--;
                }
            }
        }
        return null;
    }

    /**
     * Same algorithm for floating-point numbers (the Python version also accepts floats). Doubles compare
     * exactly, so use integers where exactness matters (sums such as 0.1 + 0.2 are not exact).
     */
    public static double[] findThreeSum(double[] numbers, double k) {
        double[] ordered = numbers.clone();
        Arrays.sort(ordered);
        int n = ordered.length;
        for (int first = 0; first < n - 2; first++) {
            if (first > 0 && ordered[first] == ordered[first - 1]) {
                continue;
            }
            int low = first + 1;
            int high = n - 1;
            while (low < high) {
                double total = ordered[first] + ordered[low] + ordered[high];
                if (total == k) {
                    return new double[]{ordered[first], ordered[low], ordered[high]};
                }
                if (total < k) {
                    low++;
                } else {
                    high--;
                }
            }
        }
        return null;
    }

    /** The yes/no answer the prompt asks for. */
    public static boolean hasThreeSum(int[] numbers, long k) {
        return findThreeSum(numbers, k) != null;
    }

    public static boolean hasThreeSum(double[] numbers, double k) {
        return findThreeSum(numbers, k) != null;
    }

    /** Independent oracle: every choice of three positions. */
    public static boolean hasThreeSumBruteForce(int[] numbers, long k) {
        int n = numbers.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                for (int l = j + 1; l < n; l++) {
                    if ((long) numbers[i] + numbers[j] + numbers[l] == k) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    public static boolean hasThreeSumBruteForce(double[] numbers, double k) {
        int n = numbers.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                for (int l = j + 1; l < n; l++) {
                    if (numbers[i] + numbers[j] + numbers[l] == k) {
                        return true;
                    }
                }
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

    private static int count(int[] array, int value) {
        int count = 0;
        for (int v : array) {
            if (v == value) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        int[] result = findThreeSum(new int[]{20, 303, 3, 4, 25}, 49);
        check(1, Arrays.equals(result, new int[]{4, 20, 25}), "prompt example: 20 + 4 + 25 | Got: "
                + (result == null ? "None" : Arrays.toString(result)));

        int[][] numberLists = {{20, 303, 3, 4, 25}, {}, {1, 2}, {1, 2, 3}, {5}, {5, 5}, {5, 5, 5}, {-5, 1, 4, 10},
            {-1, -2, -3}, {0, 0, 0}, {1, 1, 2}};
        int[] ks = {50, 0, 3, 6, 15, 15, 15, 0, -6, 0, 5};
        boolean[] expecteds = {false, false, false, true, false, false, true, true, true, true, false};
        // notes: one entry cannot be used three times, nor can two entries be used three times
        int testNumber = 1;
        for (int i = 0; i < numberLists.length; i++) {
            testNumber++;
            boolean got = hasThreeSum(numberLists[i], ks[i]);
            check(testNumber, got == expecteds[i] && got == hasThreeSumBruteForce(numberLists[i], ks[i]),
                    "numbers=" + Arrays.toString(numberLists[i]) + ", k=" + ks[i] + " | Expected: " + expecteds[i] + ", Got: " + got);
        }

        testNumber++;
        double[] floats = {1.5, 2.5, 3.0};
        boolean floatGot = hasThreeSum(floats, 7.0);
        check(testNumber, floatGot && floatGot == hasThreeSumBruteForce(floats, 7.0),
                "numbers=" + Arrays.toString(floats) + ", k=7.0 | Expected: true, Got: " + floatGot);

        testNumber++;
        int[] original = {20, 303, 3, 4, 25};
        hasThreeSum(original, 49);
        check(testNumber, Arrays.equals(original, new int[]{20, 303, 3, 4, 25}), "the input array is not reordered");

        testNumber++;
        Random rng = new Random(146);
        List<String> bad = new ArrayList<>();
        int yes = 0;
        int no = 0;
        for (int round = 0; round < 3000; round++) {
            int[] numbers = new int[rng.nextInt(10)];
            for (int i = 0; i < numbers.length; i++) {
                numbers[i] = rng.nextInt(21) - 10;
            }
            int k = rng.nextInt(41) - 20;
            int[] found = findThreeSum(numbers, k);
            boolean expected = hasThreeSumBruteForce(numbers, k);
            if (expected) {
                yes++;
            } else {
                no++;
            }
            boolean valid = found == null;
            if (!valid) {
                valid = (long) found[0] + found[1] + found[2] == k;
                for (int v : found) {
                    valid &= count(numbers, v) >= count(found, v);
                }
            }
            if ((found != null) != expected || !valid) {
                bad.add(Arrays.toString(numbers) + ", " + k);
            }
        }
        boolean ok = bad.isEmpty() && yes > 300 && no > 300;
        check(testNumber, ok, "3000 seeded random cases match the three-loop oracle, and a returned triple really is made of distinct positions ("
                + yes + " yes, " + no + " no) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        testNumber++;
        check(testNumber, !hasThreeSum(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE}, -3L)
                        && hasThreeSum(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE}, 3L * Integer.MAX_VALUE),
                "extreme values: sums are computed in longs, so int overflow gives neither false positives nor negatives");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
