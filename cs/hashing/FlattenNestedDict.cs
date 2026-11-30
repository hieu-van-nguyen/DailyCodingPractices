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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_hashing_FlattenNestedDict;

/// <summary>
/// Insertion-ordered map with Java Map semantics (the counterpart of LinkedHashMap&lt;Object, Object&gt;):
/// keys are non-null objects, values may be null, equality is order-independent and deep.
/// </summary>
public sealed class LinkedMap
{
    private readonly List<KeyValuePair<object, object?>> entries = new List<KeyValuePair<object, object?>>();
    private readonly Dictionary<object, int> positions = new Dictionary<object, int>();

    public int Count
    {
        get { return entries.Count; }
    }

    public IEnumerable<KeyValuePair<object, object?>> Entries
    {
        get { return entries; }
    }

    public List<object> Keys
    {
        get { return entries.Select(e => e.Key).ToList(); }
    }

    public List<object?> Values
    {
        get { return entries.Select(e => e.Value).ToList(); }
    }

    public void Put(object key, object? value)
    {
        if (positions.TryGetValue(key, out int position))
        {
            entries[position] = new KeyValuePair<object, object?>(key, value);
        }
        else
        {
            positions[key] = entries.Count;
            entries.Add(new KeyValuePair<object, object?>(key, value));
        }
    }

    public bool TryGet(object key, out object? value)
    {
        if (positions.TryGetValue(key, out int position))
        {
            value = entries[position].Value;
            return true;
        }
        value = null;
        return false;
    }

    /// <summary>Java-style equals for the values stored in a map: maps and lists compare deeply.</summary>
    public static bool ValueEquals(object? a, object? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        if (a is List<object?> listA && b is List<object?> listB)
        {
            if (listA.Count != listB.Count)
            {
                return false;
            }
            for (int i = 0; i < listA.Count; i++)
            {
                if (!ValueEquals(listA[i], listB[i]))
                {
                    return false;
                }
            }
            return true;
        }
        return a.Equals(b);
    }

    public override bool Equals(object? obj)
    {
        if (obj is not LinkedMap other || Count != other.Count)
        {
            return false;
        }
        foreach (KeyValuePair<object, object?> entry in entries)
        {
            if (!other.TryGet(entry.Key, out object? otherValue) || !ValueEquals(entry.Value, otherValue))
            {
                return false;
            }
        }
        return true;
    }

    public override int GetHashCode()
    {
        int hash = 0;
        foreach (KeyValuePair<object, object?> entry in entries)
        {
            hash = unchecked(hash + (entry.Key.GetHashCode() ^ (entry.Value is LinkedMap ? 1 : (entry.Value?.GetHashCode() ?? 0))));
        }
        return hash;
    }

    /// <summary>Java's String.valueOf(Object).</summary>
    public static string StringValue(object? o)
    {
        return o switch
        {
            null => "null",
            bool flag => flag ? "true" : "false",
            LinkedMap map => map.ToString(),
            List<object?> list => "[" + string.Join(", ", list.Select(StringValue)) + "]",
            IFormattable formattable => formattable.ToString(null, CultureInfo.InvariantCulture),
            _ => o.ToString() ?? ""
        };
    }

    /// <summary>Java's Map.toString(): {k1=v1, k2=v2}.</summary>
    public override string ToString()
    {
        return "{" + string.Join(", ", entries.Select(e => StringValue(e.Key) + "=" + StringValue(e.Value))) + "}";
    }
}

public static class FlattenNestedDict
{
    /// <summary>One level of the explicit stack: the iterator over a map's entries and the dotted key leading to it.</summary>
    private sealed class Frame
    {
        public readonly IEnumerator<KeyValuePair<object, object?>> Items;
        public readonly string Prefix;

        public Frame(IEnumerator<KeyValuePair<object, object?>> items, string prefix)
        {
            Items = items;
            Prefix = prefix;
        }
    }

    public static LinkedMap Flatten(LinkedMap nested)
    {
        return Flatten(nested, ".");
    }

    /// <summary>
    /// Depth-first walk using an explicit stack of iterators (so very deep nesting can't overflow the call stack),
    /// building each key from the path of keys leading to a non-map value. Insertion order of the original maps is
    /// preserved in the result (when they are ordered maps, e.g. LinkedMap).
    ///
    /// An empty nested map is kept as a leaf value (an empty map) under its dotted key rather than silently
    /// disappearing. Non-map values, including lists and null, are leaves. Keys are turned into text with
    /// String.valueOf (LinkedMap.StringValue). The input is not modified.
    ///
    /// Time Complexity: O(total number of keys)
    /// Space Complexity: O(depth) for the stack, plus the output
    /// </summary>
    public static LinkedMap Flatten(LinkedMap nested, string separator)
    {
        LinkedMap flat = new LinkedMap();
        Stack<Frame> stack = new Stack<Frame>();
        stack.Push(new Frame(nested.Entries.GetEnumerator(), ""));
        while (stack.Count > 0)
        {
            Frame top = stack.Peek();
            if (!top.Items.MoveNext())
            {
                stack.Pop();
                continue;
            }
            KeyValuePair<object, object?> entry = top.Items.Current;
            object? value = entry.Value;
            string fullKey = top.Prefix.Length == 0
                    ? LinkedMap.StringValue(entry.Key)
                    : top.Prefix + separator + LinkedMap.StringValue(entry.Key);
            if (value is LinkedMap map && map.Count > 0)
            {
                stack.Push(new Frame(map.Entries.GetEnumerator(), fullKey));
            }
            else
            {
                flat.Put(fullKey, value);
            }
        }
        return flat;
    }
}

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    /// <summary>Builds an insertion-ordered map from alternating keys and values (null values allowed).</summary>
    private static LinkedMap Map(params object?[] keysAndValues)
    {
        LinkedMap result = new LinkedMap();
        for (int i = 0; i < keysAndValues.Length; i += 2)
        {
            result.Put(keysAndValues[i]!, keysAndValues[i + 1]);
        }
        return result;
    }

    private static List<object?> Lst(params object?[] items)
    {
        return new List<object?>(items);
    }

    private static LinkedMap PromptInput()
    {
        return Map("key", 3, "foo", Map("a", 5, "bar", Map("baz", 8)));
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        LinkedMap promptInput = PromptInput();
        LinkedMap result = FlattenNestedDict.Flatten(promptInput);
        LinkedMap expected = Map("key", 3, "foo.a", 5, "foo.bar.baz", 8);
        Check(1, result.Equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);
        string[] expectedKeys = { "key", "foo.a", "foo.bar.baz" };
        Check(2, result.Keys.Select(k => LinkedMap.StringValue(k)).SequenceEqual(expectedKeys),
                "key order follows the original | Got: [" + string.Join(", ", result.Keys.Select(k => LinkedMap.StringValue(k))) + "]");

        Check(3, FlattenNestedDict.Flatten(Map()).Equals(Map()), "empty dict");
        Check(4, FlattenNestedDict.Flatten(Map("a", 1)).Equals(Map("a", 1)), "already flat");

        result = FlattenNestedDict.Flatten(Map("a", Map(), "b", Map("c", Map())));
        Check(5, result.Equals(Map("a", Map(), "b.c", Map())),
                "empty nested dicts are kept as leaves | Got: " + result);

        result = FlattenNestedDict.Flatten(Map("a", Lst(1, 2), "b", Map("c", null, "d", 0)));
        Check(6, result.Equals(Map("a", Lst(1, 2), "b.c", null, "b.d", 0)),
                "lists and falsy values are leaves | Got: " + result);

        result = FlattenNestedDict.Flatten(Map("a", Map("b", 1)), "/");
        Check(7, result.Equals(Map("a/b", 1)), "custom separator | Got: " + result);

        LinkedMap snapshot = PromptInput();
        FlattenNestedDict.Flatten(promptInput);
        Check(8, promptInput.Equals(snapshot), "input is not modified");

        LinkedMap deep = new LinkedMap();
        LinkedMap leaf = deep;
        for (int i = 0; i < 5000; i++)
        {
            LinkedMap child = new LinkedMap();
            leaf.Put("k", child);
            leaf = child;
        }
        leaf.Put("end", 1);
        result = FlattenNestedDict.Flatten(deep);
        string onlyKey = LinkedMap.StringValue(result.Keys[0]);
        long dots = onlyKey.Count(c => c == '.');
        List<object?> deepValues = result.Values;
        Check(9, deepValues.Count == 1 && LinkedMap.ValueEquals(deepValues[0], 1) && dots == 5000,
                "5000 levels deep without recursion");

        // Extra (Java-only) check: keys that are not strings are converted with String.valueOf.
        result = FlattenNestedDict.Flatten(Map(1, Map(2, "x"), 3, "y"));
        Check(10, result.Equals(Map("1.2", "x", "3", "y")), "non-string keys are converted to text | Got: " + result);

        return failures > 0 ? 1 : 0;
    }
}
