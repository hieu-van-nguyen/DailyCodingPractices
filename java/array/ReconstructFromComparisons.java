/*
 * This problem was asked by Pinterest.
 *
 * The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
 * for its order is an array representing whether each number is larger or
 * smaller than the last. Given this information, reconstruct an array that
 * is consistent with it. For example, given [None, +, +, -, +], you could
 * return [1, 2, 3, 0, 4]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class ReconstructFromComparisons {

    private ReconstructFromComparisons() {
    }

    /**
     * Keep the pool of unused numbers as the range lo..hi. For each position look at the sign of the NEXT comparison:
     * if the next number must be larger, this position takes the smallest unused number (lo), leaving everything
     * bigger available; if the next must be smaller, it takes the largest unused number (hi). That keeps the choice
     * for the next position always possible, and the final position gets the single number left (lo == hi). The
     * input uses {@code null} (Python's None) for the first position (nothing to compare with) and '+' (larger than
     * the previous) or '-' (smaller) afterwards.
     *
     * <p>Any consistent array is accepted by the prompt; this returns one, and not necessarily the prompt's
     * [1, 2, 3, 0, 4] (for that input it gives [0, 1, 4, 2, 3]). A consistent answer always exists. An empty array,
     * a non-null first entry, or any later entry other than '+' / '-' (including null) throws
     * IllegalArgumentException.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the result
     */
    public static int[] reconstruct(Character[] signs) {
        if (signs == null || signs.length == 0 || signs[0] != null) {
            throw new IllegalArgumentException("expected [null, then '+' or '-' for every later position]");
        }
        for (int i = 1; i < signs.length; i++) {
            if (signs[i] == null || (signs[i] != '+' && signs[i] != '-')) {
                throw new IllegalArgumentException("expected [null, then '+' or '-' for every later position]");
            }
        }

        int low = 0;
        int high = signs.length - 1;
        int[] result = new int[signs.length];
        for (int i = 1; i < signs.length; i++) {
            if (signs[i] == '+') {
                result[i - 1] = low;
                low++;
            } else {
                result[i - 1] = high;
                high--;
            }
        }
        result[signs.length - 1] = low;           // low == high: the last unused number
        return result;
    }

    /** Independent check: a permutation of 0..N whose neighbours agree with every sign. */
    public static boolean isConsistent(Character[] signs, int[] arrangement) {
        int[] sorted = arrangement.clone();
        Arrays.sort(sorted);
        if (sorted.length != signs.length) {
            return false;
        }
        for (int i = 0; i < sorted.length; i++) {
            if (sorted[i] != i) {
                return false;
            }
        }
        for (int i = 1; i < signs.length; i++) {
            int a = arrangement[i - 1];
            int b = arrangement[i];
            boolean good = signs[i] == '+' ? b > a : b < a;
            if (!good) {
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

    /** Builds [null, c1, c2, ...] from the characters of {@code rest}. */
    private static Character[] signs(String rest) {
        Character[] out = new Character[rest.length() + 1];
        for (int i = 0; i < rest.length(); i++) {
            out[i + 1] = rest.charAt(i);
        }
        return out;
    }

    public static void main(String[] args) {
        Character[] signs = signs("++-+");
        int[] result = reconstruct(signs);
        check(1, isConsistent(signs, result), "prompt example gives a valid array | Got: " + Arrays.toString(result));
        check(2, isConsistent(signs, new int[]{1, 2, 3, 0, 4}),
                "the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker");
        check(3, Arrays.equals(result, new int[]{0, 1, 4, 2, 3}),
                "the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: " + Arrays.toString(result));

        check(4, Arrays.equals(reconstruct(signs("")), new int[]{0}), "one element");
        int[] single = reconstruct(signs("-"));
        check(5, Arrays.equals(single, new int[]{1, 0}), "a single decrease | Got: " + Arrays.toString(single));
        int[] ups = reconstruct(signs("+++"));
        check(6, Arrays.equals(ups, new int[]{0, 1, 2, 3}), "all increases | Got: " + Arrays.toString(ups));
        int[] downs = reconstruct(signs("---"));
        check(7, Arrays.equals(downs, new int[]{3, 2, 1, 0}), "all decreases | Got: " + Arrays.toString(downs));

        List<String> errors = new ArrayList<>();
        String[] names = {"empty", "first not null", "bad symbol", "null in the middle"};
        Character[][] badInputs = {
                new Character[0],
                new Character[]{'+', '+'},
                new Character[]{null, '+', 'x'},
                new Character[]{null, '+', null},
        };
        for (int i = 0; i < badInputs.length; i++) {
            try {
                reconstruct(badInputs[i]);
                errors.add(names[i]);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(8, errors.isEmpty(), "malformed input raises IllegalArgumentException | Not rejected: " + errors);

        Random rng = new Random(79);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            StringBuilder rest = new StringBuilder();
            int len = rng.nextInt(13);
            for (int i = 0; i < len; i++) {
                rest.append(rng.nextBoolean() ? '+' : '-');
            }
            Character[] randomSigns = signs(rest.toString());
            if (!isConsistent(randomSigns, reconstruct(randomSigns))) {
                bad.add(rest.toString());
            }
        }
        check(9, bad.isEmpty(), "500 seeded random sign lists: the result is a permutation of 0..N that agrees with "
                + "every sign | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
