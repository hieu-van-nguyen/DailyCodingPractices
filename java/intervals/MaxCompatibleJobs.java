/*
 * This problem was asked by Microsoft.
 *
 * You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
 *
 * For example, given the following jobs (there is no guarantee that jobs will be sorted):
 *
 * [(0, 6),
 * (1, 4),
 * (3, 5),
 * (3, 8),
 * (4, 7),
 * (5, 9),
 * (6, 10),
 * (8, 11)]
 *
 * (In Java: a long[][] {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}}, one {start, end}
 * pair per job.)
 *
 * Return:
 *
 * [(1, 4),
 * (4, 7),
 * (8, 11)]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

public final class MaxCompatibleJobs {

    private MaxCompatibleJobs() {
    }

    /**
     * Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
     * what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
     * first job of any optimal schedule by the earliest-finishing one never makes it worse).
     * <ol>
     * <li>Sort jobs by end time (ties by start time).</li>
     * <li>Scan; take a job if it starts at or after the end of the last job taken.</li>
     * </ol>
     * Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
     * (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
     * throws IllegalArgumentException (Python: ValueError). Several optimal subsets can exist; this returns the
     * one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long[][] maxCompatibleJobs(long[][] jobs) {
        for (long[] job : jobs) {
            if (job.length != 2) {
                throw new IllegalArgumentException("a job must be a {start, end} pair");
            }
            if (job[0] > job[1]) {
                throw new IllegalArgumentException("job (" + job[0] + ", " + job[1] + ") ends before it starts");
            }
        }
        long[][] sorted = jobs.clone();
        Arrays.sort(sorted, Comparator.<long[]>comparingLong(job -> job[1]).thenComparingLong(job -> job[0]));
        List<long[]> chosen = new ArrayList<>();
        boolean haveLast = false;
        long lastEnd = 0;
        for (long[] job : sorted) {
            if (!haveLast || job[0] >= lastEnd) {
                chosen.add(new long[]{job[0], job[1]});
                lastEnd = job[1];
                haveLast = true;
            }
        }
        return chosen.toArray(new long[0][]);
    }

    /**
     * Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
     * next job that starts after it ends' (memoised on the position and the last job taken).
     */
    public static int maxCompatibleCountByDp(long[][] jobs) {
        long[][] ordered = jobs.clone();
        Arrays.sort(ordered, Comparator.<long[]>comparingLong(job -> job[0]).thenComparingLong(job -> job[1]));
        int[][] memo = new int[ordered.length + 1][ordered.length + 1];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return best(ordered, 0, -1, memo);
    }

    /** Best count from jobs[index..] when the last job taken is {@code last} (-1 for none, i.e. free from -inf). */
    private static int best(long[][] ordered, int index, int last, int[][] memo) {
        if (index == ordered.length) {
            return 0;
        }
        if (memo[index][last + 1] >= 0) {
            return memo[index][last + 1];
        }
        int result = best(ordered, index + 1, last, memo);
        if (last < 0 || ordered[index][0] >= ordered[last][1]) {
            result = Math.max(result, 1 + best(ordered, index + 1, index, memo));
        }
        memo[index][last + 1] = result;
        return result;
    }

    /** True if no two of the jobs overlap (touching is fine). */
    public static boolean areCompatible(long[][] jobs) {
        long[][] ordered = jobs.clone();
        Arrays.sort(ordered, Comparator.<long[]>comparingLong(job -> job[0]).thenComparingLong(job -> job[1]));
        for (int i = 0; i + 1 < ordered.length; i++) {
            if (ordered[i][1] > ordered[i + 1][0]) {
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

    private static String show(long[][] jobs) {
        return Arrays.deepToString(jobs);
    }

    public static void main(String[] args) {
        long[][] jobs = {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}};
        long[][] result = maxCompatibleJobs(jobs);
        check(1, Arrays.deepEquals(result, new long[][]{{1, 4}, {4, 7}, {8, 11}}), "prompt example | Got: " + show(result));

        List<long[]> shuffled = new ArrayList<>(Arrays.asList(jobs));
        Collections.shuffle(shuffled, new Random(5));
        check(2, Arrays.deepEquals(maxCompatibleJobs(shuffled.toArray(new long[0][])), result),
                "the order of the input does not matter");

        long[][][] inputs = {
            {},
            {{1, 2}},
            {{1, 5}, {2, 3}, {4, 6}},
            {{1, 3}, {3, 5}},
            {{1, 10}, {2, 3}, {4, 5}, {6, 7}},
            {{1, 4}, {2, 5}, {3, 6}},
            {{2, 2}, {2, 2}},
            {{0, 100}},
        };
        long[][][] expecteds = {
            {},
            {{1, 2}},
            {{2, 3}, {4, 6}},
            {{1, 3}, {3, 5}},
            {{2, 3}, {4, 5}, {6, 7}},
            {{1, 4}},
            {{2, 2}, {2, 2}},
            {{0, 100}},
        };
        int testNumber = 2;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            result = maxCompatibleJobs(inputs[i]);
            check(testNumber, Arrays.deepEquals(result, expecteds[i]) && result.length == maxCompatibleCountByDp(inputs[i]),
                    show(inputs[i]) + " | Expected: " + show(expecteds[i]) + ", Got: " + show(result));
        }

        testNumber++;
        boolean threw = false;
        try {
            maxCompatibleJobs(new long[][]{{5, 1}});
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(testNumber, threw, "a job that ends before it starts throws IllegalArgumentException");

        testNumber++;
        Random rng = new Random(197);
        List<long[][]> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            long[][] items = new long[rng.nextInt(11)][];
            for (int i = 0; i < items.length; i++) {
                long start = rng.nextInt(21);
                items[i] = new long[]{start, start + rng.nextInt(9)};
            }
            long[][] chosen = maxCompatibleJobs(items);
            List<long[]> remaining = new ArrayList<>(Arrays.asList(items));
            boolean subsetOk = true;
            for (long[] job : chosen) {
                int found = -1;
                for (int i = 0; i < remaining.size(); i++) {
                    if (Arrays.equals(remaining.get(i), job)) {
                        found = i;
                        break;
                    }
                }
                if (found >= 0) {
                    remaining.remove(found);
                } else {
                    subsetOk = false;
                }
            }
            if (!subsetOk || !areCompatible(chosen) || chosen.length != maxCompatibleCountByDp(items)) {
                bad.add(items);
            }
        }
        check(testNumber, bad.isEmpty(),
                "1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the "
                        + "DP optimum | Bad: " + (bad.isEmpty() ? "[]" : show(bad.get(0))));

        testNumber++;
        long[][] big = new long[300_000][];
        for (int i = 0; i < big.length; i++) {
            big[i] = new long[]{i, i + 3};
        }
        check(testNumber, maxCompatibleJobs(big).length == 100_000,
                "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
