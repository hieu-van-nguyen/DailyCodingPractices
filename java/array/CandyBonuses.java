/*
 * This problem was asked by Atlassian.
 *
 * MegaCorp wants to give bonuses to its employees based on how many lines of
 * codes they have written. They would like to give the smallest positive
 * amount to each worker consistent with the constraint that if a developer
 * has written more lines of code than their neighbor, they should receive
 * more money.
 *
 * Given an array representing a line of seats of employees at MegaCorp,
 * determine how much each one should get paid.
 *
 * For example, given [10, 40, 200, 1000, 60, 30], you should return
 * [1, 2, 3, 4, 2, 1].
 */

import java.util.Arrays;
import java.util.Random;

public final class CandyBonuses {

    private CandyBonuses() {
    }

    /**
     * Returns the smallest positive pay for each worker such that anyone who wrote more lines than a neighbour
     * is paid more than that neighbour.
     *
     * <p>Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
     * right: whoever wrote more than the person on their left gets one more than that person. Right to left:
     * whoever wrote more than the person on their right must also get more than that person, so take the
     * larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
     * and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
     * Equal neighbours impose no constraint.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int[] bonuses(int[] linesOfCode) {
        int n = linesOfCode.length;
        int[] pay = new int[n];
        Arrays.fill(pay, 1);
        for (int i = 1; i < n; i++) {
            if (linesOfCode[i] > linesOfCode[i - 1]) {
                pay[i] = pay[i - 1] + 1;
            }
        }
        for (int i = n - 2; i >= 0; i--) {
            if (linesOfCode[i] > linesOfCode[i + 1]) {
                pay[i] = Math.max(pay[i], pay[i + 1] + 1);
            }
        }
        return pay;
    }

    /**
     * Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain.
     */
    public static int[] bonusesByRelaxation(int[] linesOfCode) {
        int n = linesOfCode.length;
        int[] pay = new int[n];
        Arrays.fill(pay, 1);
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < n; i++) {
                for (int j = i - 1; j <= i + 1; j += 2) {
                    if (j >= 0 && j < n && linesOfCode[i] > linesOfCode[j] && pay[i] <= pay[j]) {
                        pay[i] = pay[j] + 1;
                        changed = true;
                    }
                }
            }
        }
        return pay;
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
        int[][][] testCases = {
                {{10, 40, 200, 1000, 60, 30}, {1, 2, 3, 4, 2, 1}},
                {{}, {}},
                {{5}, {1}},
                {{1, 2, 3, 4}, {1, 2, 3, 4}},
                {{4, 3, 2, 1}, {4, 3, 2, 1}},
                {{5, 5, 5}, {1, 1, 1}},                 // equal neighbours: no constraint
                {{1, 3, 2, 2, 1}, {1, 2, 1, 2, 1}},
                {{1, 2, 2}, {1, 2, 1}},
                {{3, 1, 2, 1, 3}, {2, 1, 2, 1, 2}},
                {{1, 3, 4, 5, 2}, {1, 2, 3, 4, 1}},
        };

        int testNumber = 0;
        for (int[][] testCase : testCases) {
            testNumber++;
            int[] result = bonuses(testCase[0]);
            check(testNumber, Arrays.equals(result, testCase[1]), "lines=" + Arrays.toString(testCase[0])
                    + " | Expected: " + Arrays.toString(testCase[1]) + ", Got: " + Arrays.toString(result));
        }

        testNumber++;
        Random rng = new Random(93);
        int bad = 0;
        String firstBad = "";
        for (int round = 0; round < 500; round++) {
            int[] lines = new int[rng.nextInt(13)];
            for (int i = 0; i < lines.length; i++) {
                lines[i] = rng.nextInt(7);
            }
            int[] result = bonuses(lines);
            boolean valid = true;
            for (int p : result) {
                if (p < 1) {
                    valid = false;
                }
            }
            for (int i = 0; i + 1 < lines.length; i++) {
                if (lines[i] > lines[i + 1]) {
                    valid &= result[i] > result[i + 1];
                } else if (lines[i] < lines[i + 1]) {
                    valid &= result[i] < result[i + 1];
                }
            }
            if (!Arrays.equals(result, bonusesByRelaxation(lines)) || !valid) {
                if (bad == 0) {
                    firstBad = Arrays.toString(lines);
                }
                bad++;
            }
        }
        check(testNumber, bad == 0, "500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: "
                + (bad == 0 ? "[]" : firstBad));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
