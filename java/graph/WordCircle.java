/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class WordCircle {

    private WordCircle() {
    }

    private record Step(int letter, int via) {
    }

    /**
     * Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
     * points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
     * edge exactly once. Such a circuit exists exactly when
     * <ol>
     * <li>every letter has as many words starting with it as ending with it (in-degree equals out-degree),
     * and</li>
     * <li>all the words are connected to one another through shared letters.</li>
     * </ol>
     * When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
     * the start, because degrees balance), and splice in sub-loops while backing out.
     *
     * <p>Returns the words in circle order (the last word's final letter equals the first word's first letter),
     * or null if no circle exists. The circle starts with the first word of the input. An empty list returns
     * null (there is nothing to form a circle with), and an empty (or null) string in the list raises
     * {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n) edges and letters
     * <p>Space Complexity: O(n)
     */
    public static List<String> wordCircle(List<String> words) {
        for (String word : words) {
            if (word == null || word.isEmpty()) {
                throw new IllegalArgumentException("words must not be empty");
            }
        }
        if (words.isEmpty()) {
            return null;
        }

        Map<Integer, Integer> balance = new HashMap<>();
        Map<Integer, List<Integer>> adjacent = new HashMap<>();
        for (int index = 0; index < words.size(); index++) {
            String word = words.get(index);
            int first = word.codePointAt(0);
            int last = word.codePointBefore(word.length());
            balance.merge(first, 1, Integer::sum);
            balance.merge(last, -1, Integer::sum);
            adjacent.computeIfAbsent(first, k -> new ArrayList<>()).add(index);
        }
        for (int value : balance.values()) {
            if (value != 0) {
                return null;
            }
        }

        Deque<Step> stack = new ArrayDeque<>();
        stack.push(new Step(words.get(0).codePointAt(0), -1));
        List<Integer> circuit = new ArrayList<>();
        while (!stack.isEmpty()) {
            Step top = stack.peek();
            List<Integer> unused = adjacent.get(top.letter());
            if (unused != null && !unused.isEmpty()) {
                int index = unused.remove(unused.size() - 1);
                String word = words.get(index);
                stack.push(new Step(word.codePointBefore(word.length()), index));
            } else {
                stack.pop();
                if (top.via() != -1) {
                    circuit.add(top.via());
                }
            }
        }

        if (circuit.size() != words.size()) {
            return null;                              // some words are not connected to the rest
        }
        List<String> result = new ArrayList<>();
        for (int i = circuit.size() - 1; i >= 0; i--) {
            result.add(words.get(circuit.get(i)));
        }
        return result;
    }

    public static boolean canFormCircle(List<String> words) {
        return wordCircle(words) != null;
    }

    /** Independent oracle: try every ordering of the words and test the circle condition. */
    public static boolean canFormCircleBruteForce(List<String> words) {
        if (words.isEmpty()) {
            return false;
        }
        return anyOrderingCloses(words, new ArrayList<>(), new boolean[words.size()]);
    }

    private static boolean anyOrderingCloses(List<String> words, List<String> order, boolean[] used) {
        int n = words.size();
        if (order.size() == n) {
            for (int i = 0; i < n; i++) {
                String current = order.get(i);
                String next = order.get((i + 1) % n);
                if (current.codePointBefore(current.length()) != next.codePointAt(0)) {
                    return false;
                }
            }
            return true;
        }
        for (int i = 0; i < n; i++) {
            if (!used[i]) {
                used[i] = true;
                order.add(words.get(i));
                boolean found = anyOrderingCloses(words, order, used);
                order.remove(order.size() - 1);
                used[i] = false;
                if (found) {
                    return true;
                }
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

    private static boolean isValidCircle(List<String> words, List<String> circle) {
        List<String> sortedWords = new ArrayList<>(words);
        List<String> sortedCircle = new ArrayList<>(circle);
        java.util.Collections.sort(sortedWords);
        java.util.Collections.sort(sortedCircle);
        if (!sortedWords.equals(sortedCircle)) {
            return false;
        }
        for (int i = 0; i < circle.size(); i++) {
            String current = circle.get(i);
            String next = circle.get((i + 1) % circle.size());
            if (current.charAt(current.length() - 1) != next.charAt(0)) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        List<String> words = List.of("chair", "height", "racket", "touch", "tunic");
        List<String> circle = wordCircle(words);
        boolean ok = circle != null && isValidCircle(words, circle) && circle.get(0).equals("chair");
        check(1, ok, "prompt example | Got: " + circle);

        check(2, wordCircle(List.of("ab", "bc", "cd")) == null,
                "a chain that does not close | Expected: null");
        check(3, wordCircle(List.of("ab", "bc", "ca")) != null, "a triangle of letters | Expected: a circle");
        check(4, List.of("aba").equals(wordCircle(List.of("aba"))),
                "a word that starts and ends with the same letter is a circle by itself");
        check(5, wordCircle(List.of("ab")) == null, "a lone word with different ends | Expected: null");
        check(6, wordCircle(List.of()) == null, "empty list | Expected: null");

        // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
        check(7, wordCircle(List.of("ab", "ba", "cd", "dc")) == null, "balanced degrees but disconnected | Expected: null");

        words = List.of("ab", "ba", "ab", "ba");
        circle = wordCircle(words);
        check(8, circle != null && isValidCircle(words, circle), "repeated words are used once each | Got: " + circle);

        // A figure of eight: two loops sharing the letter 'a' must be spliced together.
        words = List.of("ab", "ba", "ac", "ca");
        circle = wordCircle(words);
        check(9, circle != null && isValidCircle(words, circle),
                "two loops through one letter are spliced into one circle | Got: " + circle);

        boolean raised = false;
        try {
            wordCircle(List.of("ab", ""));
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(10, raised, "empty word raises IllegalArgumentException");

        java.util.Random rng = new java.util.Random(65);
        int bad = 0;
        Set<Boolean> outcomes = new HashSet<>();
        String firstBad = "";
        String alphabet = "abc";
        for (int round = 0; round < 500; round++) {
            int count = rng.nextInt(7);
            List<String> random = new ArrayList<>();
            for (int w = 0; w < count; w++) {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.nextInt(3);
                for (int c = 0; c < length; c++) {
                    sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
                }
                random.add(sb.toString());
            }
            List<String> found = wordCircle(random);
            outcomes.add(found != null);
            if ((found != null) != canFormCircleBruteForce(random) || (found != null && !isValidCircle(random, found))) {
                if (bad == 0) {
                    firstBad = random.toString();
                }
                bad++;
            }
        }
        check(11, bad == 0 && outcomes.equals(Set.of(true, false)),
                "500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: "
                        + bad + " " + firstBad);

        // Extra (beyond the Python suite): a long chain of words closing into one big circle.
        List<String> ring = new ArrayList<>();
        int size = 50_000;
        for (int i = 0; i < size; i++) {
            ring.add(Arrays.asList("a", "b", "c").get(i % 3) + Arrays.asList("b", "c", "a").get(i % 3));
        }
        check(12, size % 3 == 2 ? wordCircle(ring) == null : wordCircle(ring) != null && isValidCircle(ring, wordCircle(ring)),
                "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
