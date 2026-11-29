/*
 * This problem was asked by PayPal.
 *
 * Given a string and a number of lines k, print the string in zigzag form.
 * In zigzag, characters are printed out diagonally from top left to bottom
 * right until reaching the kth line, then back up to top right, and so on.
 *
 * For example, given the sentence "thisisazigzag" and k = 4, you should
 * print:
 *
 * t     a     g
 *  h   s z   a
 *   i i   i z
 *    s     g
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class ZigzagPrint {

    private ZigzagPrint() {
    }

    private static String rstrip(String s) {
        int end = s.length();
        while (end > 0 && Character.isWhitespace(s.charAt(end - 1))) {
            end--;
        }
        return s.substring(0, end);
    }

    /**
     * Character i of the text is printed in column i. Its line follows a bouncing counter: it moves down one
     * line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is written
     * into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines are
     * returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters are
     * UTF-16 chars.
     *
     * <p>Throws {@link IllegalArgumentException} for k &lt; 1.
     *
     * <p>Time Complexity: O(n * k) to build k rows of n cells
     * <p>Space Complexity: O(n * k)
     */
    public static List<String> zigzagLines(String text, int k) {
        if (k < 1) {
            throw new IllegalArgumentException("k must be at least 1");
        }

        char[][] rows = new char[k][text.length()];
        for (char[] row : rows) {
            Arrays.fill(row, ' ');
        }
        int line = 0;
        int step = 1;
        for (int column = 0; column < text.length(); column++) {
            rows[line][column] = text.charAt(column);
            if (k > 1) {
                if (line == 0) {
                    step = 1;
                } else if (line == k - 1) {
                    step = -1;
                }
                line += step;
            }
        }
        List<String> result = new ArrayList<>();
        for (char[] row : rows) {
            result.add(rstrip(new String(row)));
        }
        return result;
    }

    public static void printZigzag(String text, int k) {
        for (String line : zigzagLines(text, k)) {
            System.out.println(line);
        }
    }

    /** Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded. */
    public static List<String> zigzagLinesByFormula(String text, int k) {
        if (k == 1) {
            return new ArrayList<>(List.of(text));
        }
        int period = 2 * (k - 1);
        char[][] rows = new char[k][text.length()];
        for (char[] row : rows) {
            Arrays.fill(row, ' ');
        }
        for (int i = 0; i < text.length(); i++) {
            int position = i % period;
            rows[position < k ? position : period - position][i] = text.charAt(i);
        }
        List<String> result = new ArrayList<>();
        for (char[] row : rows) {
            result.add(rstrip(new String(row)));
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String ljust(String s, int width) {
        return s + " ".repeat(Math.max(0, width - s.length()));
    }

    public static void main(String[] args) {
        List<String> expected = List.of("t     a     g",
                " h   s z   a",
                "  i i   i z",
                "   s     g");
        List<String> result = zigzagLines("thisisazigzag", 4);
        check(1, result.equals(expected), "prompt example (k = 4) | Got: " + result);

        result = zigzagLines("abcdef", 1);
        check(2, result.equals(List.of("abcdef")), "one line is the plain string | Got: " + result);

        result = zigzagLines("abcde", 2);
        check(3, result.equals(List.of("a c e", " b d")), "two lines alternate | Got: " + result);

        result = zigzagLines("abc", 5);
        check(4, result.equals(List.of("a", " b", "  c", "", "")),
                "k larger than the text: only the descending diagonal, empty lines after | Got: " + result);

        result = zigzagLines("", 3);
        check(5, result.equals(List.of("", "", "")), "empty text gives k empty lines | Got: " + result);

        result = zigzagLines("abcdefg", 3);
        expected = List.of("a   e", " b d f", "  c   g");
        check(6, result.equals(expected), "k = 3 | Expected: " + expected + ", Got: " + result);

        boolean threw = false;
        try {
            zigzagLines("abc", 0);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(7, threw, "k = 0 raises IllegalArgumentException");

        PrintStream originalOut = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true));
        String printed;
        try {
            printZigzag("thisisazigzag", 4);
        } finally {
            System.out.flush();
            System.setOut(originalOut);
        }
        printed = buffer.toString().replace("\r\n", "\n");
        check(8, printed.equals("t     a     g\n h   s z   a\n  i i   i z\n   s     g\n"),
                "printZigzag writes the prompt's picture");

        Random rng = new Random(72);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            StringBuilder sb = new StringBuilder();
            int len = rng.nextInt(26);
            for (int i = 0; i < len; i++) {
                sb.append("abcdefgh".charAt(rng.nextInt(8)));
            }
            String text = sb.toString();
            int k = 1 + rng.nextInt(8);
            List<String> lines = zigzagLines(text, k);
            if (!lines.equals(zigzagLinesByFormula(text, k)) || lines.size() != k) {
                bad.add(text + "/" + k);
            }
            // Reading the picture column by column must give the text back.
            int width = text.length();
            List<String> padded = new ArrayList<>();
            for (String line : lines) {
                padded.add(ljust(line, width));
            }
            StringBuilder reread = new StringBuilder();
            for (int c = 0; c < width; c++) {
                for (String row : padded) {
                    if (row.charAt(c) != ' ') {
                        reread.append(row.charAt(c));
                        break;
                    }
                }
            }
            if (!reread.toString().equals(text)) {
                bad.add("reread " + text + "/" + k);
            }
        }
        check(9, bad.isEmpty(), "300 seeded random cases match the formula-based layout and re-reading the columns "
                + "gives the text back | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
