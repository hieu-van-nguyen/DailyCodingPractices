/*
 * This problem was asked by Google.
 *
 * You are given a series of arithmetic equations as a string, such as:
 *
 * ```
 * y = x + 1
 * 5 = x + 3
 * 10 = z + y + 2
 * ```
 *
 * The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return null.
 *
 * In this example, you should return:
 *
 * ```
 * {
 *   x: 2,
 *   y: 3,
 *   z: 5
 * }
 * ```
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public final class SolveAdditionEquations {

    private SolveAdditionEquations() {
    }

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
     * role of Python's {@code fractions.Fraction}. A whole value prints as a plain integer ("3"), others as
     * "3/2". (Python returned an int for whole values and a Fraction otherwise; here every value is a Fraction,
     * and {@link #isInteger()} tells the two apart.)
     */
    public static final class Fraction {
        public static final Fraction ZERO = new Fraction(BigInteger.ZERO, BigInteger.ONE);

        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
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

        public static Fraction of(BigInteger value) {
            return new Fraction(value, BigInteger.ONE);
        }

        public static Fraction of(long value) {
            return of(BigInteger.valueOf(value));
        }

        /** Builds numerator / denominator; a zero denominator throws {@link ArithmeticException}. */
        public static Fraction of(long numerator, long denominator) {
            if (denominator == 0) {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        public Fraction minus(Fraction other) {
            return new Fraction(num.multiply(other.den).subtract(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction times(Fraction other) {
            return new Fraction(num.multiply(other.num), den.multiply(other.den));
        }

        public Fraction divide(Fraction other) {
            if (other.num.signum() == 0) {
                throw new ArithmeticException("division by zero");
            }
            return new Fraction(num.multiply(other.den), den.multiply(other.num));
        }

        public boolean isZero() {
            return num.signum() == 0;
        }

        public boolean isInteger() {
            return den.equals(BigInteger.ONE);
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
            return isInteger() ? num.toString() : num + "/" + den;
        }
    }

    /** One parsed side of an equation: variable coefficients plus a constant. */
    private record Side(Map<String, Long> coefficients, BigInteger constant) {
    }

    private static boolean isIdentifier(String term) {
        if (term.isEmpty() || !(Character.isLetter(term.charAt(0)) || term.charAt(0) == '_')) {
            return false;
        }
        for (int i = 1; i < term.length(); i++) {
            if (!(Character.isLetterOrDigit(term.charAt(i)) || term.charAt(i) == '_')) {
                return false;
            }
        }
        return true;
    }

    private static boolean isInteger(String term) {
        int start = (term.startsWith("-") || term.startsWith("+")) ? 1 : 0;
        if (term.length() == start) {
            return false;
        }
        for (int i = start; i < term.length(); i++) {
            if (term.charAt(i) < '0' || term.charAt(i) > '9') {
                return false;
            }
        }
        return true;
    }

    /** Parses 'a + b + 3' into coefficients and a constant. */
    private static Side parseSide(String side) {
        Map<String, Long> coefficients = new HashMap<>();
        BigInteger constant = BigInteger.ZERO;
        for (String raw : side.split("\\+", -1)) {
            String term = raw.strip();
            if (term.isEmpty()) {
                throw new IllegalArgumentException("empty term");
            }
            if (isInteger(term)) {
                constant = constant.add(new BigInteger(term.startsWith("+") ? term.substring(1) : term));
            } else if (isIdentifier(term)) {
                coefficients.merge(term, 1L, Long::sum);
            } else {
                throw new IllegalArgumentException("invalid term '" + term + "'");
            }
        }
        return new Side(coefficients, constant);
    }

    private static List<String> nonBlankLines(String text) {
        List<String> lines = new ArrayList<>();
        for (String line : text.split("\\R", -1)) {
            if (!line.isBlank()) {
                lines.add(line);
            }
        }
        return lines;
    }

    /**
     * Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
     * right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
     * coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
     * {@link Fraction}s (no rounding):
     * <ul>
     * <li>a row 0 = nonzero means the equations contradict each other: null;</li>
     * <li>after elimination every variable needs its own pivot, otherwise its value is not determined
     * (x + y = 3 alone): null.</li>
     * </ul>
     * Otherwise return {variable: value} sorted by name (a {@link TreeMap}); a value is a {@link Fraction}
     * that prints as an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that is not
     * 'sum = sum' throws {@link IllegalArgumentException}. An input with no equations has no variables and
     * returns an empty map.
     *
     * <p>Time Complexity: O(E * V^2) for E equations and V variables
     * <p>Space Complexity: O(E * V)
     */
    public static Map<String, Fraction> solveEquations(String text) {
        List<Map<String, Long>> rowCoefficients = new ArrayList<>();
        List<BigInteger> rowConstants = new ArrayList<>();
        Set<String> names = new TreeSet<>();
        for (String line : nonBlankLines(text)) {
            int equalsSigns = 0;
            for (int i = 0; i < line.length(); i++) {
                if (line.charAt(i) == '=') {
                    equalsSigns++;
                }
            }
            if (equalsSigns != 1) {
                throw new IllegalArgumentException("expected exactly one '=' in '" + line + "'");
            }
            int at = line.indexOf('=');
            Side left = parseSide(line.substring(0, at));
            Side right = parseSide(line.substring(at + 1));
            Map<String, Long> coefficients = new HashMap<>(left.coefficients());
            for (Map.Entry<String, Long> entry : right.coefficients().entrySet()) {
                coefficients.merge(entry.getKey(), -entry.getValue(), Long::sum);
            }
            rowCoefficients.add(coefficients);
            rowConstants.add(right.constant().subtract(left.constant()));
            names.addAll(left.coefficients().keySet());
            names.addAll(right.coefficients().keySet());
        }

        List<String> order = new ArrayList<>(names);
        int width = order.size();
        int rowCount = rowCoefficients.size();
        Fraction[][] matrix = new Fraction[rowCount][width + 1];
        for (int r = 0; r < rowCount; r++) {
            for (int c = 0; c < width; c++) {
                matrix[r][c] = Fraction.of(rowCoefficients.get(r).getOrDefault(order.get(c), 0L));
            }
            matrix[r][width] = Fraction.of(rowConstants.get(r));
        }

        int pivotRow = 0;
        List<Integer> pivotColumns = new ArrayList<>();
        for (int column = 0; column < width; column++) {
            int pivot = -1;
            for (int r = pivotRow; r < rowCount; r++) {
                if (!matrix[r][column].isZero()) {
                    pivot = r;
                    break;
                }
            }
            if (pivot < 0) {
                continue;
            }
            Fraction[] swap = matrix[pivotRow];
            matrix[pivotRow] = matrix[pivot];
            matrix[pivot] = swap;
            Fraction divisor = matrix[pivotRow][column];
            for (int c = 0; c <= width; c++) {
                matrix[pivotRow][c] = matrix[pivotRow][c].divide(divisor);
            }
            for (int r = 0; r < rowCount; r++) {
                if (r != pivotRow && !matrix[r][column].isZero()) {
                    Fraction factor = matrix[r][column];
                    for (int c = 0; c <= width; c++) {
                        matrix[r][c] = matrix[r][c].minus(factor.times(matrix[pivotRow][c]));
                    }
                }
            }
            pivotColumns.add(column);
            pivotRow++;
        }
        for (int r = pivotRow; r < rowCount; r++) {
            if (!matrix[r][width].isZero()) {
                return null;                         // 0 = nonzero: contradiction
            }
        }
        if (pivotColumns.size() < width) {
            return null;                             // some variable is not determined
        }
        Map<String, Fraction> result = new TreeMap<>();
        for (int index = 0; index < pivotColumns.size(); index++) {
            result.put(order.get(pivotColumns.get(index)), matrix[index][width]);
        }
        return result;
    }

    /**
     * Independent oracle for small systems: try every assignment of integers in [low, high] and return the
     * mapping if exactly one satisfies every equation, null if none or several do.
     */
    public static Map<String, Fraction> solveByBruteForce(String text, int low, int high) {
        List<Side[]> equations = new ArrayList<>();
        Set<String> names = new TreeSet<>();
        for (String line : nonBlankLines(text)) {
            int at = line.indexOf('=');
            Side left = parseSide(line.substring(0, at));
            Side right = parseSide(line.substring(at + 1));
            equations.add(new Side[]{left, right});
            names.addAll(left.coefficients().keySet());
            names.addAll(right.coefficients().keySet());
        }
        List<String> order = new ArrayList<>(names);
        int[] values = new int[order.size()];
        java.util.Arrays.fill(values, low);
        Map<String, Fraction> found = null;
        while (true) {
            Map<String, Long> assignment = new HashMap<>();
            for (int i = 0; i < values.length; i++) {
                assignment.put(order.get(i), (long) values[i]);
            }
            boolean all = true;
            for (Side[] equation : equations) {
                if (!evaluate(equation[0], assignment).equals(evaluate(equation[1], assignment))) {
                    all = false;
                    break;
                }
            }
            if (all) {
                if (found != null) {
                    return null;
                }
                found = new TreeMap<>();
                for (int i = 0; i < values.length; i++) {
                    found.put(order.get(i), Fraction.of(values[i]));
                }
            }
            int position = values.length - 1;           // odometer increment, last variable fastest
            while (position >= 0 && values[position] == high) {
                values[position] = low;
                position--;
            }
            if (position < 0) {
                return found;
            }
            values[position]++;
        }
    }

    public static Map<String, Fraction> solveByBruteForce(String text) {
        return solveByBruteForce(text, -8, 8);
    }

    private static BigInteger evaluate(Side side, Map<String, Long> assignment) {
        BigInteger total = side.constant();
        for (Map.Entry<String, Long> entry : side.coefficients().entrySet()) {
            total = total.add(BigInteger.valueOf(entry.getValue()).multiply(BigInteger.valueOf(assignment.get(entry.getKey()))));
        }
        return total;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Builds an expected map from alternating name, numerator pairs (whole values). */
    private static Map<String, Fraction> expect(Object... pairs) {
        Map<String, Fraction> map = new TreeMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            Object value = pairs[i + 1];
            map.put((String) pairs[i], value instanceof Fraction ? (Fraction) value : Fraction.of(((Number) value).longValue()));
        }
        return map;
    }

    private static String show(String text) {
        return "'" + text.replace("\n", "\\n") + "'";
    }

    public static void main(String[] args) {
        String prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
        Map<String, Fraction> result = solveEquations(prompt);
        check(1, expect("x", 2, "y", 3, "z", 5).equals(result), "prompt example | Expected: {x=2, y=3, z=5}, Got: " + result);

        String[] texts = {
            "x = 4",
            "4 = x",
            "x + x = 6",
            "2 = x + x + x",
            "x + 3 = x + 5",                 // contradiction
            "x = 1\nx = 2",
            "x + y = 3",                     // undetermined
            "x = y + 1\ny = x + 1",
            "x + y = 10\nx = y + 2",
            "a = b + c\nb = 1\nc = 2\n\n",
            "x = x",                         // x never constrained
            "5 = 5",
            "5 = 6",
            "",
            "x + 1 = 1",
        };
        List<Map<String, Fraction>> expecteds = new ArrayList<>();
        expecteds.add(expect("x", 4));
        expecteds.add(expect("x", 4));
        expecteds.add(expect("x", 3));
        expecteds.add(expect("x", Fraction.of(2, 3)));
        expecteds.add(null);
        expecteds.add(null);
        expecteds.add(null);
        expecteds.add(null);
        expecteds.add(expect("x", 6, "y", 4));
        expecteds.add(expect("a", 3, "b", 1, "c", 2));
        expecteds.add(null);
        expecteds.add(expect());
        expecteds.add(null);
        expecteds.add(expect());
        expecteds.add(expect("x", 0));
        int number = 1;
        for (int i = 0; i < texts.length; i++) {
            number++;
            result = solveEquations(texts[i]);
            Map<String, Fraction> expected = expecteds.get(i);
            boolean ok = expected == null ? result == null : expected.equals(result);
            check(number, ok, show(texts[i]) + " | Expected: " + expected + ", Got: " + result);
        }

        number++;
        String[] malformed = {"x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"};
        List<String> accepted = new ArrayList<>();
        for (String text : malformed) {
            try {
                solveEquations(text);
                accepted.add(text);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, accepted.isEmpty(), "malformed lines raise IllegalArgumentException | Accepted: " + accepted);

        number++;
        java.util.Random rng = new java.util.Random(180);
        List<String> bad = new ArrayList<>();
        int solved = 0;
        int unsolved = 0;
        for (int round = 0; round < 300; round++) {
            List<String> pool = new ArrayList<>(List.of("a", "b", "c", "d"));
            Collections.shuffle(pool, rng);
            List<String> names = pool.subList(0, 1 + rng.nextInt(3));
            Map<String, Integer> hidden = new HashMap<>();
            for (String name : names) {
                hidden.put(name, rng.nextInt(7));
            }
            List<String> lines = new ArrayList<>();
            int equationCount = 1 + rng.nextInt(4);
            for (int e = 0; e < equationCount; e++) {
                int termCount = 1 + rng.nextInt(3);
                List<String> terms = new ArrayList<>();
                int total = 0;
                for (int t = 0; t < termCount; t++) {
                    String term = names.get(rng.nextInt(names.size()));
                    terms.add(term);
                    total += hidden.get(term);
                }
                int extra = rng.nextInt(4);
                String sum = String.join(" + ", terms);
                lines.add(rng.nextDouble() < 0.5 ? (total + extra) + " = " + sum + " + " + extra
                        : sum + " + " + extra + " = " + (total + extra));
            }
            String text = String.join("\n", lines);
            Map<String, Fraction> ours = solveEquations(text);
            Map<String, Fraction> theirs = solveByBruteForce(text);
            Set<String> mentioned = new HashSet<>();
            for (String name : names) {
                if (text.contains(name)) {
                    mentioned.add(name);
                }
            }
            if (ours == null) {
                unsolved++;
            } else {
                solved++;
                Map<String, Fraction> truth = new TreeMap<>();
                for (String name : mentioned) {
                    truth.put(name, Fraction.of(hidden.get(name)));
                }
                if (!ours.equals(truth)) {
                    bad.add(text);
                }
            }
            if (ours == null ? theirs != null : !ours.equals(theirs)) {   // unique-in-range search must agree with the exact solver
                bad.add(text);
            }
        }
        check(number, bad.isEmpty() && solved > 30 && unsolved > 30, "300 seeded random systems built from a hidden solution ("
                + solved + " determined, " + unsolved + " not): the exact solver returns the hidden solution (or null) and agrees "
                + "with the unique-solution search over -8..8 | Bad: " + (bad.isEmpty() ? "[]" : show(bad.get(0))));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
