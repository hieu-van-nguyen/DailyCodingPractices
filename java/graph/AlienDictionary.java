/*
 * This problem was asked by Airbnb.
 *
 * You come across a dictionary of sorted words in a language you've never
 * seen before. Write a program that returns the correct order of letters in
 * this language.
 *
 * For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
 * return ['x', 'z', 'w', 'y']
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class AlienDictionary {

    private AlienDictionary() {
    }

    /**
     * Each pair of ADJACENT words reveals at most one ordering fact: at the first position where they differ,
     * the letter in the earlier word comes before the letter in the later one. Letters after that position say
     * nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
     * never compared with anything are still part of the language and are placed by their first appearance in
     * the words, which also decides ties between independent letters, so the output is deterministic.
     *
     * <p>Throws {@link IllegalArgumentException} for an impossible dictionary: a word followed by its own proper
     * prefix ("abc" before "ab" can't be sorted), or facts that contradict each other (a cycle).
     *
     * <p>Time Complexity: O(total characters)
     * <p>Space Complexity: O(alphabet size^2) in the worst case for edges
     */
    public static List<Character> alienOrder(List<String> words) {
        Map<Character, Integer> position = new LinkedHashMap<>();          // first-appearance order
        for (String word : words) {
            for (char ch : word.toCharArray()) {
                position.putIfAbsent(ch, position.size());
            }
        }
        List<Character> letters = new ArrayList<>(position.keySet());
        Map<Character, Set<Character>> after = new HashMap<>();
        Map<Character, Integer> inDegree = new HashMap<>();
        for (char ch : letters) {
            after.put(ch, new HashSet<>());
            inDegree.put(ch, 0);
        }

        for (int i = 0; i + 1 < words.size(); i++) {
            String earlier = words.get(i);
            String later = words.get(i + 1);
            int common = Math.min(earlier.length(), later.length());
            boolean differed = false;
            for (int j = 0; j < common; j++) {
                char a = earlier.charAt(j);
                char b = later.charAt(j);
                if (a != b) {
                    if (after.get(a).add(b)) {
                        inDegree.merge(b, 1, Integer::sum);
                    }
                    differed = true;
                    break;
                }
            }
            if (!differed && earlier.length() > later.length()) {
                throw new IllegalArgumentException("\"" + earlier + "\" cannot come before its own prefix \"" + later + "\"");
            }
        }

        ArrayDeque<Character> queue = new ArrayDeque<>();
        for (char ch : letters) {
            if (inDegree.get(ch) == 0) {
                queue.add(ch);
            }
        }
        List<Character> order = new ArrayList<>();
        while (!queue.isEmpty()) {
            char ch = queue.poll();
            order.add(ch);
            List<Character> successors = new ArrayList<>(after.get(ch));
            successors.sort((x, y) -> Integer.compare(position.get(x), position.get(y)));
            for (char next : successors) {
                int degree = inDegree.merge(next, -1, Integer::sum);
                if (degree == 0) {
                    queue.add(next);
                }
            }
        }

        if (order.size() != letters.size()) {
            throw new IllegalArgumentException("the ordering facts contradict each other");
        }
        return order;
    }

    /** Independent check: are the words in non-decreasing order when letters are ranked by {@code order}? */
    public static boolean isSortedUnder(List<String> words, List<Character> order) {
        Map<Character, Integer> rank = new HashMap<>();
        for (int i = 0; i < order.size(); i++) {
            rank.put(order.get(i), i);
        }
        for (int i = 0; i + 1 < words.size(); i++) {
            if (compareByRank(words.get(i), words.get(i + 1), rank) > 0) {
                return false;
            }
        }
        return true;
    }

    /** Lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python list comparison. */
    private static int compareByRank(String a, String b, Map<Character, Integer> rank) {
        int common = Math.min(a.length(), b.length());
        for (int i = 0; i < common; i++) {
            int c = Integer.compare(rank.get(a.charAt(i)), rank.get(b.charAt(i)));
            if (c != 0) {
                return c;
            }
        }
        return Integer.compare(a.length(), b.length());
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<Character> chars(String s) {
        List<Character> result = new ArrayList<>();
        for (char ch : s.toCharArray()) {
            result.add(ch);
        }
        return result;
    }

    public static void main(String[] args) {
        List<String> words = List.of("xww", "wxyz", "wxyw", "ywx", "ywz");
        List<Character> result = alienOrder(words);
        check(1, result.equals(chars("xzwy")), "prompt example | Expected: [x, z, w, y], Got: " + result);

        check(2, alienOrder(List.of()).isEmpty(), "no words");
        check(3, alienOrder(List.of("abc")).equals(chars("abc")), "one word: letters in order of appearance");

        List<String> classic = List.of("wrt", "wrf", "er", "ett", "rftt");
        result = alienOrder(classic);
        boolean ok = result.equals(chars("wertf")) && isSortedUnder(classic, result);
        check(4, ok, "classic example | Expected: [w, e, r, t, f], Got: " + result);

        result = alienOrder(List.of("abc", "abd"));
        check(5, result.equals(chars("abcd")), "only c < d is known; the rest keeps first-appearance order | Got: " + result);

        result = alienOrder(List.of("ab", "abc"));
        check(6, result.equals(chars("abc")), "a prefix may come before the longer word | Got: " + result);

        String[] names = {"a word before its own prefix", "a cycle (a < b < a)", "a three-letter cycle"};
        List<List<String>> impossible = List.of(List.of("abc", "ab"), List.of("ab", "ba", "ab"), List.of("a", "b", "c", "a"));
        for (int i = 0; i < impossible.size(); i++) {
            boolean threw = false;
            try {
                alienOrder(impossible.get(i));
            } catch (IllegalArgumentException e) {
                threw = true;
            }
            check(7 + i, threw, names[i] + " raises IllegalArgumentException");
        }

        Random rng = new Random(45);
        int bad = 0;
        for (int round = 0; round < 400; round++) {
            List<Character> shuffled = chars("abcdef");
            Collections.shuffle(shuffled, rng);
            List<Character> alphabet = new ArrayList<>(shuffled.subList(0, rng.nextInt(6) + 1));
            Map<Character, Integer> rank = new HashMap<>();
            for (int i = 0; i < alphabet.size(); i++) {
                rank.put(alphabet.get(i), i);
            }
            Set<String> generated = new LinkedHashSet<>();
            int wordCount = rng.nextInt(9);
            for (int w = 0; w < wordCount; w++) {
                StringBuilder sb = new StringBuilder();
                int len = rng.nextInt(4) + 1;
                for (int c = 0; c < len; c++) {
                    sb.append(alphabet.get(rng.nextInt(alphabet.size())));
                }
                generated.add(sb.toString());
            }
            List<String> sortedWords = new ArrayList<>(generated);
            sortedWords.sort((x, y) -> compareByRank(x, y, rank));
            List<Character> order = alienOrder(sortedWords);
            Set<Character> used = new TreeSet<>();
            for (String w : sortedWords) {
                for (char ch : w.toCharArray()) {
                    used.add(ch);
                }
            }
            List<Character> sortedOrder = new ArrayList<>(order);
            Collections.sort(sortedOrder);
            if (!sortedOrder.equals(new ArrayList<>(used)) || !isSortedUnder(sortedWords, order)) {
                bad++;
            }
        }
        check(10, bad == 0, "400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
