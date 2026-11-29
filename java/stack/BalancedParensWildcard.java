/*
 * This problem was asked by Microsoft.
 *
 * You're given a string consisting solely of (, ), and *. * can represent
 * either a (, ), or an empty string. Determine whether the parentheses are
 * balanced.
 *
 * For example, (()* and (*) are balanced. )*( is not balanced
 *
 * (See BalancedBrackets.java for the plain version with no wildcard and
 * several bracket types.)
 */

public final class BalancedParensWildcard {

    private BalancedParensWildcard() {
    }

    /**
     * Track the <em>range</em> of possible open-parenthesis counts after each character, as [low, high]:
     * <ul>
     * <li>'(' : both bounds +1</li>
     * <li>')' : both bounds -1</li>
     * <li>'*' : low -1 (acts as ')'), high +1 (acts as '(')</li>
     * </ul>
     * {@code high} is the most opens we could have; if it ever goes negative, even treating every '*' as '('
     * there are too many ')', so fail. {@code low} is clamped at 0 since a negative count means "treat that '*'
     * as empty instead". At the end, 0 must be reachable, i.e. low == 0. As in the Python version, any character
     * other than '(' and ')' is treated like '*'.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isBalanced(String s) {
        int low = 0;
        int high = 0;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '(') {
                low++;
                high++;
            } else if (ch == ')') {
                low--;
                high--;
            } else {
                low--;
                high++;
            }
            if (high < 0) {
                return false;
            }
            low = Math.max(low, 0);
        }
        return low == 0;
    }

    /** Independent oracle (exponential): try every way of turning each '*' into '(', ')' or nothing. */
    public static boolean isBalancedByBruteForce(String s) {
        return tryFrom(s, 0, 0);
    }

    private static boolean tryFrom(String s, int index, int open) {
        if (open < 0) {
            return false;
        }
        if (index == s.length()) {
            return open == 0;
        }
        char ch = s.charAt(index);
        if (ch == '(') {
            return tryFrom(s, index + 1, open + 1);
        }
        if (ch == ')') {
            return tryFrom(s, index + 1, open - 1);
        }
        return tryFrom(s, index + 1, open + 1) || tryFrom(s, index + 1, open - 1) || tryFrom(s, index + 1, open);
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
        String[] inputs = {
            "(()*", "(*)", ")*(", "", "*", "***",
            "(((***",      // each of the 3 stars acts as ')'
            "(((**",       // 3 opens but only 2 stars to close them
            "(", ")", "(*", "*)", "(*))", "(()",
            "())*",        // the stars come too late to help the early ')'
            "*(",          // a star before '(' can't close it
        };
        boolean[] expected = {true, true, false, true, true, true, true, false, false, false, true, true, true, false,
            false, false};
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            boolean result = isBalanced(inputs[i]);
            check(number, result == expected[i], "s=\"" + inputs[i] + "\" | Expected: " + expected[i] + ", Got: "
                    + result);
        }

        // Extra Java-side check: the range algorithm agrees with the exhaustive oracle on every string up to length 8.
        number++;
        char[] alphabet = {'(', ')', '*'};
        int mismatches = 0;
        int checked = 0;
        for (int length = 0; length <= 8; length++) {
            int total = (int) Math.pow(3, length);
            for (int code = 0; code < total; code++) {
                StringBuilder sb = new StringBuilder();
                int rest = code;
                for (int i = 0; i < length; i++) {
                    sb.append(alphabet[rest % 3]);
                    rest /= 3;
                }
                String s = sb.toString();
                checked++;
                if (isBalanced(s) != isBalancedByBruteForce(s)) {
                    mismatches++;
                }
            }
        }
        check(number, mismatches == 0, checked + " strings of '(', ')' and '*' (every one up to length 8) match "
                + "the exhaustive oracle | Mismatches: " + mismatches);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
