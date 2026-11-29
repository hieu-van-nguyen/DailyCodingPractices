/*
 * This problem was asked by Zillow.
 *
 * A ternary search tree is a trie-like data structure where each node may
 * have up to three children. Here is an example which represents the words
 * code, cob, be, ax, war, and we.
 *
 *        c
 *     /  |  \
 *    b   o   w
 *  / |   |   |
 * a  e   d   a
 * |    / |   | \
 * x   b  e   r  e
 *
 * The tree is structured according to the following rules:
 *
 * - left child nodes link to words lexicographically earlier than the parent
 *   prefix
 * - right child nodes link to words lexicographically later than the parent
 *   prefix
 * - middle child nodes continue the current word
 *
 * For instance, since code is the first word inserted in the tree, and cob
 * lexicographically precedes cod, cob is represented as a left child
 * extending from cod.
 *
 * Implement insertion and search functions for a ternary search tree.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Random;
import java.util.TreeSet;

/**
 * Each node holds ONE character and three links. While matching a word, compare its current character with the
 * node's: smaller goes to the LEFT link, larger to the RIGHT link (both stay on the same character position of the
 * word, just trying a different sibling), and equal follows the MIDDLE link to the next character. A node marked
 * {@code isWord} ends a stored word, which is how "be" and "bed" can both live on the same path.
 *
 * <p>The shape depends on insertion order, exactly as in the prompt, where code goes in first so its letters form
 * the central spine and the later words hang off it (cob branches left from the 'd' of "cod"). Everything is
 * iterative, so long words cannot overflow the stack. Characters are compared as UTF-16 chars.
 *
 * <p>Words must be non-empty strings ({@link IllegalArgumentException} otherwise). Insertion is idempotent.
 * n = number of words, L = word length: insert / search / startsWith: O(L + depth of sibling chains), O(log n + L)
 * on average for random insertion order, O(n * L) worst case.
 */
public class TernarySearchTree {

    private static final class Node {
        final char ch;
        Node left;
        Node middle;
        Node right;
        boolean isWord;

        Node(char ch) {
            this.ch = ch;
        }
    }

    private Node root = null;
    private int size = 0;

    /** Number of distinct words stored. */
    public int size() {
        return size;
    }

    private static void checkWord(String word) {
        if (word == null || word.isEmpty()) {
            throw new IllegalArgumentException("a word must be a non-empty string");
        }
    }

    /** Adds {@code word}; returns true if it was new, false if it was already stored. */
    public boolean insert(String word) {
        checkWord(word);
        if (root == null) {
            root = new Node(word.charAt(0));
        }
        Node node = root;
        int index = 0;
        while (true) {
            char c = word.charAt(index);
            if (c < node.ch) {
                if (node.left == null) {
                    node.left = new Node(c);
                }
                node = node.left;
            } else if (c > node.ch) {
                if (node.right == null) {
                    node.right = new Node(c);
                }
                node = node.right;
            } else {
                if (index == word.length() - 1) {
                    boolean isNew = !node.isWord;
                    node.isWord = true;
                    if (isNew) {
                        size++;
                    }
                    return isNew;
                }
                index++;
                if (node.middle == null) {
                    node.middle = new Node(word.charAt(index));
                }
                node = node.middle;
            }
        }
    }

    /** The node reached after matching all of {@code text} (non-empty), or null. */
    private Node find(String text) {
        Node node = root;
        int index = 0;
        while (node != null) {
            char c = text.charAt(index);
            if (c < node.ch) {
                node = node.left;
            } else if (c > node.ch) {
                node = node.right;
            } else if (index == text.length() - 1) {
                return node;
            } else {
                index++;
                node = node.middle;
            }
        }
        return null;
    }

    /** True if exactly {@code word} was inserted (a mere prefix of a stored word does not count). */
    public boolean search(String word) {
        if (word == null || word.isEmpty()) {
            return false;
        }
        Node node = find(word);
        return node != null && node.isWord;
    }

    /** Same as {@link #search(String)} (the Python {@code in} operator). */
    public boolean contains(String word) {
        return search(word);
    }

    private record Frame(Node node, String text, boolean emit) {
    }

    /**
     * All stored words beginning with {@code prefix}, in alphabetical order (the empty prefix lists everything).
     */
    public List<String> startsWith(String prefix) {
        List<String> words = new ArrayList<>();
        Node start;
        String base;
        if (prefix == null || prefix.isEmpty()) {
            start = root;
            base = "";
        } else {
            Node node = find(prefix);
            if (node == null) {
                return new ArrayList<>();
            }
            if (node.isWord) {
                words.add(prefix);
            }
            start = node.middle;
            base = prefix;
        }
        Deque<Frame> stack = new ArrayDeque<>();
        stack.push(new Frame(start, base, false));
        // in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
        while (!stack.isEmpty()) {
            Frame frame = stack.pop();
            Node node = frame.node();
            if (node == null) {
                continue;
            }
            if (!frame.emit()) {
                stack.push(new Frame(node.right, frame.text(), false));
                stack.push(new Frame(node.middle, frame.text() + node.ch, false));
                if (node.isWord) {
                    stack.push(new Frame(node, frame.text() + node.ch, true));
                }
                stack.push(new Frame(node.left, frame.text(), false));
            } else {
                words.add(frame.text());
            }
        }
        return words;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String randomWord(Random rng, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append("abc".charAt(rng.nextInt(3)));
        }
        return sb.toString();
    }

    private static boolean shapeMatchesPrompt(TernarySearchTree tree) {
        try {
            Node r = tree.root;
            return r.ch == 'c' && r.left.ch == 'b' && r.right.ch == 'w' && r.middle.ch == 'o'
                    && r.left.left.ch == 'a' && r.left.middle.ch == 'e' && r.left.left.middle.ch == 'x'
                    && r.middle.middle.ch == 'd' && r.middle.middle.left.ch == 'b'
                    && r.middle.middle.middle.ch == 'e' && r.right.middle.ch == 'a'
                    && r.right.middle.middle.ch == 'r' && r.right.middle.right.ch == 'e';
        } catch (NullPointerException e) {
            return false;
        }
    }

    public static void main(String[] args) {
        String[] promptWords = {"code", "cob", "be", "ax", "war", "we"};
        TernarySearchTree tree = new TernarySearchTree();
        boolean allNew = true;
        for (String w : promptWords) {
            allNew &= tree.insert(w);
        }
        check(1, allNew && tree.size() == 6, "the prompt's six words are all inserted as new");

        boolean allFound = true;
        for (String w : promptWords) {
            allFound &= tree.search(w);
        }
        check(2, allFound, "every inserted word is found");

        String[] absent = {"co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"};
        List<String> wronglyFound = new ArrayList<>();
        for (String w : absent) {
            if (tree.search(w)) {
                wronglyFound.add(w);
            }
        }
        check(3, wronglyFound.isEmpty(), "prefixes and unrelated words are not found | Wrongly found: " + wronglyFound);

        check(4, shapeMatchesPrompt(tree), "the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT "
                + "of the d in cod; 'we' is the RIGHT sibling of the a in war)");

        check(5, !tree.insert("code") && tree.size() == 6, "inserting a word again is a no-op that reports false");
        tree.insert("codes");
        tree.insert("co");
        check(6, tree.search("co") && tree.search("code") && tree.search("codes") && !tree.search("cod")
                        && tree.size() == 8,
                "words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still "
                        + "absent");

        check(7, tree.startsWith("co").equals(List.of("co", "cob", "code", "codes"))
                        && tree.startsWith("w").equals(List.of("war", "we")) && tree.startsWith("zz").isEmpty(),
                "prefix listing in alphabetical order | Got: " + tree.startsWith("co"));
        check(8, tree.startsWith("").equals(List.of("ax", "be", "co", "cob", "code", "codes", "war", "we")),
                "the empty prefix lists every word, sorted");

        // The Python test also passes the non-string 5, which Java's types rule out; null is the nearest case.
        List<String> notRaised = new ArrayList<>();
        String[] badWords = {"", null};
        for (String bad : badWords) {
            try {
                tree.insert(bad);
                notRaised.add(String.valueOf(bad));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(9, notRaised.isEmpty() && !tree.search("") && !tree.search(null)
                        && !new TernarySearchTree().search("x"),
                "empty and null words raise IllegalArgumentException on insert; searching an empty tree or for \"\" "
                        + "is just false");

        Random rng = new Random(155);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            int count = rng.nextInt(26);
            TernarySearchTree random = new TernarySearchTree();
            TreeSet<String> stored = new TreeSet<>();
            for (int i = 0; i < count; i++) {
                String word = randomWord(rng, 1 + rng.nextInt(5));
                random.insert(word);
                stored.add(word);
            }
            List<String> probes = new ArrayList<>();
            for (int i = 0; i < 40; i++) {
                probes.add(randomWord(rng, 1 + rng.nextInt(6)));
            }
            String prefix = probes.get(rng.nextInt(probes.size()));
            boolean ok = random.size() == stored.size();
            for (String p : probes) {
                ok &= random.search(p) == stored.contains(p);
            }
            ok &= random.startsWith("").equals(new ArrayList<>(stored));
            List<String> expectedWithPrefix = new ArrayList<>();
            for (String w : stored) {
                if (w.startsWith(prefix)) {
                    expectedWithPrefix.add(w);
                }
            }
            ok &= random.startsWith(prefix).equals(expectedWithPrefix);
            if (!ok) {
                bad++;
            }
        }
        check(10, bad == 0, "300 seeded random dictionaries: size, search, prefix listing and full listing all match "
                + "a TreeSet | Bad: " + bad);

        TernarySearchTree longTree = new TernarySearchTree();
        String longWord = "a".repeat(50_000);
        longTree.insert(longWord);
        check(11, longTree.search(longWord) && !longTree.search("a".repeat(49_999)),
                "a 50000-letter word (no recursion)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
