/*
 * This problem was asked by Flipkart.
 *
 * Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
 *
 * On the ith jump, you may move exactly i places to the left or right.
 *
 * Find a path with the fewest number of jumps required to get from 0 to N.
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class MinJumpsOnNumberLine {

    private MinJumpsOnNumberLine() {
    }

    /**
     * Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
     * from 0 to n.
     * <ol>
     * <li>Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
     * the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
     * values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.</li>
     * <li>So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
     * jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
     * and a k with the wrong parity cannot hit it exactly).</li>
     * <li>The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
     * j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
     * (every value from 0 to the full sum is a subset sum).</li>
     * </ol>
     * A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. Long.MIN_VALUE is
     * rejected with {@link IllegalArgumentException} (its absolute value does not fit in a long; the Python
     * "n must be an integer" type check has no Java counterpart). The returned path has about sqrt(2|n|)
     * entries, so |n| must be small enough for that array to fit in memory.
     *
     * <p>Time Complexity: O(sqrt(|n|))
     * <p>Space Complexity: O(sqrt(|n|)) for the path
     */
    public static long[] minJumpPath(long n) {
        if (n == Long.MIN_VALUE) {
            throw new IllegalArgumentException("n must be an integer with a representable absolute value");
        }
        long target = Math.abs(n);
        int k = 0;
        long total = 0;
        while (total < target || (total - target) % 2 != 0) {
            k++;
            total += k;
        }
        long flip = (total - target) / 2;
        long[] jumps = new long[k];   // jumps[i] is jump number i + 1
        for (int size = k; size >= 1; size--) {
            if (size <= flip) {
                flip -= size;
                jumps[size - 1] = -size;
            } else {
                jumps[size - 1] = size;
            }
        }
        if (n < 0) {
            for (int i = 0; i < k; i++) {
                jumps[i] = -jumps[i];
            }
        }
        return jumps;
    }

    /** Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps. */
    public static int minJumpCountByBfs(long n) {
        Set<Long> positions = new HashSet<>();
        positions.add(0L);
        int jumps = 0;
        while (!positions.contains(n)) {
            jumps++;
            Set<Long> next = new HashSet<>();
            for (long p : positions) {
                next.add(p + jumps);
                next.add(p - jumps);
            }
            positions = next;
        }
        return jumps;
    }

    private static boolean isValidPath(long[] path, long n) {
        long sum = 0;
        for (int i = 0; i < path.length; i++) {
            if (Math.abs(path[i]) != i + 1) {
                return false;
            }
            sum += path[i];
        }
        return sum == n;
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
        long[][] testCases = {{0, 0}, {1, 1}, {2, 3}, {3, 2}, {4, 3}, {5, 5}, {6, 3}, {7, 5}, {8, 4}, {9, 5}, {10, 4},
            {-3, 2}, {-7, 5}};
        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long n = testCase[0];
            long[] path = minJumpPath(n);
            boolean valid = isValidPath(path, n);
            check(number, path.length == testCase[1] && path.length == minJumpCountByBfs(Math.abs(n)) && valid,
                    "N=" + n + " | Expected " + testCase[1] + " jumps, Got: " + java.util.Arrays.toString(path));
        }

        number++;
        List<Long> bad = new ArrayList<>();
        for (long n = -120; n <= 120; n++) {
            long[] path = minJumpPath(n);
            if (!isValidPath(path, n) || path.length != minJumpCountByBfs(Math.abs(n))) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "every N from -120 to 120: a valid path (jump i has size i, total is N) with the "
                + "fewest jumps found by breadth-first search | Bad: " + bad.subList(0, Math.min(5, bad.size())));

        number++;
        long big = 1_000_000_000_000L + 7;
        long[] bigPath = minJumpPath(big);
        check(number, isValidPath(bigPath, big) && bigPath.length < 1_500_000,
                "N = 10^12 + 7 in O(sqrt N) steps: " + bigPath.length + " jumps, valid");

        // Python checks that non-integers (2.5, "3", None, True) raise ValueError; Java's type system rules those
        // out, so the nearest meaningful check is the one unrepresentable long value.
        number++;
        boolean raised = false;
        try {
            minJumpPath(Long.MIN_VALUE);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(number, raised, "Long.MIN_VALUE (absolute value not representable) raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
