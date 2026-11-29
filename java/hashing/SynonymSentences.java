/*
 * This problem was asked by Google.
 *
 * You are given a set of synonyms, such as (big, large) and (eat, consume).
 *
 * Using this set, determine if two sentences with the same number of words
 * are equivalent.
 *
 * For example, the following two sentences are equivalent:
 *
 * "He wants to eat food."
 * "He wants to consume food."
 * Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
 * consider the case of (coach, bus) and (coach, teacher).
 *
 * Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
 * c)?
 *
 * (Synonym pairs are passed as a String[][] of two-element arrays; equivalentTransitive answers the follow-up.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class SynonymSentences {

    private SynonymSentences() {
    }

    private static final Pattern WORD = Pattern.compile("[a-z0-9']+");

    /** Lower-cased words of a sentence; punctuation is dropped ("food." is "food"). */
    public static List<String> wordsOf(String sentence) {
        List<String> words = new ArrayList<>();
        Matcher matcher = WORD.matcher(sentence.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            words.add(matcher.group());
        }
        return words;
    }

    /** Unordered pair key: the two lower-cased words in sorted order. */
    private static List<String> pairKey(String a, String b) {
        return a.compareTo(b) <= 0 ? List.of(a, b) : List.of(b, a);
    }

    private static Set<List<String>> pairs(String[][] synonyms) {
        Set<List<String>> result = new HashSet<>();
        for (String[] pair : synonyms) {
            result.add(pairKey(pair[0].toLowerCase(Locale.ROOT), pair[1].toLowerCase(Locale.ROOT)));
        }
        return result;
    }

    /**
     * Two sentences are equivalent when they have the same number of words and, position by position, the two
     * words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
     * (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
     * pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
     * symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
     *
     * <p>Time Complexity: O(S + n), S = number of synonym pairs, n = words
     * <p>Space Complexity: O(S)
     */
    public static boolean equivalent(String first, String second, String[][] synonyms) {
        Set<List<String>> pairs = pairs(synonyms);
        List<String> a = wordsOf(first);
        List<String> b = wordsOf(second);
        if (a.size() != b.size()) {
            return false;
        }
        for (int i = 0; i < a.size(); i++) {
            String x = a.get(i);
            String y = b.get(i);
            if (!x.equals(y) && !pairs.contains(pairKey(x, y))) {
                return false;
            }
        }
        return true;
    }

    private static final class UnionFind {
        private final Map<String, String> parent = new HashMap<>();

        String find(String item) {
            parent.putIfAbsent(item, item);
            String root = item;
            while (!parent.get(root).equals(root)) {
                root = parent.get(root);
            }
            String current = item;
            while (!parent.get(current).equals(root)) {
                String next = parent.get(current);
                parent.put(current, root);
                current = next;
            }
            return root;
        }

        void union(String a, String b) {
            parent.put(find(a), find(b));
        }
    }

    /**
     * The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
     * groups of mutual synonyms. A union-find structure merges the words of every pair into one group
     * (near-constant time per operation, no graph search needed), and two words match when they have the same
     * group representative. Everything else is as above.
     *
     * <p>Time Complexity: O((S + n) * alpha)
     * <p>Space Complexity: O(S)
     */
    public static boolean equivalentTransitive(String first, String second, String[][] synonyms) {
        UnionFind groups = new UnionFind();
        for (String[] pair : synonyms) {
            groups.union(pair[0].toLowerCase(Locale.ROOT), pair[1].toLowerCase(Locale.ROOT));
        }
        List<String> xWords = wordsOf(first);
        List<String> yWords = wordsOf(second);
        if (xWords.size() != yWords.size()) {
            return false;
        }
        for (int i = 0; i < xWords.size(); i++) {
            String x = xWords.get(i);
            String y = yWords.get(i);
            if (!x.equals(y) && !groups.find(x).equals(groups.find(y))) {
                return false;
            }
        }
        return true;
    }

    /** Independent oracle: build the synonym graph and either look at direct neighbours or search for a path. */
    public static boolean equivalentByGraphSearch(String first, String second, String[][] synonyms, boolean transitive) {
        Map<String, Set<String>> graph = new HashMap<>();
        for (String[] pair : synonyms) {
            String a = pair[0].toLowerCase(Locale.ROOT);
            String b = pair[1].toLowerCase(Locale.ROOT);
            graph.computeIfAbsent(a, s -> new HashSet<>()).add(b);
            graph.computeIfAbsent(b, s -> new HashSet<>()).add(a);
        }
        List<String> a = wordsOf(first);
        List<String> b = wordsOf(second);
        if (a.size() != b.size()) {
            return false;
        }
        for (int i = 0; i < a.size(); i++) {
            if (!related(graph, a.get(i), b.get(i), transitive)) {
                return false;
            }
        }
        return true;
    }

    private static boolean related(Map<String, Set<String>> graph, String x, String y, boolean transitive) {
        if (x.equals(y)) {
            return true;
        }
        if (!transitive) {
            return graph.getOrDefault(x, Set.of()).contains(y);
        }
        Set<String> seen = new HashSet<>(List.of(x));
        Deque<String> stack = new ArrayDeque<>(List.of(x));
        while (!stack.isEmpty()) {
            for (String neighbour : graph.getOrDefault(stack.pop(), Set.of())) {
                if (neighbour.equals(y)) {
                    return true;
                }
                if (seen.add(neighbour)) {
                    stack.push(neighbour);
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

    public static void main(String[] args) {
        String[][] synonyms = {{"big", "large"}, {"eat", "consume"}};
        String first = "He wants to eat food.";
        String second = "He wants to consume food.";
        check(1, equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true");
        check(2, equivalent(second, first, synonyms), "the relation is symmetric");
        check(3, equivalent("A big dog.", "A large dog.", synonyms) && !equivalent("A big dog.", "A tiny dog.", synonyms),
                "big / large works, big / tiny does not");
        check(4, !equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent");
        check(5, equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored");
        check(6, equivalent("same words", "same words", new String[0][]) && equivalent("", "", new String[0][]),
                "identical sentences need no synonyms; two empty sentences match");

        String[][] coach = {{"coach", "bus"}, {"coach", "teacher"}};
        boolean direct = equivalent("take the bus", "take the teacher", coach);
        boolean transitive = equivalentTransitive("take the bus", "take the teacher", coach);
        check(7, !direct && transitive,
                "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up");
        check(8, equivalent("a coach", "a bus", coach) && equivalent("a coach", "a teacher", coach)
                        && equivalentTransitive("a bus", "a coach", coach),
                "the listed pairs themselves work in both versions");

        String[][] chain = {{"a", "b"}, {"b", "c"}, {"c", "d"}};
        check(9, equivalentTransitive("a", "d", chain) && !equivalent("a", "d", chain),
                "a chain a-b-c-d links a and d only in the transitive version");

        Random rng = new Random(152);
        String[] vocabulary = new String[8];
        for (int i = 0; i < vocabulary.length; i++) {
            vocabulary[i] = "w" + i;
        }
        int bad = 0;
        for (int round = 0; round < 1500; round++) {
            String[][] pairs = new String[rng.nextInt(7)][];
            for (int p = 0; p < pairs.length; p++) {
                int i = rng.nextInt(vocabulary.length);
                int j = rng.nextInt(vocabulary.length - 1);
                if (j >= i) {
                    j++;                                   // two distinct words, like sampling without replacement
                }
                pairs[p] = new String[]{vocabulary[i], vocabulary[j]};
            }
            String s1 = randomSentence(rng, vocabulary);
            String s2 = randomSentence(rng, vocabulary);
            if (equivalent(s1, s2, pairs) != equivalentByGraphSearch(s1, s2, pairs, false)
                    || equivalentTransitive(s1, s2, pairs) != equivalentByGraphSearch(s1, s2, pairs, true)) {
                bad++;
            }
        }
        check(10, bad == 0, "1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static String randomSentence(Random rng, String[] vocabulary) {
        int count = rng.nextInt(4);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < count; i++) {
            sb.append(i > 0 ? " " : "").append(vocabulary[rng.nextInt(vocabulary.length)]);
        }
        return sb.toString();
    }
}
