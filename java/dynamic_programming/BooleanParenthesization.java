/*
 * This problem was asked by Quantcast.
 *
 * You are presented with an array representing a Boolean expression. The
 * elements are of two kinds:
 *
 * T and F, representing the values True and False.
 * &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
 * Determine the number of ways to group the array elements using parentheses
 * so that the entire expression evaluates to True.
 *
 * For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
 * there are two acceptable groupings: (F | T) & T and F | (T & T)
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class BooleanParenthesization {

    private BooleanParenthesization() {
    }

    /** Validates the token array and returns {operands, operators}. */
    private static String[][] split(String[] tokens) {
        if (tokens.length % 2 == 0) {
            throw new IllegalArgumentException("expected operands T/F alternating with operators &, |, ^");
        }
        int operandCount = tokens.length / 2 + 1;
        String[] operands = new String[operandCount];
        String[] operators = new String[operandCount - 1];
        for (int i = 0; i < tokens.length; i++) {
            String t = tokens[i];
            if (i % 2 == 0) {
                if (!"T".equals(t) && !"F".equals(t)) {
                    throw new IllegalArgumentException("expected operands T/F alternating with operators &, |, ^");
                }
                operands[i / 2] = t;
            } else {
                if (!"&".equals(t) && !"|".equals(t) && !"^".equals(t)) {
                    throw new IllegalArgumentException("expected operands T/F alternating with operators &, |, ^");
                }
                operators[i / 2] = t;
            }
        }
        return new String[][]{operands, operators};
    }

    /**
     * Interval DP. For the operands i..j (a contiguous part of the expression) let true[i][j] and false[i][j] be
     * the number of ways to parenthesise just that part so it evaluates to True / to False. The LAST operator
     * applied in any grouping of i..j is some operator k splitting it into i..k and k+1..j, each grouped
     * independently. With (lt, lf) and (rt, rf) the counts of the two halves and
     * total = (lt + lf) * (rt + rf) the number of combined groupings:
     * <ul>
     * <li>{@code &} is True when both sides are True: lt * rt</li>
     * <li>{@code |} is True unless both are False: total - lf * rf</li>
     * <li>{@code ^} is True when exactly one side is True: lt * rf + lf * rt</li>
     * </ul>
     * and the rest of total evaluate to False. A single operand has exactly one way: T counts as (1 true,
     * 0 false) and F as (0, 1).
     *
     * <p>{@code tokens} is an array like {"F", "|", "T", "&", "T"} of operands and operators alternating,
     * starting and ending with an operand (otherwise {@link IllegalArgumentException}; so an empty array is also
     * an error). Counts can be huge (the number of groupings is a Catalan number), so they are BigInteger.
     *
     * <p>Time Complexity: O(n^3), n = number of operands
     * <p>Space Complexity: O(n^2)
     */
    public static BigInteger countTrueGroupings(String[] tokens) {
        String[][] parts = split(tokens);
        String[] operands = parts[0];
        String[] operators = parts[1];
        int n = operands.length;
        BigInteger[][] trueWays = new BigInteger[n][n];
        BigInteger[][] falseWays = new BigInteger[n][n];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                trueWays[i][j] = BigInteger.ZERO;
                falseWays[i][j] = BigInteger.ZERO;
            }
            boolean isTrue = operands[i].equals("T");
            trueWays[i][i] = isTrue ? BigInteger.ONE : BigInteger.ZERO;
            falseWays[i][i] = isTrue ? BigInteger.ZERO : BigInteger.ONE;
        }

        for (int length = 2; length <= n; length++) {
            for (int i = 0; i + length - 1 < n; i++) {
                int j = i + length - 1;
                for (int k = i; k < j; k++) {
                    BigInteger lt = trueWays[i][k];
                    BigInteger lf = falseWays[i][k];
                    BigInteger rt = trueWays[k + 1][j];
                    BigInteger rf = falseWays[k + 1][j];
                    BigInteger total = lt.add(lf).multiply(rt.add(rf));
                    String operator = operators[k];
                    BigInteger waysTrue;
                    if (operator.equals("&")) {
                        waysTrue = lt.multiply(rt);
                    } else if (operator.equals("|")) {
                        waysTrue = total.subtract(lf.multiply(rf));
                    } else {
                        waysTrue = lt.multiply(rf).add(lf.multiply(rt));
                    }
                    trueWays[i][j] = trueWays[i][j].add(waysTrue);
                    falseWays[i][j] = falseWays[i][j].add(total.subtract(waysTrue));
                }
            }
        }
        return trueWays[0][n - 1];
    }

    /**
     * Independent oracle: literally build every grouping, evaluate it with Java's own boolean operators, and
     * return the list of results (one entry per grouping, so its length is a Catalan number).
     */
    public static List<Boolean> valuesOfAllGroupings(String[] tokens) {
        String[][] parts = split(tokens);
        String[] operators = parts[1];
        boolean[] values = new boolean[parts[0].length];
        for (int i = 0; i < values.length; i++) {
            values[i] = parts[0][i].equals("T");
        }
        return evaluate(values, operators, 0, values.length - 1);
    }

    private static List<Boolean> evaluate(boolean[] values, String[] operators, int i, int j) {
        List<Boolean> results = new ArrayList<>();
        if (i == j) {
            results.add(values[i]);
            return results;
        }
        for (int k = i; k < j; k++) {
            List<Boolean> lefts = evaluate(values, operators, i, k);
            List<Boolean> rights = evaluate(values, operators, k + 1, j);
            for (boolean left : lefts) {
                for (boolean right : rights) {
                    String operator = operators[k];
                    results.add(operator.equals("&") ? (left & right) : operator.equals("|") ? (left | right) : (left ^ right));
                }
            }
        }
        return results;
    }

    private static long countTrue(List<Boolean> values) {
        long count = 0;
        for (boolean v : values) {
            if (v) {
                count++;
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

    private static BigInteger big(long v) {
        return BigInteger.valueOf(v);
    }

    public static void main(String[] args) {
        BigInteger result = countTrueGroupings(new String[]{"F", "|", "T", "&", "T"});
        check(1, result.equals(big(2)),
                "prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: " + result);

        check(2, countTrueGroupings(new String[]{"T"}).equals(big(1)) && countTrueGroupings(new String[]{"F"}).equals(big(0)),
                "a single operand");

        String[][] testTokens = {
            {"T", "&", "F"},
            {"T", "|", "F"},
            {"T", "^", "T"},
            {"T", "^", "F"},
            {"T", "^", "T", "^", "T"},
            {"F", "^", "F", "^", "F"},
            {"T", "|", "T", "|", "T"},
            {"F", "&", "T", "^", "T"},
        };
        long[] testExpected = {0, 1, 0, 1, 2, 0, 2, 1};
        int testNumber = 2;
        for (int c = 0; c < testTokens.length; c++) {
            testNumber++;
            BigInteger got = countTrueGroupings(testTokens[c]);
            long oracle = countTrue(valuesOfAllGroupings(testTokens[c]));
            check(testNumber, got.equals(big(testExpected[c])) && oracle == testExpected[c],
                    String.join(" ", testTokens[c]) + " | Expected: " + testExpected[c] + ", Got: " + got
                            + ", enumeration: " + oracle);
        }

        testNumber++;
        String[][] malformed = {
            {}, {"T", "&"}, {"&", "T"}, {"T", "T"}, {"T", "+", "F"}, {"T", "&", "X"}, {"T", "&", "F", "|"},
            {null}, {"T", null, "F"},
        };
        List<String> accepted = new ArrayList<>();
        for (String[] bad : malformed) {
            try {
                countTrueGroupings(bad);
                accepted.add(java.util.Arrays.toString(bad));
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(), "malformed expressions raise IllegalArgumentException | Accepted: " + accepted);

        testNumber++;
        Random rng = new Random(123);
        int badCount = 0;
        for (int round = 0; round < 600; round++) {
            int operandCount = 1 + rng.nextInt(8);
            String[] tokens = new String[2 * operandCount - 1];
            tokens[0] = rng.nextBoolean() ? "T" : "F";
            for (int i = 1; i < operandCount; i++) {
                tokens[2 * i - 1] = String.valueOf("&|^".charAt(rng.nextInt(3)));
                tokens[2 * i] = rng.nextBoolean() ? "T" : "F";
            }
            if (!countTrueGroupings(tokens).equals(big(countTrue(valuesOfAllGroupings(tokens))))) {
                badCount++;
            }
        }
        check(testNumber, badCount == 0,
                "600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: " + badCount);

        testNumber++;
        long catalan5 = 42;                         // C(10, 5) / 6
        String[] sixOperands = {"T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T"};
        long trueWays = countTrueGroupings(sixOperands).longValueExact();
        long allGroupings = valuesOfAllGroupings(sixOperands).size();
        long falseWays = allGroupings - trueWays;
        check(testNumber, trueWays + falseWays == catalan5 && allGroupings == catalan5,
                "a 6-operand expression has Catalan(5) = " + catalan5 + " groupings in total, split into " + trueWays
                        + " true and " + falseWays + " false");

        testNumber++;
        String[] longExpression = new String[81];
        longExpression[0] = "T";
        for (int i = 0; i < 40; i++) {
            longExpression[1 + 2 * i] = "^";
            longExpression[2 + 2 * i] = "T";
        }
        BigInteger longCount = countTrueGroupings(longExpression);
        check(testNumber, longCount.compareTo(BigInteger.TEN.pow(20)) > 0,
                "41 operands: the count is an exact big integer (" + longCount + ")");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
