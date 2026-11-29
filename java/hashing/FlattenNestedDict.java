/*
 * This problem was asked by Stripe.
 *
 * Write a function to flatten a nested dictionary. Namespace the keys with
 * a period.
 *
 * For example, given the following dictionary:
 *
 * {
 *     "key": 3,
 *     "foo": {
 *         "a": 5,
 *         "bar": {
 *             "baz": 8
 *         }
 *     }
 * }
 *
 * it should become:
 *
 * {
 *     "key": 3,
 *     "foo.a": 5,
 *     "foo.bar.baz": 8
 * }
 *
 * You can assume keys do not contain dots in them, i.e. no clobbering will
 * occur.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class FlattenNestedDict {

    private FlattenNestedDict() {
    }

    /** One level of the explicit stack: the iterator over a map's entries and the dotted key leading to it. */
    private record Frame(Iterator<? extends Map.Entry<?, ?>> items, String prefix) {
    }

    public static Map<String, Object> flatten(Map<?, ?> nested) {
        return flatten(nested, ".");
    }

    /**
     * Depth-first walk using an explicit stack of iterators (so very deep nesting can't overflow the call stack),
     * building each key from the path of keys leading to a non-map value. Insertion order of the original maps is
     * preserved in the result (when they are ordered maps, e.g. LinkedHashMap).
     *
     * <p>An empty nested map is kept as a leaf value (an empty map) under its dotted key rather than silently
     * disappearing. Non-map values, including lists and null, are leaves. Keys are turned into text with
     * {@code String.valueOf}. The input is not modified.
     *
     * <p>Time Complexity: O(total number of keys)
     * <p>Space Complexity: O(depth) for the stack, plus the output
     */
    public static Map<String, Object> flatten(Map<?, ?> nested, String separator) {
        Map<String, Object> flat = new LinkedHashMap<>();
        Deque<Frame> stack = new ArrayDeque<>();
        stack.push(new Frame(nested.entrySet().iterator(), ""));
        while (!stack.isEmpty()) {
            Frame top = stack.peek();
            if (!top.items().hasNext()) {
                stack.pop();
                continue;
            }
            Map.Entry<?, ?> entry = top.items().next();
            Object value = entry.getValue();
            String fullKey = top.prefix().isEmpty()
                    ? String.valueOf(entry.getKey())
                    : top.prefix() + separator + entry.getKey();
            if (value instanceof Map<?, ?> map && !map.isEmpty()) {
                stack.push(new Frame(map.entrySet().iterator(), fullKey));
            } else {
                flat.put(fullKey, value);
            }
        }
        return flat;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Builds an insertion-ordered map from alternating keys and values (null values allowed). */
    private static Map<Object, Object> map(Object... keysAndValues) {
        Map<Object, Object> result = new LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            result.put(keysAndValues[i], keysAndValues[i + 1]);
        }
        return result;
    }

    private static Map<Object, Object> promptInput() {
        return map("key", 3, "foo", map("a", 5, "bar", map("baz", 8)));
    }

    public static void main(String[] args) {
        Map<Object, Object> promptInput = promptInput();
        Map<String, Object> result = flatten(promptInput);
        Map<Object, Object> expected = map("key", 3, "foo.a", 5, "foo.bar.baz", 8);
        check(1, result.equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);
        check(2, new ArrayList<>(result.keySet()).equals(List.of("key", "foo.a", "foo.bar.baz")),
                "key order follows the original | Got: " + new ArrayList<>(result.keySet()));

        check(3, flatten(map()).equals(map()), "empty dict");
        check(4, flatten(map("a", 1)).equals(map("a", 1)), "already flat");

        result = flatten(map("a", map(), "b", map("c", map())));
        check(5, result.equals(map("a", map(), "b.c", map())),
                "empty nested dicts are kept as leaves | Got: " + result);

        result = flatten(map("a", List.of(1, 2), "b", map("c", null, "d", 0)));
        check(6, result.equals(map("a", List.of(1, 2), "b.c", null, "b.d", 0)),
                "lists and falsy values are leaves | Got: " + result);

        result = flatten(map("a", map("b", 1)), "/");
        check(7, result.equals(map("a/b", 1)), "custom separator | Got: " + result);

        Map<Object, Object> snapshot = promptInput();
        flatten(promptInput);
        check(8, promptInput.equals(snapshot), "input is not modified");

        Map<Object, Object> deep = new LinkedHashMap<>();
        Map<Object, Object> leaf = deep;
        for (int i = 0; i < 5000; i++) {
            Map<Object, Object> child = new LinkedHashMap<>();
            leaf.put("k", child);
            leaf = child;
        }
        leaf.put("end", 1);
        result = flatten(deep);
        String onlyKey = result.keySet().iterator().next();
        long dots = onlyKey.chars().filter(c -> c == '.').count();
        check(9, new ArrayList<>(result.values()).equals(List.of(1)) && dots == 5000,
                "5000 levels deep without recursion");

        // Extra (Java-only) check: keys that are not strings are converted with String.valueOf.
        result = flatten(map(1, map(2, "x"), 3, "y"));
        check(10, result.equals(map("1.2", "x", "3", "y")), "non-string keys are converted to text | Got: " + result);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
