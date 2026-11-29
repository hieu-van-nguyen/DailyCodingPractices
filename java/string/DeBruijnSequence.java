/*
 * This problem was asked by LinkedIn.
 *
 * Given a set of characters C and an integer k, a De Bruijn sequence is a
 * cyclic sequence in which every possible k-length string of characters in C
 * occurs exactly once.
 *
 * For example, suppose C = {0, 1} and k = 3. Then our sequence should
 * contain the substrings {'000', '001', '010', '011', '100', '101', '110',
 * '111'}, and one possible solution would be 00010111.
 *
 * Create an algorithm that finds a De Bruijn sequence.
 */

import java.util.HashSet;
import java.util.Set;
import java.util.TreeSet;

public final class DeBruijnSequence {

    private DeBruijnSequence() {
    }

    /**
     * The classic recursive construction from Lyndon words (the Fredricksen-Kessler-Maiorana algorithm). The
     * sequence is the concatenation, in lexicographic order, of every Lyndon word (a word strictly smaller than
     * all of its rotations) whose length divides k. The recursion below generates exactly those words:
     * {@code work[1..t]} is the word under construction, {@code period} the length of the Lyndon prefix it
     * repeats, and a full-length word is emitted only when its period divides k. The result has length
     * |alphabet|^k and, read cyclically, contains each possible k-letter word exactly once.
     *
     * <p>{@code alphabet} is a string of single characters (duplicates are ignored; the characters are used in
     * sorted order), and k >= 1 ({@link IllegalArgumentException} for an empty alphabet or k < 1). Returns the
     * sequence as a string. For "01" and k = 3 this is exactly the prompt's 00010111.
     *
     * <p>Time Complexity: O(|alphabet|^k) to produce the output
     * <p>Space Complexity: O(k) recursion plus the output
     */
    public static String deBruijn(String alphabet, int k) {
        TreeSet<Character> sorted = new TreeSet<>();
        for (char c : alphabet.toCharArray()) {
            sorted.add(c);
        }
        if (sorted.isEmpty()) {
            throw new IllegalArgumentException("alphabet must not be empty");
        }
        if (k < 1) {
            throw new IllegalArgumentException("k must be at least 1");
        }
        char[] symbols = new char[sorted.size()];
        int index = 0;
        for (char c : sorted) {
            symbols[index++] = c;
        }

        int[] work = new int[symbols.length * k + 1];
        StringBuilder sequence = new StringBuilder();
        build(1, 1, k, symbols, work, sequence);
        return sequence.toString();
    }

    private static void build(int t, int period, int k, char[] symbols, int[] work, StringBuilder sequence) {
        if (t > k) {
            if (k % period == 0) {
                for (int i = 1; i <= period; i++) {
                    sequence.append(symbols[work[i]]);
                }
            }
            return;
        }
        work[t] = work[t - period];
        build(t + 1, period, k, symbols, work, sequence);
        for (int symbol = work[t - period] + 1; symbol < symbols.length; symbol++) {
            work[t] = symbol;
            build(t + 1, t, k, symbols, work, sequence);
        }
    }

    /** Independent check: every cyclic window of length k is distinct, and there are |alphabet|^k of them. */
    public static boolean coversEveryWordOnce(String sequence, String alphabet, int k) {
        Set<Character> letters = new HashSet<>();
        for (char c : alphabet.toCharArray()) {
            letters.add(c);
        }
        long expected = 1;
        for (int i = 0; i < k; i++) {
            expected *= letters.size();
        }
        int length = sequence.length();
        if (length != expected) {
            return false;
        }
        Set<String> windows = new HashSet<>();
        for (int i = 0; i < length; i++) {
            StringBuilder window = new StringBuilder();
            for (int j = 0; j < k; j++) {
                char c = sequence.charAt((i + j) % length);
                if (!letters.contains(c)) {
                    return false;
                }
                window.append(c);
            }
            windows.add(window.toString());
        }
        return windows.size() == expected;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean throwsIllegalArgument(String alphabet, int k) {
        try {
            deBruijn(alphabet, k);
            return false;
        } catch (IllegalArgumentException e) {
            return true;
        }
    }

    public static void main(String[] args) {
        String result = deBruijn("01", 3);
        check(1, result.equals("00010111"), "prompt example | Expected: 00010111, Got: " + result);

        result = deBruijn("01", 1);
        check(2, result.equals("01"), "k = 1 lists the alphabet | Got: " + result);

        result = deBruijn("ab", 2);
        check(3, result.equals("aabb"), "two letters, k = 2 | Got: " + result);

        result = deBruijn("a", 4);
        check(4, result.equals("a") && coversEveryWordOnce(result, "a", 4), "a one-letter alphabet | Got: " + result);

        result = deBruijn("cba", 2);
        boolean ok = result.equals(deBruijn("abc", 2)) && coversEveryWordOnce(result, "abc", 2);
        check(5, ok, "the alphabet order of the input does not matter | Got: " + result);

        int bad = 0;
        for (String alphabet : new String[]{"01", "012", "0123", "abcde"}) {
            for (int k = 1; k <= 5; k++) {
                if (Math.pow(alphabet.length(), k) <= 4096 && !coversEveryWordOnce(deBruijn(alphabet, k), alphabet, k)) {
                    bad++;
                }
            }
        }
        check(6, bad == 0, "binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically"
                + " | Bad: " + bad);

        result = deBruijn("0123456789", 4);
        check(7, coversEveryWordOnce(result, "0123456789", 4),
                "a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: " + result.length());

        check(8, throwsIllegalArgument("", 2), "alphabet='', k=2 raises IllegalArgumentException");
        check(9, throwsIllegalArgument("01", 0), "alphabet='01', k=0 raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
