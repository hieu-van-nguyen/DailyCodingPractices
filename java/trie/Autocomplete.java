/*
 * This problem was asked by Twitter.
 *
 * Implement an autocomplete system. That is, given a query string s and a set
 * of all possible query strings, return all strings in the set that have s as
 * a prefix.
 *
 * For example, given the query string de and the set of strings
 * [dog, deer, deal], return [deer, deal].
 *
 * Hint: Try preprocessing the dictionary into a more efficient data structure
 * to speed up queries.
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Autocomplete {

    private static final class TrieNode {
        final Map<Character, TrieNode> children = new LinkedHashMap<>();
        boolean isWord = false;
    }

    private final TrieNode root = new TrieNode();

    /**
     * Preprocesses the dictionary into a trie so a query only needs to walk down prefix.length() characters and
     * then collect everything below that node, instead of scanning every word.
     *
     * <p>Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
     * number of characters in all matches.
     * <p>Space Complexity: O(total characters) for the trie.
     */
    public Autocomplete(Collection<String> words) {
        if (words != null) {
            for (String word : words) {
                add(word);
            }
        }
    }

    public Autocomplete() {
        this(null);
    }

    public void add(String word) {
        TrieNode node = root;
        for (int i = 0; i < word.length(); i++) {
            node = node.children.computeIfAbsent(word.charAt(i), c -> new TrieNode());
        }
        node.isWord = true;
    }

    /** Returns every stored word that starts with the prefix (the empty prefix matches everything). */
    public List<String> query(String prefix) {
        TrieNode node = root;
        for (int i = 0; i < prefix.length(); i++) {
            node = node.children.get(prefix.charAt(i));
            if (node == null) {
                return new ArrayList<>();
            }
        }

        List<String> matches = new ArrayList<>();
        collect(node, new StringBuilder(prefix), matches);
        return matches;
    }

    private void collect(TrieNode node, StringBuilder path, List<String> matches) {
        if (node.isWord) {
            matches.add(path.toString());
        }
        for (Map.Entry<Character, TrieNode> entry : node.children.entrySet()) {
            path.append(entry.getKey());
            collect(entry.getValue(), path, matches);
            path.setLength(path.length() - 1);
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

    private static List<String> sorted(List<String> list) {
        List<String> copy = new ArrayList<>(list);
        Collections.sort(copy);
        return copy;
    }

    public static void main(String[] args) {
        List<String> words = List.of("dog", "deer", "deal");
        Autocomplete ac = new Autocomplete(words);

        String[] prefixes = {"de", "d", "dog", "cat", ""};
        List<List<String>> expecteds = List.of(
                List.of("deal", "deer"),
                List.of("deal", "deer", "dog"),
                List.of("dog"),
                List.of(),                          // no matches
                List.of("deal", "deer", "dog"));    // empty prefix matches everything

        int number = 0;
        for (int i = 0; i < prefixes.length; i++) {
            number++;
            List<String> result = sorted(ac.query(prefixes[i]));
            check(number, result.equals(sorted(expecteds.get(i))), "Prefix: '" + prefixes[i] + "' | Expected: "
                    + sorted(expecteds.get(i)) + ", Got: " + result);
        }

        Autocomplete grown = new Autocomplete(List.of("car", "car", "cart"));
        grown.add("cat");
        number++;
        check(number, sorted(grown.query("car")).equals(List.of("car", "cart")) && sorted(grown.query("ca")).size() == 3
                && grown.query("cars").isEmpty(), "duplicates are stored once, words can be added later, longer prefix misses");

        number++;
        check(number, new Autocomplete().query("").isEmpty() && new Autocomplete().query("a").isEmpty(),
                "an empty autocomplete returns nothing");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
