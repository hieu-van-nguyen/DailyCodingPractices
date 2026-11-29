/*
 * This problem was asked by Facebook.
 *
 * Given a start word, an end word, and a dictionary of valid words, find
 * the shortest transformation sequence from start to end such that only
 * one letter is changed at each step of the sequence, and each transformed
 * word exists in the dictionary. If there is no possible transformation,
 * return null. Each word in the dictionary have the same length as start
 * and end and is lowercase.
 *
 * For example, given start = "dog", end = "cat", and dictionary =
 * {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
 *
 * Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
 * "dar"}, return null as there is no possible transformation from dog to
 * cat
 */

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.util.Queue;
import java.util.Set;

public final class WordLadder {

    private WordLadder() {
    }

    /**
     * Breadth-first search over words, where two words are neighbours if they differ in exactly one letter and
     * the neighbour is in the dictionary. BFS reaches {@code end} along a shortest sequence, and parent links let
     * us rebuild it. The start word need not be in the dictionary; every later word (including {@code end}) must
     * be.
     *
     * <p>Several shortest sequences can exist; one of them is returned. start equals end returns [start].
     * Returns null if no sequence exists.
     *
     * <p>Time Complexity: O(n * L * 26), where n is the number of words and L the word length
     * <p>Space Complexity: O(n)
     */
    public static List<String> wordLadder(String start, String end, Collection<String> dictionary) {
        Set<String> words = new HashSet<>(dictionary);
        if (start.equals(end)) {
            return new ArrayList<>(List.of(start));
        }
        if (!words.contains(end)) {
            return null;
        }

        Map<String, String> parent = new HashMap<>();
        parent.put(start, null);
        Queue<String> queue = new ArrayDeque<>();
        queue.add(start);
        while (!queue.isEmpty()) {
            String word = queue.poll();
            char[] letters = word.toCharArray();
            for (int i = 0; i < letters.length; i++) {
                char original = letters[i];
                for (char letter = 'a'; letter <= 'z'; letter++) {
                    if (letter == original) {
                        continue;
                    }
                    letters[i] = letter;
                    String candidate = new String(letters);
                    if (words.contains(candidate) && !parent.containsKey(candidate)) {
                        parent.put(candidate, word);
                        if (candidate.equals(end)) {
                            List<String> path = new ArrayList<>();
                            for (String step = candidate; step != null; step = parent.get(step)) {
                                path.add(step);
                            }
                            Collections.reverse(path);
                            return path;
                        }
                        queue.add(candidate);
                    }
                }
                letters[i] = original;
            }
        }
        return null;
    }

    private static boolean isValidLadder(List<String> path, String start, String end, Set<String> dictionary) {
        if (!path.get(0).equals(start) || !path.get(path.size() - 1).equals(end)) {
            return false;
        }
        for (int i = 1; i < path.size(); i++) {
            if (!dictionary.contains(path.get(i))) {
                return false;
            }
        }
        for (int i = 0; i + 1 < path.size(); i++) {
            String x = path.get(i);
            String y = path.get(i + 1);
            if (x.length() != y.length()) {
                return false;
            }
            int differences = 0;
            for (int j = 0; j < x.length(); j++) {
                if (x.charAt(j) != y.charAt(j)) {
                    differences++;
                }
            }
            if (differences != 1) {
                return false;
            }
        }
        return true;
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
        List<String> result = wordLadder("dog", "cat", Set.of("dot", "dop", "dat", "cat"));
        check(1, List.of("dog", "dot", "dat", "cat").equals(result),
                "prompt example | Expected: [dog, dot, dat, cat], Got: " + result);

        result = wordLadder("dog", "cat", Set.of("dot", "tod", "dat", "dar"));
        check(2, result == null, "no transformation exists | Expected: null, Got: " + result);

        Set<String> dictionary = Set.of("hot", "dot", "dog", "lot", "log", "cog");
        result = wordLadder("hit", "cog", dictionary);
        boolean ok = result != null && result.size() == 5 && isValidLadder(result, "hit", "cog", dictionary);
        check(3, ok, "several shortest ladders exist: any valid 5-word one | Got: " + result);

        result = wordLadder("hit", "cog", Set.of("hot", "dot", "dog", "lot", "log"));
        check(4, result == null, "end word missing from the dictionary | Expected: null, Got: " + result);

        result = wordLadder("same", "same", Set.of());
        check(5, List.of("same").equals(result), "start equals end | Expected: [same], Got: " + result);

        result = wordLadder("cat", "cot", Set.of("cot"));
        check(6, List.of("cat", "cot").equals(result), "one step | Expected: [cat, cot], Got: " + result);

        // BFS must return the SHORTEST sequence even when a longer one exists.
        dictionary = Set.of("bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit");
        result = wordLadder("bat", "cat", dictionary);
        check(7, List.of("bat", "cat").equals(result),
                "shortest wins over a longer path | Expected: [bat, cat], Got: " + result);

        result = wordLadder("abc", "abd", Arrays.asList());
        check(8, result == null, "empty dictionary | Expected: null, Got: " + result);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
