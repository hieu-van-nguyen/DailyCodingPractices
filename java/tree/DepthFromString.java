/*
 * This problem was asked by LinkedIn.
 *
 * You are given a binary tree in a peculiar string representation. Each node is
 * written in the form (lr), where l corresponds to the left child and r
 * corresponds to the right child.
 *
 * If either l or r is null, it will be represented as a zero. Otherwise, it will
 * be represented by a new (lr) pair.
 *
 * Here are a few examples:
 *
 * A root node with no children: (00)
 * A root node with two children: ((00)(00))
 * An unbalanced tree with three consecutive left children: ((((00)0)0)0)
 * Given this representation, determine the depth of the tree.
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.TreeSet;

public final class DepthFromString {

    private DepthFromString() {
    }

    /**
     * Depth is the number of nodes on the longest root-to-leaf path, which in this notation is the deepest
     * nesting of parentheses: "(00)" is 1, "((00)(00))" is 2 and "((((00)0)0)0)" is 4. The lone string "0" is an
     * empty tree with depth 0.
     *
     * <p>One left-to-right pass with an explicit stack (no recursion, so a tree 100000 levels deep is fine). The
     * stack holds, for every node still open, how many of its two children have been completed:
     * <ul>
     * <li>'(' opens a node (its parent must not already have two children);</li>
     * <li>'0' completes a null child of the open node;</li>
     * <li>')' closes the node, which must have exactly two children, and completes it as a child of its
     * parent.</li>
     * </ul>
     * The deepest the stack ever gets is the depth. Anything else (null or empty text, wrong characters, a node
     * with fewer or more than two children, unbalanced brackets, text after the root) throws
     * {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(depth)
     */
    public static int treeDepth(String text) {
        if (text == null || text.isEmpty()) {
            throw new IllegalArgumentException("expected a non-empty string");
        }
        if (text.equals("0")) {
            return 0;
        }
        int[] openNodes = new int[16];       // children completed so far, per open node
        int size = 0;
        int depth = 0;
        boolean rootClosed = false;
        for (int position = 0; position < text.length(); position++) {
            char ch = text.charAt(position);
            if (rootClosed) {
                throw new IllegalArgumentException("unexpected text after the root at position " + position);
            }
            if (ch == '(') {
                if (size > 0 && openNodes[size - 1] >= 2) {
                    throw new IllegalArgumentException("a node has more than two children at position " + position);
                }
                if (size == openNodes.length) {
                    openNodes = java.util.Arrays.copyOf(openNodes, size * 2);
                }
                openNodes[size++] = 0;
                depth = Math.max(depth, size);
            } else if (ch == '0') {
                if (size == 0 || openNodes[size - 1] >= 2) {
                    throw new IllegalArgumentException("misplaced null child at position " + position);
                }
                openNodes[size - 1]++;
            } else if (ch == ')') {
                if (size == 0 || openNodes[size - 1] != 2) {
                    throw new IllegalArgumentException("a node must have exactly two children at position " + position);
                }
                size--;
                if (size > 0) {
                    openNodes[size - 1]++;
                } else {
                    rootClosed = true;
                }
            } else {
                throw new IllegalArgumentException("unexpected character '" + ch + "' at position " + position);
            }
        }
        if (!rootClosed) {
            throw new IllegalArgumentException("unbalanced parentheses");
        }
        return depth;
    }

    /** Independent oracle: recursive-descent parser that returns the depth of the subtree it reads. */
    public static int treeDepthRecursive(String text) {
        int[] position = {0};
        int depth = parseChild(text, position);
        if (position[0] != text.length()) {
            throw new IllegalArgumentException("trailing text");
        }
        return depth;
    }

    private static int parseChild(String text, int[] position) {
        if (position[0] >= text.length()) {
            throw new IllegalArgumentException("unexpected end");
        }
        if (text.charAt(position[0]) == '0') {
            position[0]++;
            return 0;
        }
        if (text.charAt(position[0]) != '(') {
            throw new IllegalArgumentException("unexpected character");
        }
        position[0]++;
        int left = parseChild(text, position);
        int right = parseChild(text, position);
        if (position[0] >= text.length() || text.charAt(position[0]) != ')') {
            throw new IllegalArgumentException("expected )");
        }
        position[0]++;
        return 1 + Math.max(left, right);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Tree used by the random tests: null is an empty subtree. */
    private static final class T {
        final T left;
        final T right;

        T(T left, T right) {
            this.left = left;
            this.right = right;
        }
    }

    private static T randomTree(Random rng, int budget) {
        if (budget == 0 || rng.nextDouble() < 0.25) {
            return null;
        }
        if (rng.nextDouble() < 0.85) {
            T left = randomTree(rng, budget - 1);
            T right = randomTree(rng, budget - 1);
            return new T(left, right);
        }
        return new T(null, null);
    }

    private static String write(T node) {
        return node == null ? "0" : "(" + write(node.left) + write(node.right) + ")";
    }

    private static int trueDepth(T node) {
        return node == null ? 0 : 1 + Math.max(trueDepth(node.left), trueDepth(node.right));
    }

    private static int depthOrError(String text, boolean recursive) {
        try {
            return recursive ? treeDepthRecursive(text) : treeDepth(text);
        } catch (IllegalArgumentException e) {
            return -1;
        }
    }

    public static void main(String[] args) {
        String[] texts = {"(00)", "((00)(00))", "((((00)0)0)0)", "0", "(0(00))", "((00)0)", "(((00)0)(0(00)))",
            "((0(00))((00)0))"};
        int[] expecteds = {1, 2, 4, 0, 2, 2, 3, 3};
        int number = 0;
        for (int i = 0; i < texts.length; i++) {
            number++;
            int result = treeDepth(texts[i]);
            check(number, result == expecteds[i] && expecteds[i] == treeDepthRecursive(texts[i]),
                    texts[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        String[] malformed = {"", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)", "00", "(0 0)",
            "(a0)", "(0(00)0)", "((00)(00)(00))", ")(", "(()0)", "(00)0", "()"};
        number++;
        List<String> accepted = new ArrayList<>();
        for (String text : malformed) {
            try {
                treeDepth(text);
                accepted.add(text);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, accepted.isEmpty(), malformed.length + " malformed strings all throw IllegalArgumentException | Accepted: "
                + accepted);

        // Python also feeds ints and lists; Java's type system rules those out, so null is the nearest case.
        number++;
        boolean nullRejected = false;
        try {
            treeDepth(null);
        } catch (IllegalArgumentException e) {
            nullRejected = true;
        }
        check(number, nullRejected, "null input throws IllegalArgumentException");

        number++;
        Random rng = new Random(161);
        List<String> bad = new ArrayList<>();
        TreeSet<Integer> depths = new TreeSet<>();
        for (int round = 0; round < 1500; round++) {
            T tree = randomTree(rng, rng.nextInt(8));
            String text = write(tree);
            depths.add(trueDepth(tree));
            if (treeDepth(text) != trueDepth(tree) || treeDepthRecursive(text) != trueDepth(tree)) {
                bad.add(text);
            }
        }
        check(number, bad.isEmpty() && depths.size() >= 6,
                "1500 seeded random trees: depth equals the structural depth (depths seen: " + depths + ") | Bad: "
                        + bad.subList(0, Math.min(2, bad.size())));

        number++;
        bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            String text = write(randomTree(rng, 1 + rng.nextInt(6)));
            char[] mutated = text.toCharArray();
            int index = rng.nextInt(mutated.length);
            mutated[index] = "()0".charAt(rng.nextInt(3));
            String corrupted = new String(mutated);
            if (depthOrError(corrupted, false) != depthOrError(corrupted, true)) {
                bad.add(corrupted);
            }
        }
        check(number, bad.isEmpty(), "1500 randomly corrupted strings: the stack parser and the recursive parser agree "
                + "on validity and depth | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        int n = 100_000;
        StringBuilder deep = new StringBuilder();
        deep.append("(".repeat(n)).append("00)").append("0)".repeat(n - 1));
        int deepResult = treeDepth(deep.toString());
        check(number, deepResult == n, "a left-leaning tree " + n + " levels deep (no recursion limit) | Got: " + deepResult);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
