/*
 * This problem was asked by Jane Street.
 *
 * Given an arithmetic expression in Reverse Polish Notation, write a
 * program to evaluate it.
 *
 * The expression is given as a list of numbers and operands. For example:
 * [5, 3, '+'] should return 5 + 3 = 8.
 *
 * For example, [15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-']
 * should return 5, since it is equivalent to
 * ((15 / (7 - (1 + 1))) * 3) - (2 + (1 + 1)) = 5.
 *
 * You can assume the given expression is always valid.
 */

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;
import java.util.NoSuchElementException;

public final class ReversePolishNotation {

    private ReversePolishNotation() {
    }

    /**
     * Scan left to right with a stack: a number ({@link Number}) is pushed; an operator (one of the Strings
     * "+", "-", "*", "/") pops the top two values (the right operand first, then the left), applies itself, and
     * pushes the result. The single value left at the end is the answer. All arithmetic is done in
     * {@code double}, and division is true division, so 7 2 / gives 3.5 (Python's ints and floats collapse to
     * one numeric type; 5.0 equals 5).
     *
     * <p>The expression is assumed valid, as in the prompt; malformed input fails with
     * {@link NoSuchElementException} (operator without two operands, empty expression) or
     * {@link IllegalArgumentException} (a token that is neither a Number nor an operator). Dividing by zero
     * throws {@link ArithmeticException}, like Python's ZeroDivisionError. The token array is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static double evaluateRpn(Object[] tokens) {
        Deque<Double> stack = new ArrayDeque<>();
        for (Object token : tokens) {
            if (token instanceof Number) {
                stack.push(((Number) token).doubleValue());
            } else if ("+".equals(token) || "-".equals(token) || "*".equals(token) || "/".equals(token)) {
                double right = stack.pop();
                double left = stack.pop();
                stack.push(apply((String) token, left, right));
            } else {
                throw new IllegalArgumentException("unexpected token " + token);
            }
        }
        if (stack.isEmpty()) {
            throw new NoSuchElementException("empty expression");
        }
        return stack.getLast();
    }

    private static double apply(String operator, double left, double right) {
        switch (operator) {
            case "+":
                return left + right;
            case "-":
                return left - right;
            case "*":
                return left * right;
            default:
                if (right == 0) {
                    throw new ArithmeticException("division by zero");
                }
                return left / right;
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
        Object[][] tokenLists = {
            {5, 3, "+"},
            {15, 7, 1, 1, "+", "-", "/", 3, "*", 2, 1, 1, "+", "+", "-"},
            {42},
            {2, 3, "-"},                  // operand order matters for '-'
            {8, 2, "/"},                  // ... and for '/'
            {7, 2, "/"},
            {3, 4, "*", 5, "+"},
            {5, 1, 2, "+", 4, "*", "+", 3, "-"},
            {-3, 2, "*"},                 // negative numbers
            {1.5, 2, "*"},                // float operands
        };
        double[] expecteds = {8, 5, 42, -1, 4, 3.5, 17, 14, -6, 3.0};

        for (int i = 0; i < tokenLists.length; i++) {
            Object[] tokens = tokenLists[i];
            Object[] snapshot = tokens.clone();
            double result = evaluateRpn(tokens);
            boolean ok = result == expecteds[i] && Arrays.equals(tokens, snapshot);
            check(i + 1, ok, Arrays.toString(tokens) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
