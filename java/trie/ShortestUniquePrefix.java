/*
 * This problem was asked by Square.
 *
 * Given a list of words, return the shortest unique prefix of each word.
 * For example, given the list:
 *
 * dog
 * cat
 * apple
 * apricot
 * fish
 *
 * Return the list:
 *
 * d
 * c
 * app
 * apr
 * f
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class ShortestUniquePrefix {

    private ShortestUniquePrefix() {
    }

    private static final class Node {
        final Map<Character, Node> children = new HashMap<>();
        int passCount = 0;      // how many words go through this node
    }

    /**
     * Insert every word into a trie, counting how many words pass through each node. The shortest unique prefix of
     * a word is the path up to and including the first node that only that word passes through (passCount == 1).
     *
     * <p>If no such node exists -- the word is a prefix of another word (e.g. "app" next to "apple") or appears
     * twice -- it cannot be told apart by any proper prefix, so the whole word is returned. The input list is not
     * modified.
     *
     * <p>Time Complexity: O(total characters)
     * <p>Space Complexity: O(total characters)
     */
    public static List<String> shortestUniquePrefixes(List<String> words) {
        Node root = new Node();
        for (String word : words) {
            Node node = root;
            for (int i = 0; i < word.length(); i++) {
                node = node.children.computeIfAbsent(word.charAt(i), c -> new Node());
                node.passCount++;
            }
        }

        List<String> prefixes = new ArrayList<>();
        for (String word : words) {
            Node node = root;
            int end = word.length();
            for (int i = 0; i < word.length(); i++) {
                node = node.children.get(word.charAt(i));
                if (node.passCount == 1) {
                    end = i + 1;
                    break;
                }
            }
            prefixes.add(word.substring(0, end));
        }
        return prefixes;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int countStartingWith(List<String> words, String prefix) {
        int count = 0;
        for (String other : words) {
            if (other.startsWith(prefix)) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        List<List<String>> inputs = List.of(
                List.of("dog", "cat", "apple", "apricot", "fish"),
                List.of(),
                List.of("solo"),
                List.of("abc", "abd"),                // differ only at the last letter
                List.of("app", "apple"),              // a word that is a prefix of another keeps all of itself
                List.of("same", "same"),              // duplicates can't be told apart
                List.of("a", "b", "c"),
                List.of("zebra", "zoo", "zen"));
        List<List<String>> expecteds = List.of(
                List.of("d", "c", "app", "apr", "f"),
                List.of(),
                List.of("s"),
                List.of("abc", "abd"),
                List.of("app", "appl"),
                List.of("same", "same"),
                List.of("a", "b", "c"),
                List.of("zeb", "zo", "zen"));

        for (int i = 0; i < inputs.size(); i++) {
            List<String> words = inputs.get(i);
            List<String> snapshot = new ArrayList<>(words);
            List<String> result = shortestUniquePrefixes(words);
            boolean ok = result.equals(expecteds.get(i)) && words.equals(snapshot);
            check(i + 1, ok, "words=" + words + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        // Every returned prefix of a non-nested, non-duplicate word must really be unique: no other word starts
        // with it.
        List<String> words = List.of("dog", "cat", "apple", "apricot", "fish", "dove");
        List<String> prefixes = shortestUniquePrefixes(words);
        boolean unique = true;
        boolean shortest = true;
        for (String p : prefixes) {
            unique &= countStartingWith(words, p) == 1;
            shortest &= p.length() == 1 || countStartingWith(words, p.substring(0, p.length() - 1)) > 1;
        }
        check(inputs.size() + 1, unique && shortest,
                "prefixes are unique and one letter shorter would not be | Got: " + prefixes);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
