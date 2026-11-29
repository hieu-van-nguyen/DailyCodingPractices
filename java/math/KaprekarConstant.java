/*
 * This problem was asked by Salesforce.
 *
 * The number 6174 is known as Kaprekar's contant, after the mathematician who
 * discovered an associated property: for all four-digit numbers with at least
 * two distinct digits, repeatedly applying a simple procedure eventually
 * results in this value. The procedure is as follows:
 *
 * - For a given input x, create two new numbers that consist of the digits in
 *   x in ascending and descending order.
 * - Subtract the smaller number from the larger number.
 *
 * For example, this algorithm terminates in three steps when starting from
 * 1234:
 *
 * 4321 - 1234 = 3087
 * 8730 - 0378 = 8352
 * 8532 - 2358 = 6174
 *
 * Write a function that returns how many steps this will take for a given
 * input N.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

public final class KaprekarConstant {

    public static final int KAPREKAR_CONSTANT = 6174;

    private KaprekarConstant() {
    }

    /** One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378). */
    public static int kaprekarStep(int number) {
        char[] digits = String.format("%04d", number).toCharArray();
        Arrays.sort(digits);
        int ascending = Integer.parseInt(new String(digits));
        int descending = Integer.parseInt(new StringBuilder(new String(digits)).reverse().toString());
        return descending - ascending;
    }

    /**
     * The values visited from {@code number} until 6174 is reached, starting with {@code number} itself and
     * ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
     * with leading zeros (so 1 means 0001).
     *
     * <p>Throws {@link IllegalArgumentException} unless 0 <= number <= 9999, or if all four digits are the same
     * (including 0000): that collapses to 0000 and never reaches 6174.
     */
    public static List<Integer> kaprekarSequence(int number) {
        if (number < 0 || number > 9999) {
            throw new IllegalArgumentException("number must have at most four digits");
        }
        if (distinctDigits(number) == 1) {
            throw new IllegalArgumentException("number needs at least two distinct digits");
        }
        List<Integer> sequence = new ArrayList<>();
        sequence.add(number);
        while (sequence.get(sequence.size() - 1) != KAPREKAR_CONSTANT) {
            sequence.add(kaprekarStep(sequence.get(sequence.size() - 1)));
        }
        return sequence;
    }

    /**
     * How many applications of the procedure it takes to reach 6174 from {@code number} (so 1234 takes 3, and
     * 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
     * finite; in fact it never needs more than 7 steps.
     *
     * <p>Time Complexity: O(1): at most 7 steps on four digits
     * <p>Space Complexity: O(1)
     */
    public static int kaprekarSteps(int number) {
        return kaprekarSequence(number).size() - 1;
    }

    /** Independent oracle for one step: pull the digits out with division and rebuild both numbers by arithmetic. */
    public static int kaprekarStepByArithmetic(int number) {
        int[] digits = new int[4];
        for (int i = 0; i < 4; i++) {
            digits[i] = number % 10;
            number /= 10;
        }
        int[] lowFirst = digits.clone();
        Arrays.sort(lowFirst);
        int ascending = 0;
        int descending = 0;
        int pow = 1;
        for (int i = 0; i < 4; i++) {
            ascending += lowFirst[i] * (1000 / pow);
            descending += lowFirst[i] * pow;
            pow *= 10;
        }
        return descending - ascending;
    }

    private static int distinctDigits(int number) {
        Set<Character> set = new HashSet<>();
        for (char c : String.format("%04d", number).toCharArray()) {
            set.add(c);
        }
        return set.size();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <T> List<T> head(List<T> list, int count) {
        return list.subList(0, Math.min(count, list.size()));
    }

    public static void main(String[] args) {
        List<Integer> result = kaprekarSequence(1234);
        check(1, result.equals(Arrays.asList(1234, 3087, 8352, 6174)), "prompt trace for 1234 | Got: " + result);
        check(2, kaprekarSteps(1234) == 3, "the prompt: 1234 takes three steps | Got: " + kaprekarSteps(1234));

        check(3, kaprekarSteps(6174) == 0, "the constant itself needs no steps");
        check(4, kaprekarStep(3087) == 8352 && kaprekarStep(8352) == 6174 && kaprekarStep(6174) == 6174,
                "single steps from the prompt, and 6174 is a fixed point");

        int steps = kaprekarSteps(1);
        List<Integer> one = kaprekarSequence(1);
        check(5, one.subList(0, 2).equals(Arrays.asList(1, 999)) && steps == one.size() - 1,
                "1 is read as 0001: 1000 - 0001 = 999 | Got: " + head(one, 3));

        List<Integer> errors = new ArrayList<>();
        for (int number : new int[]{0, 1111, 2222, 9999, -5, 10000}) {
            try {
                kaprekarSteps(number);
                errors.add(number);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(6, errors.isEmpty(), "repdigits (never reach 6174) and out-of-range numbers raise "
                + "IllegalArgumentException | Accepted: " + errors);

        List<Integer> valid = new ArrayList<>();
        for (int n = 0; n < 10000; n++) {
            if (distinctDigits(n) > 1) {
                valid.add(n);
            }
        }
        Map<Integer, Integer> counts = new TreeMap<>();
        int longest = 0;
        for (int n : valid) {
            int s = kaprekarSteps(n);
            counts.put(n, s);
            longest = Math.max(longest, s);
        }
        check(7, valid.size() == 9990 && longest == 7,
                "all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: " + longest);

        List<Integer> bad = new ArrayList<>();
        for (int n = 0; n < 10000; n++) {
            if (kaprekarStep(n) != kaprekarStepByArithmetic(n)) {
                bad.add(n);
            }
        }
        check(8, bad.isEmpty(), "one step equals the arithmetic oracle for every number 0..9999 | Bad: " + head(bad, 3));

        bad = new ArrayList<>();
        for (int n : valid) {
            List<Integer> sequence = kaprekarSequence(n);
            int occurrences = 0;
            for (int value : sequence) {
                if (value == KAPREKAR_CONSTANT) {
                    occurrences++;
                }
            }
            if (sequence.get(sequence.size() - 1) != KAPREKAR_CONSTANT || occurrences != 1) {
                bad.add(n);
            }
        }
        check(9, bad.isEmpty(), "every trace ends at 6174, reached for the first time at its end | Bad: " + head(bad, 3));

        Map<Integer, Integer> histogram = new TreeMap<>();
        for (int s : counts.values()) {
            histogram.merge(s, 1, Integer::sum);
        }
        int total = 0;
        for (int c : histogram.values()) {
            total += c;
        }
        check(10, total == 9990 && histogram.get(0) == 1 && histogram.get(7) > 0,
                "step-count histogram over all valid inputs: " + histogram);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
