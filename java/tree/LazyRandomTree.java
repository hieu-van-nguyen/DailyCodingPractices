/*
 * This problem was asked by Jane Street.
 *
 * Generate a finite, but an arbitrarily large binary tree quickly in O(1).
 *
 * That is, generate() should return a tree whose size is unbounded but
 * finite.
 */

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.BooleanSupplier;

public final class LazyRandomTree {

    private LazyRandomTree() {
    }

    /**
     * A node that knows only its remaining height and creates its children the first time they are accessed.
     * Nothing below a node exists until someone walks there, which is what lets generate() return in O(1)
     * regardless of how large the tree is going to be.
     */
    public static final class LazyNode {

        private static long created = 0;    // how many nodes have actually been materialized

        private final int height;
        private LazyNode left;
        private LazyNode right;

        public LazyNode(int height) {
            created++;
            this.height = height;
        }

        /** Number of nodes materialized so far (the Python class attribute {@code LazyNode.created}). */
        public static long created() {
            return created;
        }

        public static void resetCreated() {
            created = 0;
        }

        public int height() {
            return height;
        }

        /** The left child (created and cached on first access), or null for a height-0 leaf. */
        public LazyNode left() {
            if (height > 0 && left == null) {
                left = new LazyNode(height - 1);
            }
            return left;
        }

        /** The right child (created and cached on first access), or null for a height-0 leaf. */
        public LazyNode right() {
            if (height > 0 && right == null) {
                right = new LazyNode(height - 1);
            }
            return right;
        }
    }

    /**
     * Chooses the tree's height by counting consecutive heads from a fair coin, then returns only the root; the
     * tree is a complete binary tree of that height whose nodes are built on demand.
     *
     * <p>Every outcome is a finite integer height, so every tree returned is finite (size 2^(height + 1) - 1),
     * yet no height is impossible, so the size is unbounded. The number of coin flips is geometric, so the
     * expected setup cost is O(1) and independent of the tree's size.
     *
     * <p>Note: the <em>expected</em> size of the tree is infinite (a heavy tail), so fully traversing a tree from
     * the default coin is not safe in general; tests inject a seeded coin.
     *
     * <p>{@code coin} is a zero-argument supplier returning true for heads.
     *
     * <p>Time Complexity: O(1) expected, independent of the tree's size
     * <p>Space Complexity: O(1) until nodes are accessed
     */
    public static LazyNode generate(BooleanSupplier coin) {
        int height = 0;
        while (coin.getAsBoolean()) {
            height++;
        }
        return new LazyNode(height);
    }

    /** generate() with the default fair coin. */
    public static LazyNode generate() {
        return generate(() -> ThreadLocalRandom.current().nextDouble() < 0.5);
    }

    /**
     * Counts the nodes of a (small enough) tree with an explicit stack, materializing them as it goes.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h)
     */
    public static long countNodes(LazyNode root) {
        long count = 0;
        Deque<LazyNode> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            LazyNode node = stack.pop();
            count++;
            LazyNode left = node.left();
            if (left != null) {
                stack.push(left);
            }
            LazyNode right = node.right();
            if (right != null) {
                stack.push(right);
            }
        }
        return count;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** A scripted coin; like Python's next(iterator) it fails once the flips run out. */
    private static BooleanSupplier coinFrom(boolean... flips) {
        int[] position = {0};
        return () -> {
            if (position[0] >= flips.length) {
                throw new NoSuchElementException("coin script exhausted");
            }
            return flips[position[0]++];
        };
    }

    public static void main(String[] args) {
        // Height 3: three heads, then a tail.
        LazyNode.resetCreated();
        LazyNode root = generate(coinFrom(true, true, true, false));
        check(1, LazyNode.created() == 1,
                "generate() materializes only the root | Expected: 1, Got: " + LazyNode.created());

        LazyNode left = root.left();
        LazyNode sameAgain = root.left();
        check(2, LazyNode.created() == 2 && left == sameAgain,
                "children appear on first access and are cached | Expected: created=2, Got: " + LazyNode.created());

        long total = countNodes(root);
        check(3, total == 15 && LazyNode.created() == 15,
                "full traversal of a height-3 tree | Expected: 15 nodes, Got: " + total + " (created "
                        + LazyNode.created() + ")");

        LazyNode.resetCreated();
        LazyNode leaf = generate(coinFrom(false));
        check(4, leaf.left() == null && leaf.right() == null && countNodes(leaf) == 1,
                "height 0 gives a single leaf");

        // Arbitrarily large: 1000 heads in a row still returns instantly with one node, and the tree is exactly
        // 1000 levels deep when walked.
        LazyNode.resetCreated();
        boolean[] flips = new boolean[1001];
        java.util.Arrays.fill(flips, 0, 1000, true);
        LazyNode deep = generate(coinFrom(flips));
        long createdAtStart = LazyNode.created();
        int depth = 0;
        LazyNode node = deep;
        while (node.left() != null) {
            node = node.left();
            depth++;
        }
        check(5, createdAtStart == 1 && depth == 1000 && LazyNode.created() == 1001,
                "height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start=" + createdAtStart
                        + ", depth=" + depth);

        // Live generator path with a seeded coin (deterministic, bounded): every tree must be finite and complete,
        // i.e. size + 1 is a power of two.
        Random rng = new Random(7);
        boolean allComplete = true;
        java.util.TreeSet<Long> sizes = new java.util.TreeSet<>();
        for (int i = 0; i < 50; i++) {
            long size = countNodes(generate(() -> rng.nextDouble() < 0.5));
            sizes.add(size);
            allComplete &= ((size + 1) & size) == 0;
        }
        check(6, allComplete, "50 seeded trees are all finite complete trees | sizes: " + sizes);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
