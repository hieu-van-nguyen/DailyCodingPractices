/*
 * This problem was asked by Facebook.
 *
 * Given a string of round, curly, and square open and closing brackets,
 * return whether the brackets are balanced (well-formed).
 *
 * For example, given the string "([])[]({})", you should return true.
 *
 * Given the string "([)]" or "((()", you should return false.
 */

import java.util.ArrayDeque;
import java.util.Deque;

public final class BalancedBrackets {

    private BalancedBrackets() {
    }

    /**
     * Push every opening bracket. On a closing bracket, it must match the bracket on top of the stack (LIFO
     * order); any mismatch, or a closing bracket with nothing left to match, means the string is invalid.
     * Leftover openers at the end also mean the string is invalid. Any other character is ignored.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static boolean isBalanced(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            char opener = switch (c) {
                case ')' -> '(';
                case ']' -> '[';
                case '}' -> '{';
                default -> 0;
            };
            if (c == '(' || c == '[' || c == '{') {
                stack.push(c);
            } else if (opener != 0) {
                if (stack.isEmpty() || stack.pop() != opener) {
                    return false;
                }
            }
        }
        return stack.isEmpty();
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
        String[] inputs = {"([])[]({})", "([)]", "((()", "", "()", "(]", "([{}])", ")(", "(((())))"};
        boolean[] expected = {true, false, false, true, true, false, true, false, true};
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            boolean result = isBalanced(inputs[i]);
            check(number, result == expected[i], "Input: \"" + inputs[i] + "\" | Expected: " + expected[i] + ", Got: "
                    + result);
        }

        // Extra Java-side checks: other characters are ignored, and very deep nesting works (the stack is iterative).
        number++;
        check(number, isBalanced("a(b[c]{d}e)f") && !isBalanced("a(b]c") && isBalanced("no brackets at all"),
                "characters other than brackets are ignored");

        number++;
        int depth = 500_000;
        String deep = "([{".repeat(depth) + "}])".repeat(depth);
        check(number, isBalanced(deep) && !isBalanced(deep + ")"), (3 * depth) + " nested brackets without recursion");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
