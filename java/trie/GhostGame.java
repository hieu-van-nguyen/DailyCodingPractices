/*
 * This problem was asked by Two Sigma.
 *
 * Ghost is a two-person word game where players alternate appending letters
 * to a word. The first person who spells out a word, or creates a prefix for
 * which there is no possible continuation, loses. Here is a sample game:
 *
 * Player 1: g
 * Player 2: h
 * Player 1: o
 * Player 2: s
 * Player 1: t [loses]
 *
 * Given a dictionary of words, determine the letters the first player should
 * start with, such that with optimal play they cannot lose.
 *
 * For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
 * winning start letter would be b
 *
 * Erratum: under the rules as stated the winning start letters for that
 * dictionary are b AND c. After "c" the second player is forced to play "a";
 * the first player then plays "l" (not "t", which spells "cat" and loses),
 * and the second player is forced to finish "calf" and loses. Only "d" loses
 * (d-o-g: the first player is forced to spell "dog"). The tests below
 * confirm this with an independent search that works on plain strings.
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public final class GhostGame {

    private GhostGame() {
    }

    private static final class TrieNode {
        final Map<Character, TrieNode> children = new TreeMap<>();
        boolean isWord = false;
    }

    /**
     * A game-tree search over a trie of the words. At a prefix, the player to move must append a letter; a letter
     * that completes a dictionary word loses on the spot, and a letter that does not continue towards any word
     * creates a prefix with no continuation and also loses, so only letters that lead to a longer, still
     * incomplete prefix can ever be worth playing. The mover WINS from a prefix if some such letter leads to a
     * prefix from which the opponent loses; a mover with no such letter (every move completes a word) loses. The
     * first player's winning start letters are those first letters whose resulting prefix is a loss for the second
     * player (and which do not themselves spell a one-letter word).
     *
     * <p>Returns the letters as a sorted list (empty if the first player has no safe start). Words are assumed to
     * be non-empty; duplicates are fine.
     *
     * <p>Time Complexity: O(total letters in the dictionary)
     * <p>Space Complexity: O(total letters in the dictionary)
     */
    public static List<Character> winningFirstLetters(Collection<String> dictionary) {
        TrieNode root = new TrieNode();
        for (String word : dictionary) {
            TrieNode node = root;
            for (int i = 0; i < word.length(); i++) {
                node = node.children.computeIfAbsent(word.charAt(i), c -> new TrieNode());
            }
            node.isWord = true;
        }

        Map<TrieNode, Boolean> memo = new IdentityHashMap<>();
        List<Character> result = new ArrayList<>();
        for (Map.Entry<Character, TrieNode> entry : root.children.entrySet()) {   // TreeMap: already sorted
            TrieNode child = entry.getValue();
            if (!child.isWord && !moverWins(child, memo)) {
                result.add(entry.getKey());
            }
        }
        return result;
    }

    private static boolean moverWins(TrieNode node, Map<TrieNode, Boolean> memo) {
        Boolean known = memo.get(node);
        if (known == null) {
            boolean wins = false;
            for (TrieNode child : node.children.values()) {
                if (!child.isWord && !moverWins(child, memo)) {
                    wins = true;
                    break;
                }
            }
            memo.put(node, wins);
            known = wins;
        }
        return known;
    }

    /**
     * Independent oracle, no trie: the same game played on plain strings, looking up the dictionary by scanning it.
     */
    public static List<Character> winningFirstLettersByStrings(Collection<String> dictionary) {
        Set<String> words = new HashSet<>(dictionary);
        Set<Character> firstLetters = new TreeSet<>();
        for (String word : words) {
            firstLetters.add(word.charAt(0));
        }
        List<Character> result = new ArrayList<>();
        for (char letter : firstLetters) {
            if (!words.contains(String.valueOf(letter)) && !moverWinsByStrings(words, String.valueOf(letter))) {
                result.add(letter);
            }
        }
        return result;
    }

    private static boolean moverWinsByStrings(Set<String> words, String prefix) {
        Set<Character> letters = new TreeSet<>();
        for (String word : words) {
            if (word.startsWith(prefix) && word.length() > prefix.length()) {
                letters.add(word.charAt(prefix.length()));
            }
        }
        for (char letter : letters) {
            String newPrefix = prefix + letter;
            if (words.contains(newPrefix)) {
                continue;                               // spells a word: loses
            }
            if (!moverWinsByStrings(words, newPrefix)) {
                return true;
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
        List<Character> result = winningFirstLetters(List.of("cat", "calf", "dog", "bear"));
        check(1, result.equals(List.of('b', 'c')),
                "prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: [b, c], Got: " + result);

        // The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
        result = winningFirstLetters(List.of("ghost"));
        check(2, result.isEmpty(), "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 "
                + "must finish it | Expected: [], Got: " + result);

        result = winningFirstLetters(List.of("ghos"));
        check(3, result.equals(List.of('g')),
                "a four-letter word: Player 2 types the last letter and loses | Expected: [g], Got: " + result);

        result = winningFirstLetters(List.of("a", "bc"));
        check(4, result.equals(List.of('b')),
                "a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: " + result);

        result = winningFirstLetters(List.of("abc", "abd"));
        check(5, result.isEmpty(),
                "both words end on the third letter, which Player 1 must type | Expected: [], Got: " + result);

        check(6, winningFirstLetters(List.of()).isEmpty(), "empty dictionary");

        result = winningFirstLetters(List.of("car", "cart"));
        check(7, result.isEmpty(),
                "a word that is the prefix of another: whoever types the r of car loses | Got: " + result);

        Random rng = new Random(78);
        String alphabet = "abc";
        List<List<String>> bad = new ArrayList<>();
        int nonempty = 0;
        for (int round = 0; round < 500; round++) {
            Set<String> unique = new HashSet<>();
            int wordCount = rng.nextInt(8);
            for (int w = 0; w < wordCount; w++) {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.nextInt(5);
                for (int i = 0; i < length; i++) {
                    sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
                }
                unique.add(sb.toString());
            }
            List<String> words = new ArrayList<>(unique);
            List<Character> ours = winningFirstLetters(words);
            List<Character> theirs = winningFirstLettersByStrings(words);
            if (!ours.isEmpty()) {
                nonempty++;
            }
            if (!ours.equals(theirs)) {
                bad.add(words);
            }
        }
        boolean ok = bad.isEmpty() && nonempty > 20 && nonempty < 480;
        check(8, ok, "500 seeded random dictionaries match the plain-string game search (" + nonempty
                + " have a winning letter) | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
