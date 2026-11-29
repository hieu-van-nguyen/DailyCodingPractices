/*
 * This problem was asked by Nest.
 *
 * Create a basic sentence checker that takes in a stream of characters and
 * determines whether they form valid sentences. If a sentence is valid, the
 * program should print it out.
 *
 * We can consider a sentence valid if it conforms to the following rules:
 *
 * The sentence must start with a capital letter, followed by a lowercase
 * letter or a space.
 * All other characters must be lowercase letters, separators (,,;,:) or
 * terminal marks (.,?,!, and the interrobang U+203D).
 * There must be a single space between each word.
 * The sentence must end with a terminal mark immediately following a word.
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.regex.Pattern;

public final class SentenceChecker {

    private SentenceChecker() {
    }

    public static final String TERMINAL_MARKS = ".?!\u203D";
    public static final String SEPARATORS = ",;:";

    /**
     * The grammar as a regular expression, kept as an independent oracle for {@link #isValidSentence}: a capital
     * letter that is followed by lowercase letters, or by a space when it is a one-letter word; then any number
     * of (optional separator, single space, lowercase word); then the terminal mark.
     */
    public static final Pattern SENTENCE = Pattern.compile(
            "[A-Z](?:[a-z]+|(?= ))(?:[,;:]? [a-z]+)*[.?!\u203D]");

    /**
     * True if {@code text} (ending with its terminal mark) satisfies every rule. This is a hand-written
     * linear-time scan of the same grammar as {@link #SENTENCE} (a regex with a repeated group can overflow the
     * stack on very long sentences in Java).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isValidSentence(String text) {
        int n = text.length();
        if (n < 2 || text.charAt(0) < 'A' || text.charAt(0) > 'Z') {
            return false;
        }
        int i = 1;
        int start = i;
        while (i < n && isLower(text.charAt(i))) {
            i++;
        }
        if (i == start && !(i < n && text.charAt(i) == ' ')) {
            return false;                       // a capital must be followed by a lowercase letter or a space
        }
        while (true) {
            if (i == n - 1 && TERMINAL_MARKS.indexOf(text.charAt(i)) >= 0) {
                return true;
            }
            if (i < n && SEPARATORS.indexOf(text.charAt(i)) >= 0) {
                i++;
            }
            if (i >= n || text.charAt(i) != ' ') {
                return false;
            }
            i++;
            int wordStart = i;
            while (i < n && isLower(text.charAt(i))) {
                i++;
            }
            if (i == wordStart) {
                return false;
            }
        }
    }

    private static boolean isLower(char c) {
        return c >= 'a' && c <= 'z';
    }

    /** Python's str.isspace() equivalent for the characters that matter here. */
    private static boolean isSpace(char c) {
        return Character.isWhitespace(c) || Character.isSpaceChar(c) || c == '\u0085';
    }

    /**
     * Reads a stream of characters (consumed one at a time) and yields each valid sentence as soon as its
     * terminal mark arrives; the returned iterator is lazy and never reads past that mark.
     *
     * <p>The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is
     * skipped. A candidate that breaks a rule is simply discarded (and the checker carries on with what follows
     * it). Text that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is
     * held in memory at a time.
     *
     * <p>Time Complexity: O(total characters)
     * <p>Space Complexity: O(length of the longest candidate)
     */
    public static Iterator<String> validSentences(Iterator<Character> characters) {
        return new Iterator<>() {
            private String pending = null;

            @Override
            public boolean hasNext() {
                if (pending == null) {
                    pending = advance();
                }
                return pending != null;
            }

            @Override
            public String next() {
                if (!hasNext()) {
                    throw new NoSuchElementException();
                }
                String result = pending;
                pending = null;
                return result;
            }

            private String advance() {
                StringBuilder buffer = new StringBuilder();
                while (characters.hasNext()) {
                    char c = characters.next();
                    if (buffer.length() == 0 && isSpace(c)) {
                        continue;
                    }
                    buffer.append(c);
                    if (TERMINAL_MARKS.indexOf(c) >= 0) {
                        String candidate = buffer.toString();
                        buffer.setLength(0);
                        if (isValidSentence(candidate)) {
                            return candidate;
                        }
                    }
                }
                return null;
            }
        };
    }

    /** Convenience overload for text that is already in memory. */
    public static Iterator<String> validSentences(CharSequence characters) {
        return validSentences(new Iterator<Character>() {
            private int index = 0;

            @Override
            public boolean hasNext() {
                return index < characters.length();
            }

            @Override
            public Character next() {
                return characters.charAt(index++);
            }
        });
    }

    /** Prints each valid sentence from the stream to {@code out}, as the prompt asks. */
    public static void checkStream(Iterator<Character> characters, PrintStream out) {
        Iterator<String> sentences = validSentences(characters);
        while (sentences.hasNext()) {
            out.println(sentences.next());
        }
    }

    /** Prints each valid sentence from the text to standard output. */
    public static void checkStream(CharSequence characters) {
        Iterator<String> sentences = validSentences(characters);
        while (sentences.hasNext()) {
            System.out.println(sentences.next());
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

    private static List<String> collect(Iterator<String> iterator) {
        List<String> result = new ArrayList<>();
        iterator.forEachRemaining(result::add);
        return result;
    }

    /** Escapes non-ASCII and control characters so the output does not depend on the console encoding. */
    private static String show(String text) {
        StringBuilder sb = new StringBuilder("'");
        for (char c : text.toCharArray()) {
            if (c == '\n') {
                sb.append("\\n");
            } else if (c < 32 || c > 126) {
                sb.append(String.format("\\u%04X", (int) c));
            } else {
                sb.append(c);
            }
        }
        return sb.append('\'').toString();
    }

    public static void main(String[] args) {
        String[] texts = {
            "Hello world.",
            "hello world.",                                     // must start with a capital
            "Hello  world.",                                    // two spaces
            "Hello world",                                      // never terminated
            "Hello, world!",
            "Hello world .",                                    // the mark must follow a word directly
            "Is it? Yes it is!",
            "bad one. Good one.",
            "Ok\u203D",
            "I am here.",                                       // a one-letter first word, then a space
            "A.",                                               // a capital must be followed by a lowercase letter or a space
            "Hello World.",                                     // a capital inside a sentence
            "One; two: three, four.",
            "Hi.Bye.",
            "Hello world.\nSecond line here!",
            "Hello1 world.",                                    // digits are not allowed
            "Hello ,world.",                                    // a separator belongs right after a word
            "Wait... what.",                                    // "Wait." is a sentence; ".." and " what." are not
        };
        String[][] expecteds = {
            {"Hello world."}, {}, {}, {}, {"Hello, world!"}, {}, {"Is it?", "Yes it is!"}, {"Good one."}, {"Ok\u203D"},
            {"I am here."}, {}, {}, {"One; two: three, four."}, {"Hi.", "Bye."},
            {"Hello world.", "Second line here!"}, {}, {}, {"Wait."},
        };

        int testNumber = 0;
        for (int i = 0; i < texts.length; i++) {
            testNumber++;
            List<String> result = collect(validSentences(texts[i]));
            List<String> expected = Arrays.asList(expecteds[i]);
            check(testNumber, result.equals(expected), show(texts[i]) + " | Expected: " + show(expected.toString())
                    + ", Got: " + show(result.toString()));
        }

        testNumber++;
        String streamText = "Streams work. So do generators!";
        Iterator<Character> oneShot = new Iterator<>() {
            private int index = 0;

            @Override
            public boolean hasNext() {
                return index < streamText.length();
            }

            @Override
            public Character next() {
                return streamText.charAt(index++);
            }
        };
        boolean ok = collect(validSentences(oneShot)).equals(List.of("Streams work.", "So do generators!"));
        check(testNumber, ok, "the input may be a one-shot iterator of characters");

        testNumber++;
        ByteArrayOutputStream captured = new ByteArrayOutputStream();
        PrintStream capture = new PrintStream(captured, true);
        Iterator<Character> source = charIterator("First one. second one. Third one?", null);
        checkStream(source, capture);
        String expectedOutput = "First one." + System.lineSeparator() + "Third one?" + System.lineSeparator();
        check(testNumber, captured.toString().equals(expectedOutput), "checkStream prints only the valid sentences");

        testNumber++;
        int[] read = {0};
        Iterator<String> iterator = validSentences(charIterator("Early one. Late", read));
        String first = iterator.next();
        check(testNumber, first.equals("Early one.") && read[0] == "Early one.".length(),
                "a sentence is yielded as soon as its mark arrives, without reading further | Read " + read[0]
                        + " characters");

        testNumber++;
        Random rng = new Random(1234);
        String[] tokens = {"A", "I", "Hi", "ab", "a", "x", " ", " ", ", ", "; ", ".", "?", "!", "\u203D", "B", ",", "1"};
        int bad = 0;
        int valid = 0;
        for (int round = 0; round < 20000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(9);
            for (int i = 0; i < length; i++) {
                sb.append(tokens[rng.nextInt(tokens.length)]);
            }
            String text = sb.toString();
            boolean fast = isValidSentence(text);
            if (fast) {
                valid++;
            }
            if (fast != SENTENCE.matcher(text).matches()) {
                bad++;
            }
        }
        check(testNumber, bad == 0 && valid > 30, "20000 seeded random strings: the linear scan agrees with the "
                + "regular-expression grammar (" + valid + " valid) | Bad: " + bad);

        testNumber++;
        StringBuilder longSentence = new StringBuilder("Many");
        for (int i = 0; i < 200_000; i++) {
            longSentence.append(" word");
        }
        longSentence.append('.');
        check(testNumber, collect(validSentences(longSentence)).size() == 1,
                "a 200000-word sentence is validated without stack overflow");

        if (failures > 0) {
            System.exit(1);
        }
    }

    /** One-shot character iterator; if {@code counter} is non-null it counts the characters handed out. */
    private static Iterator<Character> charIterator(String text, int[] counter) {
        return new Iterator<>() {
            private int index = 0;

            @Override
            public boolean hasNext() {
                return index < text.length();
            }

            @Override
            public Character next() {
                if (counter != null) {
                    counter[0]++;
                }
                return text.charAt(index++);
            }
        };
    }
}
