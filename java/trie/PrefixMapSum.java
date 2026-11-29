/*
 * This problem was asked by Google.
 *
 * Implement a PrefixMapSum class with the following methods:
 *
 * - insert(String key, long value): Set a given key's value in the map. If
 *   the key already exists, overwrite the value.
 * - sum(String prefix): Return the sum of all values of keys that begin with
 *   a given prefix.
 *
 * For example, you should be able to run the following code:
 *
 * mapsum.insert("columnar", 3);
 * assert mapsum.sum("col") == 3;
 *
 * mapsum.insert("column", 2);
 * assert mapsum.sum("col") == 5;
 */

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

/**
 * A trie in which every node stores the running total of the values of all keys passing through it, so
 * {@code sum(prefix)} is a walk down the prefix followed by one read. Overwriting a key adds only the difference
 * between the new and old value to each node on its path, and a separate map remembers the current value of every
 * key. Keys are compared by UTF-16 chars. Values and totals are longs; an update that would overflow a total
 * throws {@link ArithmeticException} and leaves the map unchanged.
 *
 * <p>insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
 */
public class PrefixMapSum {

    private static final class Node {
        final Map<Character, Node> children = new HashMap<>();
        long total = 0;
    }

    private final Node root = new Node();
    private final Map<String, Long> values = new HashMap<>();

    public void insert(String key, long value) {
        long delta = Math.subtractExact(value, values.getOrDefault(key, 0L));

        // First pass: make sure no total on the path would overflow, before changing anything.
        Math.addExact(root.total, delta);
        Node probe = root;
        for (int i = 0; i < key.length() && probe != null; i++) {
            probe = probe.children.get(key.charAt(i));
            if (probe != null) {
                Math.addExact(probe.total, delta);
            }
        }

        values.put(key, value);
        Node node = root;
        node.total += delta;
        for (int i = 0; i < key.length(); i++) {
            node = node.children.computeIfAbsent(key.charAt(i), c -> new Node());
            node.total += delta;
        }
    }

    /** Sum of the values of every key starting with {@code prefix} (0 if none; "" means all keys). */
    public long sum(String prefix) {
        Node node = root;
        for (int i = 0; i < prefix.length(); i++) {
            node = node.children.get(prefix.charAt(i));
            if (node == null) {
                return 0;
            }
        }
        return node.total;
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
        PrefixMapSum mapsum = new PrefixMapSum();
        mapsum.insert("columnar", 3);
        boolean ok = mapsum.sum("col") == 3;
        mapsum.insert("column", 2);
        ok = ok && mapsum.sum("col") == 5;
        check(1, ok, "prompt example: 3, then 5");

        mapsum.insert("columnar", 10);
        ok = mapsum.sum("col") == 12 && mapsum.sum("columnar") == 10;
        check(2, ok, "overwriting a key replaces its value rather than adding | Got: " + mapsum.sum("col"));

        ok = mapsum.sum("x") == 0 && mapsum.sum("columnarx") == 0;
        check(3, ok, "unknown prefixes sum to 0");

        check(4, mapsum.sum("") == 12, "the empty prefix covers every key | Got: " + mapsum.sum(""));

        PrefixMapSum fresh = new PrefixMapSum();
        fresh.insert("a", 5);
        fresh.insert("ab", -2);
        fresh.insert("abc", 4);
        ok = fresh.sum("a") == 7 && fresh.sum("ab") == 2 && fresh.sum("abc") == 4;
        check(5, ok, "nested keys and negative values | Got: " + fresh.sum("a") + ", " + fresh.sum("ab") + ", "
                + fresh.sum("abc"));

        fresh.insert("a", 0);
        ok = fresh.sum("a") == 2 && fresh.sum("") == 2;
        check(6, ok, "overwriting with 0 removes the contribution | Got: " + fresh.sum("a"));

        Random rng = new Random(52);
        PrefixMapSum random = new PrefixMapSum();
        Map<String, Long> reference = new HashMap<>();
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            if (rng.nextDouble() < 0.6) {
                String key = randomWord(rng, 1 + rng.nextInt(4));
                long value = rng.nextInt(15) - 5;
                random.insert(key, value);
                reference.put(key, value);
            } else {
                String prefix = randomWord(rng, rng.nextInt(4));
                long expected = 0;
                for (Map.Entry<String, Long> entry : reference.entrySet()) {
                    if (entry.getKey().startsWith(prefix)) {
                        expected += entry.getValue();
                    }
                }
                if (random.sum(prefix) != expected) {
                    bad++;
                }
            }
        }
        check(7, bad == 0, "2000 seeded random operations match a plain map scan | Bad: " + bad);

        // Extra (Java): an update that would overflow a long total is rejected and changes nothing.
        PrefixMapSum huge = new PrefixMapSum();
        huge.insert("k", Long.MAX_VALUE);
        boolean overflowed = false;
        try {
            huge.insert("kk", 1);
        } catch (ArithmeticException e) {
            overflowed = true;
        }
        check(8, overflowed && huge.sum("") == Long.MAX_VALUE && huge.sum("kk") == 0,
                "a long overflow throws ArithmeticException and leaves the map unchanged");

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static String randomWord(Random rng, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append("abc".charAt(rng.nextInt(3)));
        }
        return sb.toString();
    }
}
