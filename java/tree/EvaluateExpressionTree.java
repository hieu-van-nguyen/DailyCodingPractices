/*
 * This problem was asked by Microsoft.
 *
 * Suppose an arithmetic expression is given as a binary tree. Each leaf is
 * an integer and each internal node is one of '+', '-', '*', or '/'.
 *
 * Given the root to such a tree, write a function to evaluate it.
 *
 * For example, given the following tree:
 *
 *     *
 *    / \
 *   +    +
 *  / \  / \
 * 3  2  4  5
 *
 * You should return 45, as it is (3 + 2) * (4 + 5).
 */

import java.util.NoSuchElementException;

public final class EvaluateExpressionTree {

    private EvaluateExpressionTree() {
    }

    /**
     * Tree node. A leaf holds an integer (any {@link Number}); an internal node holds one of the operator
     * strings "+", "-", "*" or "/" and has both children.
     */
    public static final class Node {
        public final Object val;
        public final Node left;
        public final Node right;

        public Node(Object val) {
            this(val, null, null);
        }

        public Node(Object val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /**
     * Post-order recursion: a leaf (no children) evaluates to its own integer value; an internal node evaluates
     * both subtrees first, then applies its operator to the two results.
     *
     * <p>Arithmetic is done in {@code double} (Python's int arithmetic is unbounded and '/' is true division, so
     * 20 / 4 is 5.0); integer results are therefore exact up to 2^53. Division by zero throws
     * {@link ArithmeticException}, an unknown operator throws {@link NoSuchElementException}, and a null root,
     * a node with only one child, or a leaf that is not a number throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h), where h is the tree height
     */
    public static double evaluate(Node root) {
        if (root == null) {
            throw new IllegalArgumentException("missing operand");
        }
        if (root.left == null && root.right == null) {
            if (!(root.val instanceof Number)) {
                throw new IllegalArgumentException("a leaf must hold a number");
            }
            return ((Number) root.val).doubleValue();
        }

        double leftVal = evaluate(root.left);
        double rightVal = evaluate(root.right);
        if (!(root.val instanceof String)) {
            throw new NoSuchElementException("unknown operator: " + root.val);
        }
        switch ((String) root.val) {
            case "+":
                return leftVal + rightVal;
            case "-":
                return leftVal - rightVal;
            case "*":
                return leftVal * rightVal;
            case "/":
                if (rightVal == 0) {
                    throw new ArithmeticException("division by zero");
                }
                return leftVal / rightVal;
            default:
                throw new NoSuchElementException("unknown operator: " + root.val);
        }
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
        //     *
        //    / \
        //   +    +
        //  / \  / \
        // 3  2  4  5
        Node tree = new Node("*", new Node("+", new Node(3), new Node(2)), new Node("+", new Node(4), new Node(5)));

        Node[] roots = {
            tree,
            new Node(7),                                                                  // single leaf
            new Node("-", new Node(10), new Node(3)),
            new Node("/", new Node(20), new Node(4)),
            new Node("+", new Node("*", new Node(2), new Node(3)), new Node(4)),          // (2*3)+4
        };
        double[] expecteds = {45, 7, 7, 5.0, 10};
        int number = 0;
        for (int i = 0; i < roots.length; i++) {
            number++;
            double result = evaluate(roots[i]);
            check(number, result == expecteds[i], "Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        boolean zeroRejected = false;
        try {
            evaluate(new Node("/", new Node(1), new Node(0)));
        } catch (ArithmeticException e) {
            zeroRejected = true;
        }
        check(number, zeroRejected, "division by zero throws ArithmeticException");

        number++;
        boolean unknownRejected = false;
        try {
            evaluate(new Node("%", new Node(1), new Node(2)));
        } catch (NoSuchElementException e) {
            unknownRejected = true;
        }
        check(number, unknownRejected, "an unknown operator throws NoSuchElementException");

        number++;
        boolean malformedRejected = false;
        try {
            evaluate(new Node("+", new Node(1), null));
        } catch (IllegalArgumentException e) {
            malformedRejected = true;
        }
        check(number, malformedRejected, "an operator with a missing operand throws IllegalArgumentException");

        number++;
        // 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
        double fractional = evaluate(new Node("*", new Node("/", new Node(1), new Node(2)), new Node(4)));
        check(number, fractional == 2.0, "division is true division: (1 / 2) * 4 | Expected: 2.0, Got: " + fractional);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
