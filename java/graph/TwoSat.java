/*
 * This problem was asked by Dropbox.
 *
 * A Boolean formula can be said to be satisfiable if there is a way to assign
 * truth values to each variable such that the entire formula evaluates to
 * true.
 *
 * For example, suppose we have the following formula, where the symbol ¬ is
 * used to denote negation:
 *
 * (¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)
 *
 * One way to satisfy this formula would be to let a = False, b = True, and c
 * = True.
 *
 * This type of formula, with AND statements joining tuples containing exactly
 * one OR, is known as 2-CNF.
 *
 * Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
 * return False if this is impossible.
 *
 * (In Java, solve2Sat returns a Map from variable name to Boolean, or null when the formula cannot be
 * satisfied.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class TwoSat {

    private TwoSat() {
    }

    private static final String NOT_SIGN = "\u00AC";   // the negation sign used in the prompt
    private static final Pattern AND = Pattern.compile("\\bAND\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern OR = Pattern.compile("\\bOR\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern VARIABLE = Pattern.compile("[A-Za-z_]\\w*");

    /** "a" becomes "~a" and "~a" becomes "a". */
    public static String negate(String literal) {
        return literal.startsWith("~") ? literal.substring(1) : "~" + literal;
    }

    private static String stripParentheses(String text) {
        int start = 0;
        int end = text.length();
        while (start < end && (text.charAt(start) == '(' || text.charAt(start) == ')')) {
            start++;
        }
        while (end > start && (text.charAt(end - 1) == '(' || text.charAt(end - 1) == ')')) {
            end--;
        }
        return text.substring(start, end);
    }

    /**
     * Reads a formula written like the prompt's: clauses joined by AND, each clause a parenthesised pair joined
     * by OR, negation written with the not sign, ~ or ! in front of a variable (also the word NOT). Returns a
     * list of clause arrays of literals, where a literal is a variable name or "~name". Malformed input raises
     * {@link IllegalArgumentException}.
     */
    public static List<String[]> parseFormula(String text) {
        List<String[]> clauses = new ArrayList<>();
        for (String rawChunk : AND.split(text, -1)) {
            String chunk = stripParentheses(rawChunk.strip()).strip();
            if (chunk.isEmpty()) {
                throw new IllegalArgumentException("empty clause in '" + text + "'");
            }
            List<String> literals = new ArrayList<>();
            for (String rawPart : OR.split(chunk, -1)) {
                String part = rawPart.strip();
                boolean negated = false;
                while (true) {
                    if (!part.isEmpty() && (part.startsWith(NOT_SIGN) || part.startsWith("~") || part.startsWith("!"))) {
                        negated = !negated;
                        part = part.substring(1).strip();
                    } else if (part.toUpperCase().startsWith("NOT ")) {
                        negated = !negated;
                        part = part.substring(4).strip();
                    } else {
                        break;
                    }
                }
                Matcher matcher = VARIABLE.matcher(part);
                if (!matcher.matches()) {
                    throw new IllegalArgumentException("bad variable '" + part + "' in clause '" + chunk + "'");
                }
                literals.add(negated ? "~" + part : part);
            }
            if (literals.size() != 1 && literals.size() != 2) {
                throw new IllegalArgumentException("a 2-CNF clause has one or two literals: '" + chunk + "'");
            }
            clauses.add(literals.toArray(new String[0]));
        }
        return clauses;
    }

    private static final class Frame {
        final String node;
        final Iterator<String> neighbours;

        Frame(String node, Iterator<String> neighbours) {
            this.node = node;
            this.neighbours = neighbours;
        }
    }

    /**
     * Iterative Tarjan. Returns a map from node to component number; components are numbered in the order they
     * are completed, which is a REVERSE topological order of the condensation (a component with no way out is
     * numbered first).
     */
    private static Map<String, Integer> stronglyConnectedComponents(Map<String, List<String>> graph,
                                                                    List<String> nodes) {
        Map<String, Integer> index = new HashMap<>();
        Map<String, Integer> low = new HashMap<>();
        Map<String, Integer> component = new HashMap<>();
        Set<String> onStack = new HashSet<>();
        Deque<String> stack = new ArrayDeque<>();
        int counter = 0;
        int components = 0;
        for (String root : nodes) {
            if (index.containsKey(root)) {
                continue;
            }
            index.put(root, counter);
            low.put(root, counter);
            counter++;
            stack.push(root);
            onStack.add(root);
            Deque<Frame> work = new ArrayDeque<>();
            work.push(new Frame(root, graph.getOrDefault(root, List.of()).iterator()));
            while (!work.isEmpty()) {
                Frame frame = work.peek();
                String node = frame.node;
                boolean descended = false;
                while (frame.neighbours.hasNext()) {
                    String next = frame.neighbours.next();
                    if (!index.containsKey(next)) {
                        index.put(next, counter);
                        low.put(next, counter);
                        counter++;
                        stack.push(next);
                        onStack.add(next);
                        work.push(new Frame(next, graph.getOrDefault(next, List.of()).iterator()));
                        descended = true;
                        break;
                    }
                    if (onStack.contains(next)) {
                        low.put(node, Math.min(low.get(node), index.get(next)));
                    }
                }
                if (descended) {
                    continue;
                }
                work.pop();
                if (!work.isEmpty()) {
                    String parent = work.peek().node;
                    low.put(parent, Math.min(low.get(parent), low.get(node)));
                }
                if (low.get(node).equals(index.get(node))) {
                    while (true) {
                        String member = stack.pop();
                        onStack.remove(member);
                        component.put(member, components);
                        if (member.equals(node)) {
                            break;
                        }
                    }
                    components++;
                }
            }
        }
        return component;
    }

    private static String variableName(String literal) {
        int i = 0;
        while (i < literal.length() && literal.charAt(i) == '~') {
            i++;
        }
        return literal.substring(i);
    }

    /**
     * Solves a 2-CNF formula in linear time with the implication graph. A clause (x OR y) says "if x is false
     * then y must be true" and "if y is false then x must be true": add the edges ~x -> y and ~y -> x. (A
     * one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is forced forward.
     * <ul>
     * <li>If some variable x and its negation ~x lie in the SAME strongly connected component, then x implies ~x
     * and ~x implies x: no assignment works, so the formula is unsatisfiable (return null).</li>
     * <li>Otherwise an assignment exists, and one is read off the components: set x true when its component is
     * completed before ~x's in Tarjan's order, i.e. when x lies later in topological order (nearer the sinks).
     * Truth then only ever flows from true to true literals, so no clause can be left with both literals
     * false.</li>
     * </ul>
     *
     * <p>{@code clauses} is a list of arrays of one or two literals, where a literal is a variable name or
     * "~name" for its negation (see {@link #parseFormula} to read the prompt's text form); other clause sizes
     * raise {@link IllegalArgumentException}. Returns a map {variable to Boolean} covering every variable in the
     * formula, or null if it cannot be satisfied.
     *
     * <p>Time Complexity: O(V + C) for V variables and C clauses
     * <p>Space Complexity: O(V + C)
     */
    public static Map<String, Boolean> solve2Sat(List<String[]> clauses) {
        Map<String, List<String>> graph = new HashMap<>();
        List<String> variables = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String[] clause : clauses) {
            if (clause.length != 1 && clause.length != 2) {
                throw new IllegalArgumentException("a 2-CNF clause has one or two literals");
            }
            String first = clause[0];
            String second = clause[clause.length - 1];
            for (String literal : clause) {
                String name = variableName(literal);
                if (seen.add(name)) {
                    variables.add(name);
                }
            }
            graph.computeIfAbsent(negate(first), k -> new ArrayList<>()).add(second);
            graph.computeIfAbsent(negate(second), k -> new ArrayList<>()).add(first);
        }

        List<String> nodes = new ArrayList<>();
        for (String name : variables) {
            nodes.add(name);
            nodes.add("~" + name);
        }
        Map<String, Integer> component = stronglyConnectedComponents(graph, nodes);
        Map<String, Boolean> assignment = new LinkedHashMap<>();
        for (String name : variables) {
            int positive = component.get(name);
            int negative = component.get("~" + name);
            if (positive == negative) {
                return null;
            }
            assignment.put(name, positive < negative);
        }
        return assignment;
    }

    /** True if every clause has at least one true literal under {@code assignment}. */
    public static boolean satisfies(List<String[]> clauses, Map<String, Boolean> assignment) {
        for (String[] clause : clauses) {
            boolean any = false;
            for (String literal : clause) {
                boolean value = literal.startsWith("~") ? !assignment.get(literal.substring(1)) : assignment.get(literal);
                if (value) {
                    any = true;
                    break;
                }
            }
            if (!any) {
                return false;
            }
        }
        return true;
    }

    /** Independent oracle: try every assignment of the variables. */
    public static boolean isSatisfiableByBruteForce(List<String[]> clauses) {
        Set<String> sorted = new TreeSet<>();
        for (String[] clause : clauses) {
            for (String literal : clause) {
                sorted.add(variableName(literal));
            }
        }
        List<String> names = new ArrayList<>(sorted);
        for (long bits = 0; bits < (1L << names.size()); bits++) {
            Map<String, Boolean> assignment = new HashMap<>();
            for (int i = 0; i < names.size(); i++) {
                assignment.put(names.get(i), ((bits >> i) & 1) == 1);
            }
            if (satisfies(clauses, assignment)) {
                return true;
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean sameClauses(List<String[]> actual, String[][] expected) {
        if (actual.size() != expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if (!Arrays.equals(actual.get(i), expected[i])) {
                return false;
            }
        }
        return true;
    }

    private static String show(List<String[]> clauses) {
        List<String> parts = new ArrayList<>();
        for (String[] clause : clauses) {
            parts.add(Arrays.toString(clause));
        }
        return parts.toString();
    }

    public static void main(String[] args) {
        String n = NOT_SIGN;
        String formula = "(" + n + "c OR b) AND (b OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)";
        List<String[]> clauses = parseFormula(formula);
        check(1, sameClauses(clauses, new String[][]{{"~c", "b"}, {"b", "c"}, {"~b", "c"}, {"~c", "~a"}}),
                "the prompt's formula parses into its four clauses | Got: " + show(clauses));

        Map<String, Boolean> result = solve2Sat(clauses);
        check(2, Map.of("c", true, "b", true, "a", false).equals(result),
                "prompt example: the only solution is a = False, b = True, c = True | Got: " + result);

        String[] texts = {
            "(a OR a) AND (" + n + "a OR " + n + "a)",                                  // x and not x
            "(a OR b) AND (" + n + "a OR b) AND (a OR " + n + "b) AND (" + n + "a OR " + n + "b)",
            "(a OR b)",
            "(" + n + "a OR b) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
            "(a OR b) AND (" + n + "a OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
            "(" + n + "x OR y) AND (" + n + "y OR z) AND (" + n + "z OR " + n + "x) AND (x OR x)",
            "(a) AND (" + n + "a OR b) AND (" + n + "b OR c)",
        };
        boolean[] satisfiableExpected = {false, false, true, true, true, false, true};
        int testNumber = 2;
        for (int i = 0; i < texts.length; i++) {
            testNumber++;
            List<String[]> parsed = parseFormula(texts[i]);
            Map<String, Boolean> solved = solve2Sat(parsed);
            boolean ok = (solved == null) == (!satisfiableExpected[i]) && (solved == null || satisfies(parsed, solved))
                    && satisfiableExpected[i] == isSatisfiableByBruteForce(parsed);
            check(testNumber, ok, texts[i] + " | Satisfiable: " + satisfiableExpected[i] + ", Got: "
                    + (solved == null ? "False" : solved.toString()));
        }

        testNumber++;
        Map<String, Boolean> empty = solve2Sat(new ArrayList<>());
        check(testNumber, empty != null && empty.isEmpty(),
                "an empty formula is trivially satisfied by the empty assignment");

        testNumber++;
        boolean parserOk = sameClauses(parseFormula("(NOT a OR !b) AND (~c or d)"), new String[][]{{"~a", "~b"}, {"~c", "d"}})
                && sameClauses(parseFormula("(" + n + n + "a OR b)"), new String[][]{{"a", "b"}});
        check(testNumber, parserOk, "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)");

        testNumber++;
        List<String> accepted = new ArrayList<>();
        for (String bad : new String[]{"", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"}) {
            try {
                parseFormula(bad);
                accepted.add(bad);
            } catch (IllegalArgumentException expected) {
                // rejected, as required
            }
        }
        check(testNumber, accepted.isEmpty(),
                "malformed formulas (3-literal clause, empty parts, bad names) raise IllegalArgumentException | Accepted: "
                        + accepted);

        testNumber++;
        java.util.Random rng = new java.util.Random(141);
        int bad = 0;
        int satCount = 0;
        int unsatCount = 0;
        String[] signs = {"", "~"};
        int[] sizes = {1, 2, 2, 2};
        for (int round = 0; round < 3000; round++) {
            int vars = 1 + rng.nextInt(6);
            List<String[]> clauseList = new ArrayList<>();
            int count = rng.nextInt(13);
            for (int c = 0; c < count; c++) {
                String[] literals = new String[sizes[rng.nextInt(sizes.length)]];
                for (int k = 0; k < literals.length; k++) {
                    literals[k] = signs[rng.nextInt(2)] + "v" + rng.nextInt(vars);
                }
                clauseList.add(literals);
            }
            Map<String, Boolean> solved = solve2Sat(clauseList);
            boolean expected = isSatisfiableByBruteForce(clauseList);
            if (expected) {
                satCount++;
            } else {
                unsatCount++;
            }
            if ((solved != null) != expected || (solved != null && !satisfies(clauseList, solved))) {
                bad++;
            }
        }
        check(testNumber, bad == 0 && satCount > 300 && unsatCount > 300,
                "3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment "
                        + "returned really satisfies the formula (" + satCount + " satisfiable, " + unsatCount
                        + " not) | Bad: " + bad);

        testNumber++;
        int steps = 50_000;
        List<String[]> chain = new ArrayList<>();                                  // x0 -> x1 -> ... -> x50000
        for (int i = 0; i < steps; i++) {
            chain.add(new String[]{"~x" + i, "x" + (i + 1)});
        }
        List<String[]> forced = new ArrayList<>(chain);
        forced.add(new String[]{"x0"});
        Map<String, Boolean> forcedResult = solve2Sat(forced);
        List<String[]> contradictory = new ArrayList<>(forced);
        contradictory.add(new String[]{"~x" + steps});
        Map<String, Boolean> contradiction = solve2Sat(contradictory);
        boolean allTrue = forcedResult != null;
        for (int i = 0; allTrue && i <= steps; i++) {
            allTrue = Boolean.TRUE.equals(forcedResult.get("x" + i));
        }
        check(testNumber, allTrue && contradiction == null,
                "a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' "
                        + "makes it unsatisfiable");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
