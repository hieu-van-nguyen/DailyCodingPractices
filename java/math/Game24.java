/*
 * This problem was asked by Twitter.
 *
 * The 24 game is played as follows. You are given a list of four integers,
 * each between 1 and 9, in a fixed order. By placing the operators +, -, *,
 * and / between the numbers, and grouping them with parentheses, determine
 * whether it is possible to reach the value 24.
 *
 * For example, given the input [5, 2, 7, 8], you should return true, since (5
 * * 2 - 7) * 8 = 24.
 *
 * Write a function that plays the 24 game
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Game24 {

    private Game24() {
    }

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms), playing the
     * role of Python's {@code fractions.Fraction}. It has value-based equals/hashCode so it can be a map key.
     */
    public static final class Fraction {
        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
            if (denominator.signum() == 0) {
                throw new ArithmeticException("zero denominator");
            }
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.signum() < 0) {
                n = n.negate();
                d = d.negate();
            }
            BigInteger g = n.gcd(d);
            if (g.signum() != 0 && !g.equals(BigInteger.ONE)) {
                n = n.divide(g);
                d = d.divide(g);
            }
            this.num = n;
            this.den = d;
        }

        public static Fraction of(long value) {
            return new Fraction(BigInteger.valueOf(value), BigInteger.ONE);
        }

        public Fraction plus(Fraction o) {
            return new Fraction(num.multiply(o.den).add(o.num.multiply(den)), den.multiply(o.den));
        }

        public Fraction minus(Fraction o) {
            return new Fraction(num.multiply(o.den).subtract(o.num.multiply(den)), den.multiply(o.den));
        }

        public Fraction times(Fraction o) {
            return new Fraction(num.multiply(o.num), den.multiply(o.den));
        }

        /** Division; a zero divisor throws {@link ArithmeticException}. */
        public Fraction dividedBy(Fraction o) {
            return new Fraction(num.multiply(o.den), den.multiply(o.num));
        }

        public boolean isZero() {
            return num.signum() == 0;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    /**
     * The numbers keep their order, so every expression is a way of cutting the sequence into a left part and a
     * right part, combining each into a value, and applying one operator to the pair: an interval DP. For each run
     * numbers[i..j] collect the SET of values it can produce; the values of a run are {l op r} for every split k,
     * every l in values(i..k), every r in values(k+1..j), and every operator. All arithmetic uses exact Fractions
     * (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division by zero is skipped.
     *
     * <p>Works for any length (not just four) and any target. Returns a fully parenthesised string such as
     * '(((5 * 2) - 7) * 8)' for one solution, or null if impossible. The solution found is the one reached first,
     * not necessarily the simplest.
     *
     * <p>Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
     * <p>Space Complexity: O(number of distinct values)
     */
    public static String solve24(int[] numbers, int target) {
        int n = numbers.length;
        if (n == 0) {
            return null;
        }
        // values[i][j] maps a reachable value to an expression string producing it (insertion-ordered)
        List<List<Map<Fraction, String>>> values = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            List<Map<Fraction, String>> row = new ArrayList<>();
            for (int j = 0; j < n; j++) {
                row.add(null);
            }
            values.add(row);
        }
        for (int i = 0; i < n; i++) {
            Map<Fraction, String> single = new LinkedHashMap<>();
            single.put(Fraction.of(numbers[i]), String.valueOf(numbers[i]));
            values.get(i).set(i, single);
        }
        for (int length = 2; length <= n; length++) {
            for (int i = 0; i + length <= n; i++) {
                int j = i + length - 1;
                Map<Fraction, String> found = new LinkedHashMap<>();
                for (int k = i; k < j; k++) {
                    for (Map.Entry<Fraction, String> left : values.get(i).get(k).entrySet()) {
                        for (Map.Entry<Fraction, String> right : values.get(k + 1).get(j).entrySet()) {
                            Fraction l = left.getKey();
                            Fraction r = right.getKey();
                            found.putIfAbsent(l.plus(r), "(" + left.getValue() + " + " + right.getValue() + ")");
                            found.putIfAbsent(l.minus(r), "(" + left.getValue() + " - " + right.getValue() + ")");
                            found.putIfAbsent(l.times(r), "(" + left.getValue() + " * " + right.getValue() + ")");
                            if (!r.isZero()) {
                                found.putIfAbsent(l.dividedBy(r), "(" + left.getValue() + " / " + right.getValue() + ")");
                            }
                        }
                    }
                }
                values.get(i).set(j, found);
            }
        }
        return values.get(0).get(n - 1).get(Fraction.of(target));
    }

    public static String solve24(int[] numbers) {
        return solve24(numbers, 24);
    }

    /** The yes/no answer the prompt asks for. */
    public static boolean canMake24(int[] numbers) {
        return solve24(numbers) != null;
    }

    /**
     * Independent oracle: repeatedly replace two ADJACENT values by the result of an operation on them (a
     * different search from the interval DP), until one value is left.
     */
    public static boolean canReachByMerging(List<Fraction> values, Fraction target) {
        if (values.size() == 1) {
            return values.get(0).equals(target);
        }
        for (int i = 0; i < values.size() - 1; i++) {
            Fraction a = values.get(i);
            Fraction b = values.get(i + 1);
            List<Fraction> results = new ArrayList<>(List.of(a.plus(b), a.minus(b), a.times(b)));
            if (!b.isZero()) {
                results.add(a.dividedBy(b));
            }
            for (Fraction result : results) {
                List<Fraction> merged = new ArrayList<>(values.subList(0, i));
                merged.add(result);
                merged.addAll(values.subList(i + 2, values.size()));
                if (canReachByMerging(merged, target)) {
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean canReachByMerging(List<Fraction> values) {
        return canReachByMerging(values, Fraction.of(24));
    }

    /** Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly. */
    public static Fraction evaluate(String expression) {
        String[] tokens = expression.replace("(", " ( ").replace(")", " ) ").trim().split("\\s+");
        int[] position = {0};
        return parse(tokens, position);
    }

    private static Fraction parse(String[] tokens, int[] position) {
        String token = tokens[position[0]++];
        if (!token.equals("(")) {
            return Fraction.of(Long.parseLong(token));
        }
        Fraction left = parse(tokens, position);
        String operator = tokens[position[0]++];
        Fraction right = parse(tokens, position);
        position[0]++;                                          // the closing bracket
        switch (operator) {
            case "+":
                return left.plus(right);
            case "-":
                return left.minus(right);
            case "*":
                return left.times(right);
            default:
                return left.dividedBy(right);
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

    private static List<Fraction> fractions(int[] numbers) {
        List<Fraction> result = new ArrayList<>();
        for (int x : numbers) {
            result.add(Fraction.of(x));
        }
        return result;
    }

    public static void main(String[] args) {
        String expression = solve24(new int[]{5, 2, 7, 8});
        check(1, expression != null && evaluate(expression).equals(Fraction.of(24)),
                "prompt example [5, 2, 7, 8] | Got: " + expression);

        int[][] numberLists = {
            {8, 8, 3, 3}, {4, 7, 8, 8}, {1, 1, 1, 1}, {6, 6, 6, 6}, {1, 2, 3, 4}, {9, 9, 9, 9},
            {3, 3, 8, 8},                   // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
            {8, 3, 8, 3},                   // 8 / (3 - 8 / 3) = 24
            {1, 5, 5, 5},                   // (5 - 1/5) * 5 would need 1 in the middle
            {5, 1, 5, 5},
        };
        boolean[] expecteds = {false, true, false, true, true, false, false, true, false, true};
        int number = 1;
        for (int i = 0; i < numberLists.length; i++) {
            number++;
            boolean result = canMake24(numberLists[i]);
            boolean oracle = canReachByMerging(fractions(numberLists[i]));
            check(number, result == expecteds[i] && expecteds[i] == oracle, java.util.Arrays.toString(numberLists[i])
                    + " | Expected: " + expecteds[i] + ", Got: " + result + ", adjacent-merge search: " + oracle);
        }

        number++;
        List<String> bad = new ArrayList<>();
        int solvable = 0;
        int[] numbers = new int[4];
        for (int code = 0; code < 6561; code++) {
            int c = code;
            for (int p = 3; p >= 0; p--) {
                numbers[p] = c % 9 + 1;
                c /= 9;
            }
            String solution = solve24(numbers);
            if (solution != null) {
                solvable++;
            }
            if ((solution != null) != canReachByMerging(fractions(numbers))) {
                bad.add(java.util.Arrays.toString(numbers));
            } else if (solution != null && !evaluate(solution).equals(Fraction.of(24))) {
                bad.add(java.util.Arrays.toString(numbers) + " " + solution);
            }
        }
        check(number, bad.isEmpty() && 1000 < solvable && solvable < 6561,
                "all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression "
                        + "returned evaluates to 24 (" + solvable + " solvable) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        check(number, solve24(new int[]{12}) == null && "24".equals(solve24(new int[]{24})) && solve24(new int[]{}) == null,
                "one number or none");

        number++;
        check(number, !canMake24(new int[]{2, 3, 5}) && solve24(new int[]{2, 3, 5}, 25) != null,
                "other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
