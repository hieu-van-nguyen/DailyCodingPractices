/*
 * This problem was asked by Google.
 *
 * A cryptarithmetic puzzle is a mathematical game where the digits of some
 * numbers are represented by letters. Each letter represents a unique digit.
 *
 * For example, a puzzle of the form:
 *
 *   SEND
 * + MORE
 * --------
 *  MONEY
 *
 * may have the solution:
 *
 * {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
 *
 * Given a three-word puzzle like the one above, create an algorithm that
 * finds a solution.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class Cryptarithmetic {

    private Cryptarithmetic() {
    }

    /**
     * Finds digits for the letters so that first + second = result, with different letters getting different
     * digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or {@code null} if there
     * is no solution.
     *
     * <p>Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
     * from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
     * right are known, that column's sum (plus the carry from the column before) is checked against its result
     * digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
     * makes 8 letters (about 1.8 million digit assignments) quick.
     *
     * <p>Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
     * can never work ({@code null}).
     *
     * <p>Time Complexity: exponential in the number of letters, heavily pruned
     * <p>Space Complexity: O(letters)
     */
    public static Map<Character, Integer> solveCryptarithm(String first, String second, String result) {
        String[] words = {first.toUpperCase(Locale.ROOT), second.toUpperCase(Locale.ROOT),
                result.toUpperCase(Locale.ROOT)};
        String a = words[0];
        String b = words[1];
        String c = words[2];
        int width = c.length();
        if (a.length() > width || b.length() > width) {
            return null;                              // the sum cannot be shorter than an addend
        }

        List<Character> order = new ArrayList<>();
        for (int column = 0; column < width; column++) {
            for (String word : words) {
                if (column < word.length()) {
                    char letter = word.charAt(word.length() - 1 - column);
                    if (!order.contains(letter)) {
                        order.add(letter);
                    }
                }
            }
        }
        if (order.size() > 10) {
            return null;
        }

        Set<Character> firstLetters = new HashSet<>();
        for (String word : words) {
            if (word.length() > 1) {
                firstLetters.add(word.charAt(0));
            }
        }

        int[] assignedColumns = new int[order.size()];   // how many columns are fully known after each letter
        Set<Character> known = new HashSet<>();
        for (int i = 0; i < order.size(); i++) {
            known.add(order.get(i));
            int complete = -1;
            for (int column = 0; column < width; column++) {
                boolean allKnown = true;
                for (String word : words) {
                    if (column < word.length() && !known.contains(word.charAt(word.length() - 1 - column))) {
                        allKnown = false;
                    }
                }
                if (allKnown) {
                    complete = column;
                } else {
                    break;
                }
            }
            assignedColumns[i] = complete;
        }

        Solver solver = new Solver(a, b, c, width, order, firstLetters, assignedColumns);
        return solver.place(0) ? new LinkedHashMap<>(solver.values) : null;
    }

    private static final class Solver {
        private final String a;
        private final String b;
        private final String c;
        private final int width;
        private final List<Character> order;
        private final Set<Character> firstLetters;
        private final int[] assignedColumns;
        private final Map<Character, Integer> values = new LinkedHashMap<>();
        private final boolean[] used = new boolean[10];

        Solver(String a, String b, String c, int width, List<Character> order, Set<Character> firstLetters,
               int[] assignedColumns) {
            this.a = a;
            this.b = b;
            this.c = c;
            this.width = width;
            this.order = order;
            this.firstLetters = firstLetters;
            this.assignedColumns = assignedColumns;
        }

        private int digitAt(String word, int column) {
            return column < word.length() ? values.get(word.charAt(word.length() - 1 - column)) : 0;
        }

        private boolean columnsHold(int upto) {
            int carry = 0;
            for (int column = 0; column <= upto; column++) {
                int total = digitAt(a, column) + digitAt(b, column) + carry;
                if (total % 10 != digitAt(c, column)) {
                    return false;
                }
                carry = total / 10;
            }
            return upto < width - 1 || carry == 0;
        }

        boolean place(int index) {
            if (index == order.size()) {
                return true;
            }
            char letter = order.get(index);
            for (int digit = 0; digit < 10; digit++) {
                if (used[digit] || (digit == 0 && firstLetters.contains(letter))) {
                    continue;
                }
                values.put(letter, digit);
                used[digit] = true;
                if ((assignedColumns[index] < 0 || columnsHold(assignedColumns[index])) && place(index + 1)) {
                    return true;
                }
                used[digit] = false;
                values.remove(letter);
            }
            return false;
        }
    }

    /** Numeric value of a word under the given letter-to-digit map; an empty word throws IllegalArgumentException. */
    public static long evaluate(String word, Map<Character, Integer> values) {
        if (word.isEmpty()) {
            throw new IllegalArgumentException("empty word");
        }
        long value = 0;
        for (char ch : word.toUpperCase(Locale.ROOT).toCharArray()) {
            value = value * 10 + values.get(ch);
        }
        return value;
    }

    /** Independent oracle (only for few letters): try every injective assignment of digits. */
    public static Map<Character, Integer> solveByPermutations(String first, String second, String result) {
        String[] words = {first.toUpperCase(Locale.ROOT), second.toUpperCase(Locale.ROOT),
                result.toUpperCase(Locale.ROOT)};
        TreeSet<Character> letterSet = new TreeSet<>();
        for (String word : words) {
            for (char ch : word.toCharArray()) {
                letterSet.add(ch);
            }
        }
        if (letterSet.size() > 10) {
            return null;
        }
        List<Character> letters = new ArrayList<>(letterSet);
        return permute(words, letters, 0, new HashMap<>(), new boolean[10]);
    }

    private static Map<Character, Integer> permute(String[] words, List<Character> letters, int index,
                                                   Map<Character, Integer> values, boolean[] used) {
        if (index == letters.size()) {
            for (String w : words) {
                if (w.length() > 1 && values.get(w.charAt(0)) == 0) {
                    return null;
                }
            }
            if (evaluate(words[0], values) + evaluate(words[1], values) == evaluate(words[2], values)) {
                return new LinkedHashMap<>(values);
            }
            return null;
        }
        for (int digit = 0; digit < 10; digit++) {
            if (used[digit]) {
                continue;
            }
            used[digit] = true;
            values.put(letters.get(index), digit);
            Map<Character, Integer> found = permute(words, letters, index + 1, values, used);
            values.remove(letters.get(index));
            used[digit] = false;
            if (found != null) {
                return found;
            }
        }
        return null;
    }

    /** True when the solution adds up, uses distinct digits and gives no multi-letter word a leading zero. */
    private static boolean isValidSolution(String[] puzzle, Map<Character, Integer> solution) {
        if (solution == null) {
            return false;
        }
        boolean ok = evaluate(puzzle[0], solution) + evaluate(puzzle[1], solution) == evaluate(puzzle[2], solution)
                && new HashSet<>(solution.values()).size() == solution.size();
        for (String w : puzzle) {
            if (w.length() > 1 && solution.get(w.charAt(0)) == 0) {
                ok = false;
            }
        }
        return ok;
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
        Map<Character, Integer> solution = solveCryptarithm("SEND", "MORE", "MONEY");
        Map<Character, Integer> expected = Map.of('S', 9, 'E', 5, 'N', 6, 'D', 7, 'M', 1, 'O', 0, 'R', 8, 'Y', 2);
        check(1, expected.equals(solution), "SEND + MORE = MONEY, the prompt's solution | Got: " + solution);

        String[][] puzzles = {{"TWO", "TWO", "FOUR"}, {"CROSS", "ROADS", "DANGER"}, {"A", "B", "C"}};
        int number = 1;
        for (String[] puzzle : puzzles) {
            number++;
            solution = solveCryptarithm(puzzle[0], puzzle[1], puzzle[2]);
            check(number, isValidSolution(puzzle, solution), puzzle[0] + " + " + puzzle[1] + " = " + puzzle[2]
                    + " has a valid solution | Got: " + solution);
        }

        check(5, solveCryptarithm("AA", "BB", "CCC") == null, "AA + BB = CCC is impossible | Expected: null");
        check(6, solveCryptarithm("ABC", "D", "EF") == null, "the sum is shorter than an addend | Expected: null");
        check(7, solveCryptarithm("ABCDEF", "GHIJKL", "MNOPQRS") == null,
                "13 distinct letters cannot get distinct digits | Expected: null");
        check(8, solveCryptarithm("A", "A", "B") != null, "A + A = B (solutions exist, e.g. 1 + 1 = 2)");

        solution = solveCryptarithm("send", "more", "money");
        check(9, expected.equals(solution), "lower-case input is accepted");

        Random rng = new Random(69);
        List<String> bad = new ArrayList<>();
        boolean sawSolvable = false;
        boolean sawUnsolvable = false;
        for (int round = 0; round < 80; round++) {
            String[] words = new String[3];
            for (int w = 0; w < 3; w++) {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.nextInt(3);
                for (int i = 0; i < length; i++) {
                    sb.append("ABCDE".charAt(rng.nextInt(5)));
                }
                words[w] = sb.toString();
            }
            Map<Character, Integer> ours = solveCryptarithm(words[0], words[1], words[2]);
            Map<Character, Integer> theirs = solveByPermutations(words[0], words[1], words[2]);
            if (theirs != null) {
                sawSolvable = true;
            } else {
                sawUnsolvable = true;
            }
            boolean valid = ours == null || isValidSolution(words, ours);
            if ((ours == null) != (theirs == null) || !valid) {
                bad.add(String.join(" ", words));
            }
        }
        boolean ok = bad.isEmpty() && sawSolvable && sawUnsolvable;
        check(10, ok, "80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every "
                + "solution is valid | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
