/*
 * This problem was asked by Salesforce.
 *
 * Given an array of integers, find the maximum XOR of any two elements
 */

import java.util.Arrays;
import java.util.Random;

public final class MaxXorPair {

    private MaxXorPair() {
    }

    private static final class Node {
        final Node[] child = new Node[2];
    }

    /**
     * Binary trie. Insert every number as a fixed-width string of bits, most significant bit first. To find the
     * best partner for x, walk down the trie and at each level prefer the child holding the OPPOSITE bit (it makes
     * that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the same bit only when the
     * opposite one doesn't exist. The best XOR over all x is the answer.
     *
     * <p>The two elements must be different positions of the array (equal values at two positions XOR to 0).
     * Fewer than two elements (or a null array), or a negative number, throw {@link IllegalArgumentException}.
     * Values are longs (non-negative, so at most 63 bits and the answer always fits in a long).
     *
     * <p>Time Complexity: O(n * b) for b bits per number
     * <p>Space Complexity: O(n * b)
     */
    public static long maxXorPair(long[] nums) {
        if (nums == null || nums.length < 2) {
            throw new IllegalArgumentException("need at least two elements");
        }
        long largest = 0;
        for (long x : nums) {
            if (x < 0) {
                throw new IllegalArgumentException("numbers must be non-negative");
            }
            largest = Math.max(largest, x);
        }

        int bits = Math.max(64 - Long.numberOfLeadingZeros(largest), 1);
        Node root = new Node();
        long best = 0;

        insert(root, nums[0], bits);
        for (int i = 1; i < nums.length; i++) {      // compare against earlier elements only: distinct positions
            best = Math.max(best, bestPartnerXor(root, nums[i], bits));
            insert(root, nums[i], bits);
        }
        return best;
    }

    private static void insert(Node root, long x, int bits) {
        Node node = root;
        for (int shift = bits - 1; shift >= 0; shift--) {
            int bit = (int) ((x >> shift) & 1);
            if (node.child[bit] == null) {
                node.child[bit] = new Node();
            }
            node = node.child[bit];
        }
    }

    private static long bestPartnerXor(Node root, long x, int bits) {
        Node node = root;
        long result = 0;
        for (int shift = bits - 1; shift >= 0; shift--) {
            int bit = (int) ((x >> shift) & 1);
            if (node.child[1 - bit] != null) {
                result |= 1L << shift;
                node = node.child[1 - bit];
            } else {
                node = node.child[bit];
            }
        }
        return result;
    }

    /** Independent oracle: every pair of positions. Requires at least two elements. */
    public static long maxXorPairBruteForce(long[] nums) {
        if (nums.length < 2) {
            throw new IllegalArgumentException("need at least two elements");
        }
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                best = Math.max(best, nums[i] ^ nums[j]);
            }
        }
        return best;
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
        long[][] inputs = {
            {3, 10, 5, 25, 2, 8},            // 5 ^ 25
            {1, 2},
            {5, 5},
            {0, 0},
            {7, 7, 7},
            {8, 1},
            {14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70},
            {1, 2, 4, 8, 16},                // 8 ^ 16
            {1L << 40, 1},
        };
        long[] expecteds = {28, 3, 0, 0, 0, 9, 127, 24, (1L << 40) + 1};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            long result = maxXorPair(inputs[i]);
            check(number, result == expecteds[i],
                    "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(68);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            long[] nums = new long[2 + rng.nextInt(14)];
            int exponent = 1 + rng.nextInt(12);
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt((1 << exponent) + 1);
            }
            if (maxXorPair(nums) != maxXorPairBruteForce(nums)) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random arrays match the all-pairs scan | Bad: " + bad);

        number++;
        long[] big = new long[20000];
        for (int i = 0; i < big.length; i++) {
            big[i] = rng.nextInt(1 << 30);
        }
        long result = maxXorPair(big);
        long bestWithFirst = 0;
        for (int i = 1; i < big.length; i++) {
            bestWithFirst = Math.max(bestWithFirst, big[0] ^ big[i]);
        }
        boolean ok = result >= bestWithFirst && result < (1L << 30);
        check(number, ok, "20000 thirty-bit numbers handled quickly and the answer is at least the best pair "
                + "involving the first element | Got: " + result);

        long[][] badInputs = {{5}, {}, {1, -2}};
        for (long[] badInput : badInputs) {
            number++;
            boolean raised = false;
            try {
                maxXorPair(badInput);
            } catch (IllegalArgumentException e) {
                raised = true;
            }
            check(number, raised, Arrays.toString(badInput) + " raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
