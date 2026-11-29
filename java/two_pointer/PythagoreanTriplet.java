/*
 * This problem was asked by Netflix.
 *
 * Given an array of integers, determine whether it contains a Pythagorean
 * triplet.
 *
 * Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
 * b2= c2
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class PythagoreanTriplet {

    private PythagoreanTriplet() {
    }

    /**
     * Pythagorean triplets are made of POSITIVE integers, so zeros and negative numbers are ignored (otherwise
     * 0, 5, 5 or -3, 4, 5 would "qualify" through a degenerate or sign-flipped reading). Three elements at three
     * different positions are needed; equal values at different positions are fine.
     *
     * <p>Square the positive values and sort them. For each candidate c^2 from the largest down, look for two
     * smaller squares adding up to it with the classic two-pointer sweep (move the low pointer up when the sum is
     * too small, the high pointer down when it is too large). Squares are exact integers (held in longs: a
     * positive int squared is below 2^62, and the sum of two such squares is below 2^63), so there is no
     * rounding.
     *
     * <p>Returns a triplet {a, b, c} of the original values with a &lt;= b &lt; c, or null if there is none.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n)
     */
    public static int[] findPythagoreanTriplet(int[] numbers) {
        int[] values = Arrays.stream(numbers).filter(v -> v > 0).sorted().toArray();
        for (int c = values.length - 1; c > 1; c--) {
            long target = square(values[c]);
            int low = 0;
            int high = c - 1;
            while (low < high) {
                long total = square(values[low]) + square(values[high]);
                if (total == target) {
                    return new int[]{Math.min(values[low], values[high]), Math.max(values[low], values[high]), values[c]};
                }
                if (total < target) {
                    low++;
                } else {
                    high--;
                }
            }
        }
        return null;
    }

    /** The yes/no answer the prompt asks for. */
    public static boolean hasPythagoreanTriplet(int[] numbers) {
        return findPythagoreanTriplet(numbers) != null;
    }

    /** Independent oracle: test every choice of three positions. */
    public static boolean hasPythagoreanTripletBruteForce(int[] numbers) {
        int n = numbers.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                for (int k = j + 1; k < n; k++) {
                    int[] trio = {numbers[i], numbers[j], numbers[k]};
                    if (trio[0] > 0 && trio[1] > 0 && trio[2] > 0) {
                        Arrays.sort(trio);
                        if (square(trio[0]) + square(trio[1]) == square(trio[2])) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    private static long square(int value) {
        return (long) value * value;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String show(int[] triplet) {
        return triplet == null ? "None" : Arrays.toString(triplet);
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
        int[] result = findPythagoreanTriplet(new int[]{3, 1, 4, 6, 5});
        check(1, Arrays.equals(result, new int[]{3, 4, 5}), "3, 4, 5 hidden in the array | Expected: [3, 4, 5], Got: " + show(result));

        result = findPythagoreanTriplet(new int[]{10, 4, 6, 12, 5});
        check(2, result == null, "no triplet | Expected: None, Got: " + show(result));

        result = findPythagoreanTriplet(new int[]{13, 5, 12, 100});
        check(3, Arrays.equals(result, new int[]{5, 12, 13}), "5, 12, 13 | Got: " + show(result));

        check(4, findPythagoreanTriplet(new int[]{}) == null && findPythagoreanTriplet(new int[]{3, 4}) == null,
                "fewer than three numbers");
        check(5, !hasPythagoreanTriplet(new int[]{-3, -4, -5}) && !hasPythagoreanTriplet(new int[]{-3, 4, 5}),
                "negative numbers are ignored (triplets are positive)");
        check(6, !hasPythagoreanTriplet(new int[]{0, 5, 5}) && !hasPythagoreanTriplet(new int[]{0, 0, 0}),
                "zeros do not make degenerate triplets");
        check(7, !hasPythagoreanTriplet(new int[]{5, 5, 7}) && !hasPythagoreanTriplet(new int[]{1, 1, 1}),
                "no triple from repeated values alone");

        result = findPythagoreanTriplet(new int[]{6, 8, 10, 6, 8, 10});
        check(8, Arrays.equals(result, new int[]{6, 8, 10}), "duplicated values are fine | Got: " + show(result));

        result = findPythagoreanTriplet(new int[]{20, 99, 101, 1000});
        check(9, Arrays.equals(result, new int[]{20, 99, 101}), "larger values (20, 99, 101) | Got: " + show(result));

        Random rng = new Random(105);
        List<String> bad = new ArrayList<>();
        int withTriplet = 0;
        int without = 0;
        for (int round = 0; round < 5000; round++) {
            int[] numbers = new int[rng.nextInt(11)];
            for (int i = 0; i < numbers.length; i++) {
                numbers[i] = rng.nextInt(19) - 2;
            }
            int[] found = findPythagoreanTriplet(numbers);
            boolean expected = hasPythagoreanTripletBruteForce(numbers);
            if (expected) {
                withTriplet++;
            } else {
                without++;
            }
            boolean valid = found == null;
            if (!valid) {
                valid = square(found[0]) + square(found[1]) == square(found[2]) && Arrays.stream(found).min().getAsInt() > 0;
                for (int v : found) {
                    valid &= count(numbers, v) >= count(found, v);
                }
            }
            if ((found != null) != expected || !valid) {
                bad.add(Arrays.toString(numbers) + " -> " + show(found));
            }
        }
        boolean ok = bad.isEmpty() && withTriplet > 100 && without > 100;
        check(10, ok, "5000 seeded random arrays match the three-loop oracle, and any triple returned really is one taken from the input ("
                + withTriplet + " with, " + without + " without) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
