/*
 * This problem was asked by Google.
 *
 * The game of Nim is played as follows. Starting with three heaps, each
 * containing a variable number of items, two players take turns removing one
 * or more items from a single pile. The player who eventually is forced to
 * take the last stone loses. For example, if the initial heap sizes are 3, 4,
 * and 5, a game could be played as shown below:
 *
 *   A  |  B  |  C
 * -----------------
 *   3  |  4  |  5
 *   3  |  1  |  3
 *   3  |  1  |  3
 *   0  |  1  |  3
 *   0  |  1  |  0
 *   0  |  0  |  0
 *
 * In other words, to start, the first player takes three items from pile B.
 * The second player responds by removing two stones from pile C. The game
 * continues in this way until player one takes last stone and loses.
 *
 * Given a list of non-zero starting values [a, b, c], and assuming optimal
 * play, determine whether the first player has a forced win.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class NimMisere {

    private NimMisere() {
    }

    /**
     * This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
     * Sprague-Grundy result with one exception:
     * <ul>
     * <li>if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
     * XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
     * single-stone heaps);</li>
     * <li>if every heap has at most one stone, the players are forced to alternate taking single stones, so the
     * player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
     * last stone).</li>
     * </ul>
     * An all-empty position counts as a win for the player to move, because the previous player just took the
     * last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
     * heap size throws {@link IllegalArgumentException} (the Python non-integer checks have no Java counterpart).
     *
     * <p>Time Complexity: O(number of heaps)
     * <p>Space Complexity: O(1)
     */
    public static boolean firstPlayerWins(int[] heaps) {
        for (int h : heaps) {
            if (h < 0) {
                throw new IllegalArgumentException("heap sizes must be non-negative integers");
            }
        }
        boolean allAtMostOne = true;
        long sum = 0;
        for (int h : heaps) {
            if (h > 1) {
                allAtMostOne = false;
            }
            sum += h;
        }
        if (allAtMostOne) {
            return sum % 2 == 0;
        }
        int xor = 0;
        for (int h : heaps) {
            xor ^= h;
        }
        return xor != 0;
    }

    /** Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored). */
    public static boolean firstPlayerWinsBySearch(int[] heaps) {
        return wins(sortedKey(heaps), new HashMap<>());
    }

    private static List<Integer> sortedKey(int[] heaps) {
        int[] copy = heaps.clone();
        Arrays.sort(copy);
        List<Integer> key = new ArrayList<>();
        for (int h : copy) {
            key.add(h);
        }
        return key;
    }

    private static boolean wins(List<Integer> state, Map<List<Integer>, Boolean> memo) {
        Boolean cached = memo.get(state);
        if (cached != null) {
            return cached;
        }
        boolean result;
        int total = 0;
        for (int h : state) {
            total += h;
        }
        if (total == 0) {
            result = true;                                    // the opponent just took the last stone
        } else {
            result = false;
            outer:
            for (int i = 0; i < state.size(); i++) {
                int size = state.get(i);
                for (int take = 1; take <= size; take++) {
                    int[] after = new int[state.size()];
                    for (int j = 0; j < after.length; j++) {
                        after[j] = state.get(j);
                    }
                    after[i] = size - take;
                    if (!wins(sortedKey(after), memo)) {
                        result = true;
                        break outer;
                    }
                }
            }
        }
        memo.put(state, result);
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

    /** Calls {@code visit} for every heap vector of the given length with entries in [0, maxSize]. */
    private static void forEachPosition(int length, int maxSize, java.util.function.Consumer<int[]> visit) {
        int[] heaps = new int[length];
        while (true) {
            visit.accept(heaps.clone());
            int i = length - 1;
            while (i >= 0 && heaps[i] == maxSize) {
                heaps[i] = 0;
                i--;
            }
            if (i < 0) {
                return;
            }
            heaps[i]++;
        }
    }

    public static void main(String[] args) {
        boolean first = firstPlayerWins(new int[]{3, 4, 5});
        check(1, first, "the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: " + first);

        Object[][] testCases = {
            {new int[]{1}, false},               // forced to take the only (last) stone
            {new int[]{2}, true},                // take one, leaving the opponent the last stone
            {new int[]{1, 1}, true},             // take one; the opponent must take the last
            {new int[]{1, 1, 1}, false},
            {new int[]{2, 2}, false},            // XOR 0
            {new int[]{1, 2}, true},
            {new int[]{1, 1, 2}, true},          // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
            {new int[]{3, 3}, false},
            {new int[]{1, 2, 3}, false},
            {new int[]{4, 5, 6}, true},
            {new int[]{7}, true},
            {new int[]{2, 1, 1}, true},
        };
        int number = 1;
        for (Object[] testCase : testCases) {
            number++;
            int[] heaps = (int[]) testCase[0];
            boolean expected = (Boolean) testCase[1];
            boolean result = firstPlayerWins(heaps);
            boolean oracle = firstPlayerWinsBySearch(heaps);
            check(number, result == expected && oracle == expected, "heaps=" + Arrays.toString(heaps)
                    + " | Expected: " + expected + ", Got: " + result + ", search says: " + oracle);
        }

        number++;
        List<String> bad = new ArrayList<>();
        for (int count = 1; count < 5; count++) {
            forEachPosition(count, 4, heaps -> {
                if (firstPlayerWins(heaps) != firstPlayerWinsBySearch(heaps)) {
                    bad.add(Arrays.toString(heaps));
                }
            });
        }
        check(number, bad.isEmpty(), "every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<String> bad7 = new ArrayList<>();
        forEachPosition(7, 2, heaps -> {
            if (firstPlayerWins(heaps) != firstPlayerWinsBySearch(heaps)) {
                bad7.add(Arrays.toString(heaps));
            }
        });
        check(number, bad7.isEmpty(), "every position of 7 heaps of size 0-2, where the single-stone rule matters most"
                + " | Bad: " + bad7.subList(0, Math.min(3, bad7.size())));

        number++;
        List<String> badOrder = new ArrayList<>();
        for (int[] h : new int[][]{{3, 4, 5}, {1, 2, 3}, {5, 5, 1}, {0, 0, 6}}) {
            int[] reversed = new int[h.length];
            for (int i = 0; i < h.length; i++) {
                reversed[i] = h[h.length - 1 - i];
            }
            if (firstPlayerWins(h) != firstPlayerWins(reversed)) {
                badOrder.add(Arrays.toString(h));
            }
        }
        check(number, badOrder.isEmpty(), "the order of the heaps does not matter | Bad: " + badOrder);

        // Python checks that negative, fractional and non-numeric sizes raise ValueError; Java's int[] type rules
        // out the latter two, so only the negative sizes are checked here.
        number++;
        List<String> errors = new ArrayList<>();
        for (int[] heaps : new int[][]{{-1, 2}, {2, -1}, {Integer.MIN_VALUE}}) {
            try {
                firstPlayerWins(heaps);
                errors.add(Arrays.toString(heaps));
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, errors.isEmpty(), "negative sizes raise IllegalArgumentException | Accepted: " + errors);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
