/*
 * This problem was asked by Facebook.
 *
 * Given a string of parentheses, find the balanced string that can be
 * produced from it using the minimum number of insertions and deletions.
 * If there are multiple solutions, return any of them.
 *
 * For example, given "(()", you could return "(())". Given "))()(", you
 * could return "()()()()"
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class MinEditsBalancedParens {

    private MinEditsBalancedParens() {
    }

    /**
     * Scan left to right counting currently unmatched '('. A ')' with nothing to close is a dead end that must be
     * fixed by either deleting it or inserting a '(' before it; a '(' still open at the end must be fixed by
     * deleting it or inserting a ')'. Either way each unmatched character costs exactly one edit, so the minimum
     * number of edits is (unmatched ')') + (unmatched '('), and no edit sequence can do better because every
     * unmatched character needs at least one.
     *
     * <p>This returns the insertion-only repair, which is what the prompt's examples show ("(()" -> "(())",
     * "))()(" -> "()()()()"): insert '(' before each unmatched ')', append ')' for each unmatched '('. (The
     * deletion-only repair, dropping those characters, uses the same number of edits; see
     * {@code MinParensToRemove.java} for that variant.) Any other character throws
     * {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String balanceParentheses(String s) {
        StringBuilder result = new StringBuilder();
        int openCount = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '(') {
                openCount++;
            } else if (c == ')') {
                if (openCount == 0) {
                    result.append('(');
                } else {
                    openCount--;
                }
            } else {
                throw new IllegalArgumentException("unexpected character '" + c + "'");
            }
            result.append(c);
        }
        result.append(")".repeat(openCount));
        return result.toString();
    }

    /** Minimum insertions plus deletions needed to balance s (without building the string). */
    public static int minEdits(String s) {
        int openCount = 0;
        int unmatchedClose = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '(') {
                openCount++;
            } else if (c == ')') {
                if (openCount > 0) {
                    openCount--;
                } else {
                    unmatchedClose++;
                }
            } else {
                throw new IllegalArgumentException("unexpected character '" + c + "'");
            }
        }
        return unmatchedClose + openCount;
    }

    public static boolean isBalanced(String s) {
        int depth = 0;
        for (int i = 0; i < s.length(); i++) {
            depth += s.charAt(i) == '(' ? 1 : -1;
            if (depth < 0) {
                return false;
            }
        }
        return depth == 0;
    }

    /**
     * Independent oracle: the insert+delete distance from s to a target t is len(s) + len(t) - 2 * LCS(s, t).
     * Take the minimum over every balanced t up to twice the length of s (more edits than that is never needed).
     */
    public static int minEditsBruteForce(String s) {
        int best = Integer.MAX_VALUE;
        for (int length = 0; length <= 2 * s.length(); length += 2) {
            List<String> targets = new ArrayList<>();
            if (length == 0) {
                targets.add("");
            } else {
                build("", 0, 0, length / 2, targets);
            }
            for (String t : targets) {
                best = Math.min(best, s.length() + t.length() - 2 * lcs(s, t));
            }
        }
        return best;
    }

    private static void build(String prefix, int opened, int closed, int half, List<String> out) {
        if (opened == half && closed == half) {
            out.add(prefix);
            return;
        }
        if (opened < half) {
            build(prefix + "(", opened + 1, closed, half, out);
        }
        if (closed < opened) {
            build(prefix + ")", opened, closed + 1, half, out);
        }
    }

    private static int lcs(String a, String b) {
        int[][] table = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i < a.length(); i++) {
            for (int j = 0; j < b.length(); j++) {
                table[i + 1][j + 1] = a.charAt(i) == b.charAt(j)
                        ? table[i][j] + 1
                        : Math.max(table[i][j + 1], table[i + 1][j]);
            }
        }
        return table[a.length()][b.length()];
    }

    public static boolean isSubsequence(String small, String big) {
        int j = 0;
        for (int i = 0; i < big.length() && j < small.length(); i++) {
            if (big.charAt(i) == small.charAt(j)) {
                j++;
            }
        }
        return j == small.length();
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
        String result = balanceParentheses("(()");
        check(1, result.equals("(())"), "prompt example | Expected: (()), Got: " + result);

        result = balanceParentheses("))()(");
        check(2, result.equals("()()()()"), "prompt example | Expected: ()()()(), Got: " + result);

        check(3, balanceParentheses("").isEmpty(), "empty string");
        check(4, balanceParentheses("()()").equals("()()"), "already balanced is unchanged");
        check(5, balanceParentheses(")(").equals("()()"),
                "wrong order needs two insertions | Got: " + balanceParentheses(")("));

        boolean ok = minEdits("(()") == 1 && minEdits("))()(") == 3 && minEdits("((((") == 4 && minEdits("))))") == 4;
        check(6, ok, "edit counts: 1, 3, 4, 4");

        try {
            balanceParentheses("(a)");
            check(7, false, "invalid character | Expected: IllegalArgumentException, Got: no exception");
        } catch (IllegalArgumentException e) {
            check(7, true, "invalid character raises IllegalArgumentException");
        }

        Random rng = new Random(26);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            StringBuilder sb = new StringBuilder();
            int len = rng.nextInt(7);
            for (int i = 0; i < len; i++) {
                sb.append(rng.nextBoolean() ? '(' : ')');
            }
            String s = sb.toString();
            String t = balanceParentheses(s);
            int edits = t.length() - s.length();
            if (!isBalanced(t) || !isSubsequence(s, t) || edits != minEdits(s) || edits != minEditsBruteForce(s)) {
                bad.add(s + " -> " + t);
            }
        }
        check(8, bad.isEmpty(), "300 seeded random strings: balanced, contains the original, edit count equals the "
                + "exhaustive minimum | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
