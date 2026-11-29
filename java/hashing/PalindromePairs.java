/*
 * This problem was asked by Airbnb.
 *
 * Given a list of words, find all pairs of unique indices such that the
 * concatenation of the two words is a palindrome.
 *
 * For example, given the list ["code", "edoc", "da", "d"], return
 * [(0, 1), (1, 0), (2, 3)]
 *
 * (Each pair is returned as an int[]{i, j}; the result list is sorted.)
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class PalindromePairs {

    private PalindromePairs() {
    }

    private static boolean isPalindrome(String s) {
        for (int i = 0, j = s.length() - 1; i < j; i++, j--) {
            if (s.charAt(i) != s.charAt(j)) {
                return false;
            }
        }
        return true;
    }

    private static String reverse(String s) {
        return new StringBuilder(s).reverse().toString();
    }

    /**
     * Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
     * reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
     * lookup table).
     *
     * <p>For each word, try every split into (left, right). If {@code left} is itself a palindrome, then any
     * other word equal to reverse(right), placed <em>before</em> this word, completes a palindrome:
     * reverse(right) + left + right. Symmetrically, if {@code right} is a palindrome, a word equal to
     * reverse(left) placed <em>after</em> works: left + right + reverse(left). The lookup is a hash map from
     * word to index, so each candidate is O(1). Results are collected in a sorted set (some pairs are
     * discovered from both sides) and returned in order.
     *
     * <p>Time Complexity: O(n * k^2), where k is the maximum word length
     * <p>Space Complexity: O(n * k)
     */
    public static List<int[]> palindromePairs(List<String> words) {
        Map<String, Integer> indexOf = new HashMap<>();
        for (int i = 0; i < words.size(); i++) {
            indexOf.put(words.get(i), i);
        }
        Set<Long> pairs = new TreeSet<>();

        for (int i = 0; i < words.size(); i++) {
            String word = words.get(i);
            for (int cut = 0; cut <= word.length(); cut++) {
                String left = word.substring(0, cut);
                String right = word.substring(cut);
                if (isPalindrome(left)) {
                    Integer j = indexOf.get(reverse(right));
                    if (j != null && j != i) {
                        pairs.add(encode(j, i));
                    }
                }
                if (isPalindrome(right)) {
                    Integer j = indexOf.get(reverse(left));
                    if (j != null && j != i) {
                        pairs.add(encode(i, j));
                    }
                }
            }
        }
        return decode(pairs);
    }

    /** Independent O(n^2 * k) oracle used only to cross-check small inputs. */
    public static List<int[]> palindromePairsBruteForce(List<String> words) {
        Set<Long> pairs = new TreeSet<>();
        for (int i = 0; i < words.size(); i++) {
            for (int j = 0; j < words.size(); j++) {
                if (i != j && isPalindrome(words.get(i) + words.get(j))) {
                    pairs.add(encode(i, j));
                }
            }
        }
        return decode(pairs);
    }

    private static long encode(int i, int j) {
        return ((long) i << 32) | j;
    }

    private static List<int[]> decode(Set<Long> sortedPairs) {
        List<int[]> result = new ArrayList<>();
        for (long pair : sortedPairs) {
            result.add(new int[]{(int) (pair >> 32), (int) pair});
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

    private static String show(List<int[]> pairs) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < pairs.size(); i++) {
            sb.append(i > 0 ? ", " : "").append('(').append(pairs.get(i)[0]).append(", ").append(pairs.get(i)[1]).append(')');
        }
        return sb.append(']').toString();
    }

    public static void main(String[] args) {
        List<List<String>> inputs = List.of(
                List.of("code", "edoc", "da", "d"),
                List.of(),
                List.of("a"),
                List.of("abc"),
                List.of("bat", "tab", "cat"),
                List.of("abcd", "dcba", "lls", "s", "sssll"),
                List.of("a", ""),               // the empty word pairs with any palindrome, both orders
                List.of("race", "car"));        // only one direction works: racecar, not carrace
        String[] expecteds = {"[(0, 1), (1, 0), (2, 3)]", "[]", "[]", "[]", "[(0, 1), (1, 0)]",
            "[(0, 1), (1, 0), (2, 4), (3, 2)]", "[(0, 1), (1, 0)]", "[(0, 1)]"};

        int number = 0;
        for (int i = 0; i < inputs.size(); i++) {
            number++;
            String result = show(palindromePairs(inputs.get(i)));
            check(number, result.equals(expecteds[i]), "words=" + inputs.get(i) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(8);
        int mismatches = 0;
        String alphabet = "ab";
        for (int round = 0; round < 300; round++) {
            Set<String> pool = new HashSet<>();
            int draws = rng.nextInt(9);
            for (int d = 0; d < draws; d++) {
                StringBuilder sb = new StringBuilder();
                int length = rng.nextInt(5);
                for (int c = 0; c < length; c++) {
                    sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
                }
                pool.add(sb.toString());
            }
            List<String> words = new ArrayList<>(pool);
            Collections.shuffle(words, rng);
            if (!show(palindromePairs(words)).equals(show(palindromePairsBruteForce(words)))) {
                mismatches++;
            }
        }
        check(number, mismatches == 0, "300 seeded random distinct-word lists match the brute-force oracle | Mismatches: " + mismatches);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
