/*
 * This problem was asked by Facebook.
 *
 * Given a string and a set of delimiters, reverse the words in the string
 * while maintaining the relative order of the delimiters. For example,
 * given "hello/world:here", return "here/world:hello"
 *
 * Follow-up: Does your solution work for the following cases:
 * "hello/world:here/", "hello//world:here"
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class ReverseWordsWithDelimiters {

    private ReverseWordsWithDelimiters() {
    }

    private record Token(boolean isDelimiter, String text) {
    }

    /**
     * Split the string into alternating tokens: runs of word characters and runs of delimiter characters (a run
     * of several consecutive delimiters is one token, so "//" is kept intact). Then reverse only the
     * <em>word</em> tokens and write them back into the word slots, leaving every delimiter token exactly where
     * it was. Leading and trailing delimiters are just delimiter tokens at the ends, so they survive too.
     *
     * <p>Characters are handled as Unicode code points, like Python's str.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String reverseWordsKeepDelimiters(String s, String delimiters) {
        Set<Integer> delimiterSet = new HashSet<>();
        delimiters.codePoints().forEach(delimiterSet::add);

        List<Token> tokens = new ArrayList<>();
        StringBuilder run = new StringBuilder();
        boolean runIsDelimiter = false;
        int[] codePoints = s.codePoints().toArray();
        for (int cp : codePoints) {
            boolean isDelimiter = delimiterSet.contains(cp);
            if (run.length() > 0 && isDelimiter != runIsDelimiter) {
                tokens.add(new Token(runIsDelimiter, run.toString()));
                run.setLength(0);
            }
            runIsDelimiter = isDelimiter;
            run.appendCodePoint(cp);
        }
        if (run.length() > 0) {
            tokens.add(new Token(runIsDelimiter, run.toString()));
        }

        List<String> words = new ArrayList<>();
        for (Token token : tokens) {
            if (!token.isDelimiter()) {
                words.add(token.text());
            }
        }

        StringBuilder out = new StringBuilder(s.length());
        int nextWord = words.size() - 1;
        for (Token token : tokens) {
            out.append(token.isDelimiter() ? token.text() : words.get(nextWord--));
        }
        return out.toString();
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
        String[][] testCases = {
            {"hello/world:here", "/:", "here/world:hello"},
            {"hello/world:here/", "/:", "here/world:hello/"},     // trailing delimiter
            {"hello//world:here", "/:", "here//world:hello"},     // consecutive delimiters
            {"/hello:world", "/:", "/world:hello"},               // leading delimiter
            {"", "/:", ""},
            {"abc", "/:", "abc"},                                 // no delimiters at all
            {"//", "/:", "//"},                                   // only delimiters
            {"a b,c", " ,", "c b,a"},
        };

        for (int i = 0; i < testCases.length; i++) {
            String[] tc = testCases[i];
            String result = reverseWordsKeepDelimiters(tc[0], tc[1]);
            check(i + 1, result.equals(tc[2]), "s=\"" + tc[0] + "\", delimiters=\"" + tc[1] + "\" | Expected: \""
                    + tc[2] + "\", Got: \"" + result + "\"");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
