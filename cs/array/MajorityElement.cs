/*
 * This problem was asked by MongoDB.
 *
 * Given a list of elements, find the majority element, which appears more
 * than half the time (> floor(len(lst) / 2.0)).
 *
 * You can assume that such element exists.
 *
 * For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
 *
 * Erratum: the prompt's own example has no majority element under its own
 * definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
 * 2) = 3. It is the most frequent element (a plurality), which is why the
 * expected answer is 1. Two functions are provided: `most_frequent`
 * reproduces the prompt's example (and equals the majority element
 * whenever one exists), and `majority_element` is the O(1)-space
 * Boyer-Moore solution for inputs that really do have a majority.
 * (In this C# port the two functions are MostFrequent and Compute, the latter
 * because a member may not share its enclosing class's name.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_MajorityElement;

public static class MajorityElement
{
    /**
     * The element with the highest count. When a true majority exists this is that element; on the prompt's
     * example (no strict majority) it still returns the intended answer, 1. Ties go to the element that appears
     * first in the list. Returns null (default) for an empty list.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(k), where k is the number of distinct elements
     */
    public static T? MostFrequent<T>(List<T> lst)
    {
        if (lst.Count == 0)
        {
            return default;
        }
        // ValueTuple<T> wraps each key so that null elements are allowed as dictionary keys (as in Java's HashMap).
        Dictionary<ValueTuple<T>, int> counts = new Dictionary<ValueTuple<T>, int>();
        int top = 0;
        foreach (T item in lst)
        {
            ValueTuple<T> key = new ValueTuple<T>(item);
            counts.TryGetValue(key, out int seen);
            seen++;
            counts[key] = seen;
            top = Math.Max(top, seen);
        }
        foreach (T item in lst)
        {
            if (counts[new ValueTuple<T>(item)] == top)
            {
                return item;
            }
        }
        return default; // unreachable: some element always has the top count
    }

    /**
     * Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the counter, a different
     * one decrements it, and when the counter hits zero the next element becomes the candidate. Every decrement
     * cancels one occurrence of the candidate against one occurrence of something else; since a strict majority
     * outnumbers all other elements combined, it is the one left standing.
     *
     * Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
     * so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
     * used on the prompt's example -- see the erratum above.) Returns null (default) for an empty list.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    public static T? Compute<T>(List<T> lst)
    {
        T? candidate = default;
        int count = 0;
        foreach (T item in lst)
        {
            if (count == 0)
            {
                candidate = item;
            }
            count += EqualityComparer<T>.Default.Equals(item, candidate) ? 1 : -1;
        }
        return candidate;
    }
}

// --- Test Suite ---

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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static void CheckMajority<T>(int number, List<T> lst, T expected)
    {
        List<T> snapshot = new List<T>(lst);
        T? boyerMoore = MajorityElement.Compute(lst);
        T? frequent = MajorityElement.MostFrequent(lst);
        bool ok = EqualityComparer<T>.Default.Equals(boyerMoore, expected)
                && EqualityComparer<T>.Default.Equals(frequent, expected) && lst.SequenceEqual(snapshot);
        Check(number, ok, "lst=" + Fmt(lst) + " | Expected: " + expected + ", Boyer-Moore: " + boyerMoore
                + ", mostFrequent: " + frequent);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> promptExample = new List<int> { 1, 2, 1, 1, 3, 4, 0 };
        int result = MajorityElement.MostFrequent(promptExample);
        Check(1, result == 1, "mostFrequent on the prompt's example | Expected: 1, Got: " + result);

        // Inputs that genuinely have a strict majority: both functions must agree.
        int testNumber = 1;
        CheckMajority(++testNumber, new List<int> { 5 }, 5);
        CheckMajority(++testNumber, new List<int> { 2, 2 }, 2);
        CheckMajority(++testNumber, new List<int> { 3, 3, 4 }, 3);
        CheckMajority(++testNumber, new List<int> { 4, 3, 3 }, 3);                    // majority at the end
        CheckMajority(++testNumber, new List<int> { 1, 2, 2, 1, 1 }, 1);              // candidate flips before settling
        CheckMajority(++testNumber, new List<string> { "a", "b", "a", "c", "a" }, "a");  // non-numeric elements
        CheckMajority(++testNumber, new List<int> { 7, 7, 7, 7 }, 7);
        CheckMajority(++testNumber, new List<int> { 1, 2, 3, 3, 3, 3, 2, 1, 3 }, 3);
        CheckMajority(++testNumber, new List<int> { 0, 0, 1, 1, 0 }, 0);              // zero as the majority

        testNumber++;
        // List<int?> so that "no result" is a real null (a bare int would give default 0).
        Check(testNumber, MajorityElement.MostFrequent(new List<int?>()) == null, "mostFrequent on an empty list | Expected: null");

        return failures > 0 ? 1 : 0;
    }
}
