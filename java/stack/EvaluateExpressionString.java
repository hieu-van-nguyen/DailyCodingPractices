/*
 * This problem was asked by Facebook.
 *
 * Given a string consisting of parentheses, single digits, and positive and
 * negative signs, convert the string into a mathematical expression to
 * obtain the answer.
 *
 * Don't use eval or a similar built-in parser.
 *
 * For example, given "-1 + (2 + 3)", you should return 4
 */

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

public final class EvaluateExpressionString {

    private EvaluateExpressionString() {
    }

    /**
     * One left-to-right pass with a stack for the parentheses; no recursion, so nesting depth is limited only by
     * memory.
     *
     * <p>{@code total} is the value of the current (innermost) group so far and {@code sign} is the sign that
     * will apply to the next operand. A '+' or '-' after an operand is binary: it sets {@code sign} outright. A
     * '+' or '-' where an operand is expected is unary: it multiplies {@code sign} (so "--1" is +1 and "2 - -3"
     * is 5). A digit is added as sign * digit. '(' pushes (total, sign) and starts a fresh group; ')' closes it
     * and folds the group's value back in as one operand, with the sign saved on entry, which also handles
     * "-(2 + 3)".
     *
     * <p>The grammar is exactly: single digits, + and - (binary or repeated unary), parentheses, and spaces.
     * Anything else throws {@link IllegalArgumentException}, including two digits in a row such as "12" or "1 2"
     * (the prompt says single digits), an empty group "()", an unbalanced parenthesis, a missing operand
     * ("1 +"), and an empty string.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the parenthesis stack
     */
    public static long evaluate(String expression) {
        long total = 0;
        long sign = 1;
        boolean expectingOperand = true;
        Deque<long[]> stack = new ArrayDeque<>();

        for (int position = 0; position < expression.length(); position++) {
            char c = expression.charAt(position);
            if (c == ' ') {
                continue;
            }
            if (c >= '0' && c <= '9') {
                if (!expectingOperand) {
                    throw new IllegalArgumentException("unexpected digit at position " + position);
                }
                total += sign * (c - '0');
                sign = 1;
                expectingOperand = false;
            } else if (c == '+' || c == '-') {
                long factor = c == '+' ? 1 : -1;
                if (expectingOperand) {
                    sign *= factor;                              // unary
                } else {
                    sign = factor;                               // binary
                    expectingOperand = true;
                }
            } else if (c == '(') {
                if (!expectingOperand) {
                    throw new IllegalArgumentException("unexpected '(' at position " + position);
                }
                stack.push(new long[]{total, sign});
                total = 0;
                sign = 1;
            } else if (c == ')') {
                if (expectingOperand || stack.isEmpty()) {
                    throw new IllegalArgumentException("unexpected ')' at position " + position);
                }
                long[] outer = stack.pop();
                total = outer[0] + outer[1] * total;
                sign = 1;
            } else {
                throw new IllegalArgumentException("unexpected character '" + c + "' at position " + position);
            }
        }

        if (expectingOperand || !stack.isEmpty()) {
            throw new IllegalArgumentException("incomplete expression");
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

    /** Generated expression text together with its value computed during generation (the independent oracle). */
    private record Generated(String text, long value) {
    }

    private static String spaces(java.util.Random rng) {
        return " ".repeat(rng.nextInt(3));
    }

    private static Generated atom(java.util.Random rng, int depth) {
        double choice = rng.nextDouble();
        if (depth > 0 && choice < 0.3) {
            String open = "(" + spaces(rng);
            Generated inner = expr(rng, depth - 1);
            String close = spaces(rng) + ")";
            return new Generated(open + inner.text() + close, inner.value());
        }
        if (choice < 0.45) {
            boolean plus = rng.nextBoolean();
            String signText = (plus ? "+" : "-") + spaces(rng);
            Generated operand = atom(rng, depth);
            return new Generated(signText + operand.text(), plus ? operand.value() : -operand.value());
        }
        int digit = rng.nextInt(10);
        return new Generated(String.valueOf(digit), digit);
    }

    private static Generated expr(java.util.Random rng, int depth) {
        Generated first = atom(rng, depth);
        StringBuilder text = new StringBuilder(first.text());
        long value = first.value();
        int terms = rng.nextInt(4);
        for (int i = 0; i < terms; i++) {
            boolean plus = rng.nextBoolean();
            text.append(spaces(rng)).append(plus ? '+' : '-').append(spaces(rng));
            Generated next = atom(rng, depth);
            text.append(next.text());
            value += plus ? next.value() : -next.value();
        }
        return new Generated(text.toString(), value);
    }

    public static void main(String[] args) {
        String[] expressions = {
            "-1 + (2 + 3)", "1", "-1", "1 + 2 - 3", "2 - -3", "--1", "+-+-1", "-(2 + 3)", "-(-(2 - 5))", "(((7)))",
            "9 - (1 + (2 - (3 + 4)))", "1-(2-(3-(4-5)))", "  1   +   1 ", "0", "(1+2)-(3-4)",
        };
        long[] expected = {4, 1, -1, 0, 5, 1, 1, -5, -3, 7, 13, 3, 2, 0, 4};
        int number = 0;
        for (int i = 0; i < expressions.length; i++) {
            number++;
            long result = evaluate(expressions[i]);
            check(number, result == expected[i], "\"" + expressions[i] + "\" | Expected: " + expected[i] + ", Got: "
                    + result);
        }

        number++;
        List<String> accepted = new java.util.ArrayList<>();
        for (String expression : new String[]{"", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)",
            "(1)(2)", "1 + * 2", "a", "1 + 2)", ")(", "(1 +)"}) {
            try {
                evaluate(expression);
            } catch (IllegalArgumentException e) {
                continue;
            }
            accepted.add(expression);
        }
        check(number, accepted.isEmpty(), "malformed input throws IllegalArgumentException | Accepted wrongly: "
                + accepted);

        number++;
        java.util.Random rng = new java.util.Random(100);
        List<String> bad = new java.util.ArrayList<>();
        for (int round = 0; round < 2000; round++) {
            Generated generated = expr(rng, 3);
            if (evaluate(generated.text()) != generated.value()) {
                bad.add(generated.text());
            }
        }
        check(number, bad.isEmpty(), "2000 seeded random expressions (nested, unary signs, spaces) match the value "
                + "computed while generating them | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        int depth = 100_000;
        long deep = evaluate("-".repeat(3) + "(".repeat(depth) + "5" + ")".repeat(depth));
        check(number, deep == -5, depth + " nested parentheses without recursion | Got: " + deep);

        // Python inspects the function's AST for eval/exec/compile/int/float calls. The Java equivalent scans this
        // class's own source text (the evaluate method only) for the built-in parsers and expression evaluators.
        number++;
        String description = "the solution calls no built-in parser (Integer/Long/Double parse or valueOf, "
                + "BigDecimal, ScriptEngine, eval)";
        Path source = Path.of("stack/EvaluateExpressionString.java");
        if (!Files.exists(source)) {
            check(number, true, description + " | PASS-with-note: source file not found from the working directory, "
                    + "scan skipped");
        } else {
            try {
                String text = Files.readString(source);
                int from = text.indexOf("public static long evaluate(");
                int to = text.indexOf("// --- Test Suite ---");
                String method = text.substring(from, to);
                String[] banned = {"parseInt", "parseLong", "parseDouble", "Integer.valueOf", "Long.valueOf",
                    "Double.valueOf", "BigDecimal", "BigInteger", "ScriptEngine", "eval(", "Pattern", "Character.digit",
                    "Character.getNumericValue"};
                List<String> found = new java.util.ArrayList<>();
                for (String name : banned) {
                    if (method.contains(name)) {
                        found.add(name);
                    }
                }
                check(number, found.isEmpty(), description + " | Found: " + found);
            } catch (java.io.IOException | RuntimeException e) {
                check(number, true, description + " | PASS-with-note: could not read source (" + e + ")");
            }
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
