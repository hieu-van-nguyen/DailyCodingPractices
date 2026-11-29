/*
 * This problem was asked by Amazon.
 *
 * Huffman coding is a method of encoding characters based on their
 * frequency. Each letter is assigned a variable-length binary string, such
 * as 0101 or 111110, where shorter lengths correspond to more common
 * letters. To accomplish this, a binary tree is built such that the path
 * from the root to any leaf uniquely maps to a character. When traversing
 * the path, descending to a left child corresponds to a 0 in the prefix,
 * while descending right corresponds to 1.
 *
 * Here is an example tree (note that only the leaf nodes have letters):
 *
 *         *
 *       /   \
 *     *       *
 *    / \     / \
 *   *   a   t   *
 *  /             \
 * c               s
 *
 * With this encoding, cats would be represented as 0000110111.
 *
 * Given a dictionary of character frequencies, build a Huffman tree, and use
 * it to determine a mapping between characters and their encoded binary
 * strings.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.PriorityQueue;
import java.util.Random;

public final class HuffmanCoding {

    private HuffmanCoding() {
    }

    /** Tree node; {@code ch} is set on leaves only. */
    public static final class HuffmanNode {
        public final Character ch;
        public final HuffmanNode left;
        public final HuffmanNode right;

        public HuffmanNode(Character ch, HuffmanNode left, HuffmanNode right) {
            this.ch = ch;
            this.left = left;
            this.right = right;
        }

        public static HuffmanNode leaf(char ch) {
            return new HuffmanNode(ch, null, null);
        }

        public static HuffmanNode node(HuffmanNode left, HuffmanNode right) {
            return new HuffmanNode(null, left, right);
        }
    }

    private record Entry(long weight, int order, HuffmanNode tree) {
    }

    /**
     * Greedy merging with a min-heap. Start with one leaf per character, weighted by its frequency. Repeatedly
     * remove the two lightest trees and join them under a new internal node whose weight is their sum, until one
     * tree remains. Rare characters therefore end up deep and common ones near the root, and the result minimises
     * the total encoded length (sum of frequency x code length). The lighter tree becomes the left child (code
     * bit 0). A running counter breaks ties between equal weights, so the output is deterministic and nodes are
     * never compared.
     *
     * <p>Returns the root, or null for an empty map. A single character gets a root that is itself the leaf.
     * Frequencies must be positive ({@link IllegalArgumentException} otherwise). Use a LinkedHashMap if the
     * insertion order should decide ties (as in Python's dict).
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static HuffmanNode buildHuffmanTree(Map<Character, Integer> frequencies) {
        for (int freq : frequencies.values()) {
            if (freq <= 0) {
                throw new IllegalArgumentException("frequencies must be positive");
            }
        }

        PriorityQueue<Entry> heap = new PriorityQueue<>(
                Comparator.comparingLong(Entry::weight).thenComparingInt(Entry::order));
        int order = 0;
        for (Map.Entry<Character, Integer> e : frequencies.entrySet()) {
            heap.add(new Entry(e.getValue(), order++, HuffmanNode.leaf(e.getKey())));
        }
        while (heap.size() > 1) {
            Entry a = heap.poll();
            Entry b = heap.poll();
            heap.add(new Entry(a.weight() + b.weight(), order++, HuffmanNode.node(a.tree(), b.tree())));
        }
        return heap.isEmpty() ? null : heap.poll().tree();
    }

    /**
     * Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
     * has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
     * tree, including the prompt's (which is not an optimal one).
     *
     * <p>Time Complexity: O(total code length)
     * <p>Space Complexity: O(total code length)
     */
    public static Map<Character, String> codesFromTree(HuffmanNode root) {
        Map<Character, String> codes = new LinkedHashMap<>();
        if (root == null) {
            return codes;
        }
        if (root.ch != null) {
            codes.put(root.ch, "0");
            return codes;
        }

        Deque<Object[]> stack = new ArrayDeque<>();
        stack.push(new Object[]{root, ""});
        while (!stack.isEmpty()) {
            Object[] top = stack.pop();
            HuffmanNode node = (HuffmanNode) top[0];
            String prefix = (String) top[1];
            if (node.ch != null) {
                codes.put(node.ch, prefix);
                continue;
            }
            if (node.right != null) {
                stack.push(new Object[]{node.right, prefix + "1"});
            }
            if (node.left != null) {
                stack.push(new Object[]{node.left, prefix + "0"});
            }
        }
        return codes;
    }

    /** The mapping the prompt asks for: character -> binary string. */
    public static Map<Character, String> huffmanCodes(Map<Character, Integer> frequencies) {
        return codesFromTree(buildHuffmanTree(frequencies));
    }

    /** Concatenates the code of every character; a character without a code throws NoSuchElementException. */
    public static String encode(String text, Map<Character, String> codes) {
        StringBuilder bits = new StringBuilder();
        for (char c : text.toCharArray()) {
            String code = codes.get(c);
            if (code == null) {
                throw new NoSuchElementException("no code for character '" + c + "'");
            }
            bits.append(code);
        }
        return bits.toString();
    }

    /** Reads the prefix-free bit string back into text; bits ending mid-code throw IllegalArgumentException. */
    public static String decode(String bits, Map<Character, String> codes) {
        Map<String, Character> reverse = new HashMap<>();
        for (Map.Entry<Character, String> e : codes.entrySet()) {
            reverse.put(e.getValue(), e.getKey());
        }
        StringBuilder text = new StringBuilder();
        StringBuilder current = new StringBuilder();
        for (char bit : bits.toCharArray()) {
            current.append(bit);
            Character c = reverse.get(current.toString());
            if (c != null) {
                text.append(c);
                current.setLength(0);
            }
        }
        if (current.length() > 0) {
            throw new IllegalArgumentException("bits end in the middle of a code");
        }
        return text.toString();
    }

    /**
     * Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
     * of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
     * tree, no heap).
     */
    public static long optimalCost(Map<Character, Integer> frequencies) {
        List<Long> weights = new ArrayList<>();
        for (int f : frequencies.values()) {
            weights.add((long) f);
        }
        Collections.sort(weights);
        long cost = 0;
        while (weights.size() > 1) {
            long merged = weights.get(0) + weights.get(1);
            cost += merged;
            weights = new ArrayList<>(weights.subList(2, weights.size()));
            weights.add(merged);
            Collections.sort(weights);
        }
        return cost;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean prefixFree(Map<Character, String> codeMap) {
        List<String> values = new ArrayList<>(codeMap.values());
        for (int i = 0; i < values.size(); i++) {
            for (int j = 0; j < values.size(); j++) {
                if (i != j && values.get(j).startsWith(values.get(i))) {
                    return false;
                }
            }
        }
        return true;
    }

    private static long totalCost(Map<Character, Integer> freqs, Map<Character, String> codes) {
        long cost = 0;
        for (Map.Entry<Character, String> e : codes.entrySet()) {
            cost += (long) freqs.get(e.getKey()) * e.getValue().length();
        }
        return cost;
    }

    private static Map<Character, Integer> freqMap(Object... pairs) {
        Map<Character, Integer> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put((Character) pairs[i], (Integer) pairs[i + 1]);
        }
        return map;
    }

    private static List<Integer> sortedLengths(Map<Character, String> codes) {
        List<Integer> lengths = new ArrayList<>();
        for (String code : codes.values()) {
            lengths.add(code.length());
        }
        Collections.sort(lengths);
        return lengths;
    }

    public static void main(String[] args) {
        HuffmanNode c = HuffmanNode.leaf('c');
        HuffmanNode a = HuffmanNode.leaf('a');
        HuffmanNode t = HuffmanNode.leaf('t');
        HuffmanNode s = HuffmanNode.leaf('s');
        HuffmanNode promptTree = HuffmanNode.node(
                HuffmanNode.node(HuffmanNode.node(c, null), a),
                HuffmanNode.node(t, HuffmanNode.node(null, s)));
        Map<Character, String> codes = codesFromTree(promptTree);
        Map<Character, String> promptCodes = new HashMap<>();
        promptCodes.put('c', "000");
        promptCodes.put('a', "01");
        promptCodes.put('t', "10");
        promptCodes.put('s', "111");
        check(1, codes.equals(promptCodes) && encode("cats", codes).equals("0000110111"),
                "the prompt's tree encodes 'cats' as 0000110111 | Got: " + codes);

        Map<Character, Integer> frequencies = freqMap('a', 45, 'b', 13, 'c', 12, 'd', 16, 'e', 9, 'f', 5);
        codes = huffmanCodes(frequencies);
        long cost = totalCost(frequencies, codes);
        check(2, cost == 224 && cost == optimalCost(frequencies) && sortedLengths(codes).equals(List.of(1, 3, 3, 3, 4, 4)),
                "the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: " + codes);

        int maxLen = 0;
        for (String code : codes.values()) {
            maxLen = Math.max(maxLen, code.length());
        }
        long kraftScaled = 0;   // sum of 2^-len scaled by 2^maxLen, so the check is exact
        for (String code : codes.values()) {
            kraftScaled += 1L << (maxLen - code.length());
        }
        check(3, prefixFree(codes) && kraftScaled == (1L << maxLen),
                "no code is a prefix of another and the code space is exactly full (Kraft sum " + kraftScaled + "/"
                        + (1L << maxLen) + ")");

        String text = "abacabadabacabaeabacabadabacabaf";
        Map<Character, Integer> counts = new LinkedHashMap<>();
        for (char ch : text.toCharArray()) {
            counts.merge(ch, 1, Integer::sum);
        }
        String bits = encode(text, huffmanCodes(counts));
        boolean ok = decode(bits, huffmanCodes(counts)).equals(text);
        check(4, ok, "encoding then decoding gives the text back (" + bits.length() + " bits for " + text.length()
                + " characters)");

        check(5, huffmanCodes(freqMap('x', 7)).equals(Map.of('x', "0")), "a single character still gets one bit");
        check(6, huffmanCodes(new LinkedHashMap<>()).isEmpty(), "no characters, no codes");

        codes = huffmanCodes(freqMap('p', 5, 'q', 5, 'r', 5, 's', 5));
        check(7, sortedLengths(codes).equals(List.of(2, 2, 2, 2)),
                "four equal frequencies give four 2-bit codes | Got: " + codes);

        check(8, huffmanCodes(frequencies).equals(huffmanCodes(new LinkedHashMap<>(frequencies))),
                "the same input always gives the same codes");

        try {
            huffmanCodes(freqMap('a', 0));
            check(9, false, "zero frequency | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(9, true, "non-positive frequency raises IllegalArgumentException");
        }

        Random rng = new Random(91);
        List<Map<Character, Integer>> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            Map<Character, Integer> freqs = new LinkedHashMap<>();
            int size = 2 + rng.nextInt(8);
            for (int i = 0; i < size; i++) {
                freqs.put((char) ('a' + i), 1 + rng.nextInt(30));
            }
            Map<Character, String> randomCodes = huffmanCodes(freqs);
            if (totalCost(freqs, randomCodes) != optimalCost(freqs) || !prefixFree(randomCodes)
                    || !new HashSet<>(randomCodes.keySet()).equals(freqs.keySet())) {
                bad.add(freqs);
            }
        }
        check(10, bad.isEmpty(), "300 seeded random alphabets: prefix-free codes with the minimum possible total "
                + "length | Bad: " + (bad.isEmpty() ? "[]" : bad.get(0).toString()));

        // Java-specific extras: decode/encode error handling.
        boolean decodeFails = false;
        try {
            decode("0", Map.of('a', "00", 'b', "01"));
        } catch (IllegalArgumentException e) {
            decodeFails = true;
        }
        boolean encodeFails = false;
        try {
            encode("z", huffmanCodes(frequencies));
        } catch (NoSuchElementException e) {
            encodeFails = true;
        }
        check(11, decodeFails && encodeFails,
                "bits ending mid-code raise IllegalArgumentException; an unknown character raises NoSuchElementException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
