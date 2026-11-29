/*
 * This problem was asked by Google.
 *
 * Given a string of parentheses, write a function to compute the minimum
 * number of parentheses to be removed to make the string valid (i.e. each
 * open parenthesis is eventually closed).
 *
 * For example, given the string "()())()", you should return 1. Given the
 * string ")(", you should return 2, since we must remove all of them.
 */

import java.util.ArrayDeque;
import java.util.Deque;

public final class MinParensToRemove {

    private MinParensToRemove() {
    }

    /**
     * A stack tracks unmatched '(' characters. Every ')' either matches the most recent unmatched '(' (pop it) or
     * is itself unmatched (no '(' to pair with, so it must be removed). Whatever '(' remains on the stack at the
     * end never found a match either and must also be removed. The total removal count is the unmatched ')' seen
     * plus whatever is left on the stack. Characters other than parentheses are ignored.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int minRemovalsToValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        int unmatchedClose = 0;

        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '(') {
                stack.push(c);
            } else if (c == ')') {
                if (!stack.isEmpty()) {
                    stack.pop();
                } else {
                    unmatchedClose++;
                }
            }
        }

        return unmatchedClose + stack.size();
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
        String[] inputs = {"()())()", ")(", "", "()", "(((", ")))", "()()()"};
        int[] expecteds = {1, 2, 0, 0, 3, 3, 0};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int result = minRemovalsToValid(inputs[i]);
            check(number, result == expecteds[i], "s=\"" + inputs[i] + "\" | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        int ignored = minRemovalsToValid("a(b)c)d(");
        check(number, ignored == 2, "non-parenthesis characters are ignored | Expected: 2, Got: " + ignored);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
