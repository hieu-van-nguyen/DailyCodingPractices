/*
 * This problem was asked by Epic.
 *
 * The "look and say" sequence is defined as follows: beginning with the term
 * 1, each subsequent term visually describes the digits appearing in the
 * previous term. The first few terms are as follows:
 *
 * 1
 * 11
 * 21
 * 1211
 * 111221
 *
 * As an example, the fourth term is 1211, since the third term consists of
 * one 2 and one 1.
 *
 * Given an integer N, print the Nth term of this sequence.
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Pattern;

public final class LookAndSay {

    private LookAndSay() {
    }

    /** Reads a term aloud: each run of equal digits becomes (run length)(digit). */
    public static String nextTerm(String term) {
        StringBuilder out = new StringBuilder();
        int i = 0;
        while (i < term.length()) {
            char digit = term.charAt(i);
            int j = i;
            while (j < term.length() && term.charAt(j) == digit) {
                j++;
            }
            out.append(j - i).append(digit);
            i = j;
        }
        return out.toString();
    }

    /**
     * The 1st term is "1"; each later term is {@link #nextTerm} of the one before. Returns the Nth term as a
     * string (it grows by about 30% per step, and quickly outgrows any integer type, so a string is the natural
     * type). Throws {@link IllegalArgumentException} for N &lt; 1.
     *
     * <p>Time Complexity: O(total length of all terms up to N), about O(1.3^N)
     * <p>Space Complexity: O(length of the Nth term)
     */
    public static String lookAndSay(int n) {
        if (n < 1) {
            throw new IllegalArgumentException("N must be at least 1");
        }
        String term = "1";
        for (int i = 0; i < n - 1; i++) {
            term = nextTerm(term);
        }
        return term;
    }

    /** Prints the Nth term, as the prompt asks. */
    public static void printNthTerm(int n) {
        System.out.println(lookAndSay(n));
    }

    private static final Pattern RUN = Pattern.compile("((\\d)\\2*)");

    /** Independent oracle: the same rewrite done with a regular expression. */
    public static String lookAndSayByRegex(int n) {
        String term = "1";
        for (int i = 0; i < n - 1; i++) {
            term = RUN.matcher(term).replaceAll(match -> match.group(1).length() + match.group(2));
        }
        return term;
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
        String[] expectedTerms = {"1", "11", "21", "1211", "111221", "312211", "13112221", "1113213211", "31131211131221"};
        for (int number = 1; number <= expectedTerms.length; number++) {
            String result = lookAndSay(number);
            check(number, result.equals(expectedTerms[number - 1]),
                    "term " + number + " | Expected: " + expectedTerms[number - 1] + ", Got: " + result);
        }

        check(10, lookAndSay(4).equals("1211"), "prompt: the fourth term is 1211 (one 2, one 1 read off '21')");

        check(11, nextTerm("3322").equals("2322"), "one run of 3s and one run of 2s: 'two 3s, two 2s'");
        check(12, nextTerm("1".repeat(12)).equals("121"),
                "a run longer than 9 is written with its full count ('12' then '1')");

        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true));
        try {
            printNthTerm(5);
        } finally {
            System.setOut(original);
        }
        check(13, buffer.toString().equals("111221" + System.lineSeparator()), "printNthTerm prints the term");

        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n <= 30; n++) {
            if (!lookAndSay(n).equals(lookAndSayByRegex(n))) {
                bad.add(n);
            }
        }
        check(14, bad.isEmpty(), "terms 1..30 match the regex implementation | Bad: " + bad);

        int[] expectedLengths = {1, 2, 2, 4, 6, 6, 8, 10, 14, 20, 26, 34, 46, 62, 78, 102, 134, 176, 226, 302};
        boolean lengthsOk = true;
        StringBuilder lengths = new StringBuilder();
        for (int n = 1; n <= 20; n++) {
            int length = lookAndSay(n).length();
            lengths.append(length).append(n < 20 ? ", " : "");
            lengthsOk &= length == expectedLengths[n - 1];
        }
        check(15, lengthsOk, "the known term lengths (OEIS A005341) for 1..20 | Got: [" + lengths + "]");

        TreeSet<Character> digits = new TreeSet<>();
        for (int n = 1; n <= 30; n++) {
            for (char c : lookAndSay(n).toCharArray()) {
                digits.add(c);
            }
        }
        double ratio = (double) lookAndSay(41).length() / lookAndSay(40).length();
        check(16, digits.toString().equals("[1, 2, 3]") && Math.abs(ratio - 1.30357726903429) < 0.01,
                "only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | Digits: "
                        + digits + ", ratio: " + String.format("%.4f", ratio));

        int[] invalid = {0, -3};
        for (int offset = 0; offset < invalid.length; offset++) {
            boolean threw = false;
            try {
                lookAndSay(invalid[offset]);
            } catch (IllegalArgumentException e) {
                threw = true;
            }
            check(17 + offset, threw, "N=" + invalid[offset] + " raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
