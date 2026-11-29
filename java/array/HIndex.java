/*
 * This problem was asked by Palantir.
 *
 * In academia, the h-index is a metric used to calculate the impact of a
 * researcher's papers. It is calculated as follows:
 *
 * A researcher has index h if at least h of her N papers have h citations
 * each. If there are multiple h satisfying this formula, the maximum is
 * chosen.
 *
 * For example, suppose N = 5, and the respective citations of each paper
 * are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
 * has 3 papers with at least 3 citations.
 *
 * Given a list of paper citations of a researcher, calculate their h-index
 *
 * This problem was asked by Google.
 *
 * The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
 *
 * A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
 *
 * Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
 *
 * For example, if the array was:
 *
 * [4, 0, 0, 2, 3]
 * This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
 *
 * The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
 *
 * (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
 * condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)
 */

import java.util.Arrays;
import java.util.Random;

public final class HIndex {

    private HIndex() {
    }

    /**
     * Returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
     *
     * <p>Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
     * may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
     * N keeping a running total of papers with at least h citations; the first h where that total reaches h
     * is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
     * such h and is 0 when no paper has a citation.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int hIndex(int[] citations) {
        int n = citations.length;
        int[] buckets = new int[n + 1];
        for (int count : citations) {
            buckets[Math.min(Math.max(count, 0), n)]++;
        }

        int papersWithAtLeast = 0;
        for (int h = n; h >= 1; h--) {
            papersWithAtLeast += buckets[h];
            if (papersWithAtLeast >= h) {
                return h;
            }
        }
        return 0;
    }

    /**
     * Independent oracle: test every h from N down to 1 against the definition.
     */
    public static int hIndexBruteForce(int[] citations) {
        for (int h = citations.length; h >= 1; h--) {
            int atLeast = 0;
            for (int c : citations) {
                if (c >= h) {
                    atLeast++;
                }
            }
            if (atLeast >= h) {
                return h;
            }
        }
        return 0;
    }

    /**
     * Independent oracle for the second prompt: the largest h for which some h papers have at least h
     * citations each and the other N - h have at most h.
     */
    public static int hIndexByDefinition(int[] citations) {
        int[] ordered = citations.clone();
        Arrays.sort(ordered);                                  // ascending; the top papers are at the end
        int n = ordered.length;
        for (int h = n; h >= 0; h--) {
            boolean topOk = true;
            for (int i = n - h; i < n; i++) {
                topOk &= ordered[i] >= h;
            }
            boolean restOk = true;
            for (int i = 0; i < n - h; i++) {
                restOk &= ordered[i] <= h;
            }
            if (topOk && restOk) {
                return h;
            }
        }
        return 0;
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
        int[][] inputs = {
                {4, 3, 0, 1, 5},
                {},
                {0},
                {0, 0, 0},
                {1},
                {100},                    // one paper can give at most h = 1
                {3, 3, 3},
                {10, 8, 5, 4, 3},
                {25, 8, 5, 3, 3},
                {1, 1, 1, 1},
                {5, 5, 5, 5, 5},
        };
        int[] expected = {3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            int[] snapshot = inputs[i].clone();
            int result = hIndex(inputs[i]);
            check(testNumber, result == expected[i] && Arrays.equals(inputs[i], snapshot), "citations="
                    + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(61);
        int bad = 0;
        String firstBad = "[]";
        for (int round = 0; round < 500; round++) {
            int[] citations = new int[rng.nextInt(13)];
            for (int i = 0; i < citations.length; i++) {
                citations[i] = rng.nextInt(13);
            }
            if (hIndex(citations) != hIndexBruteForce(citations)) {
                if (bad == 0) {
                    firstBad = Arrays.toString(citations);
                }
                bad++;
            }
        }
        check(testNumber, bad == 0, "500 seeded random lists match the definition checked directly | Bad: " + firstBad);

        int[] second = {4, 0, 0, 2, 3};
        int result = hIndex(second);
        check(testNumber + 1, result == 2 && result == hIndexByDefinition(second),
                "second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: "
                        + result);

        rng = new Random(375);
        bad = 0;
        firstBad = "[]";
        for (int round = 0; round < 3000; round++) {
            int[] citations = new int[rng.nextInt(11)];
            for (int i = 0; i < citations.length; i++) {
                citations[i] = rng.nextInt(10);
            }
            if (hIndex(citations) != hIndexByDefinition(citations)) {
                if (bad == 0) {
                    firstBad = Arrays.toString(citations);
                }
                bad++;
            }
        }
        testNumber += 2;
        check(testNumber, bad == 0, "3000 seeded random citation lists: hIndex equals the largest h satisfying both clauses of the definition | Bad: "
                + firstBad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
