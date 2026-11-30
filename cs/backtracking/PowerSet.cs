/*
 * This problem was asked by Google.
 *
 * The power set of a set is the set of all its subsets. Write a function
 * that, given a set, generates its power set.
 *
 * For example, given the set {1, 2, 3}, it should return
 * {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
 *
 * You may also use a list or array to represent a set.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_backtracking_PowerSet;

public static class PowerSet
{
    /// <summary>
    /// Iterative doubling: starting from just the empty subset, each new element doubles the collection of
    /// subsets built so far by adding a copy of every existing subset with that element appended. The input
    /// is read in iteration order and is not modified; each subset keeps that order.
    ///
    /// Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
    /// Space Complexity: O(n * 2^n) for the output
    /// </summary>
    public static List<List<T>> Compute<T>(IEnumerable<T> elements)
    {
        List<List<T>> subsets = new List<List<T>>();
        subsets.Add(new List<T>());
        foreach (T elem in elements)
        {
            int size = subsets.Count;
            for (int i = 0; i < size; i++)
            {
                List<T> extended = new List<T>(subsets[i]);
                extended.Add(elem);
                subsets.Add(extended);
            }
        }
        return subsets;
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

    private static string Fmt(IEnumerable<int> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    // Canonical text of a set of ints (order-independent), so sets of sets can be compared by value.
    private static string Key(IEnumerable<int> xs)
    {
        return "{" + string.Join(",", xs.OrderBy(v => v)) + "}";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<int>> inputs = new List<List<int>>
        {
            new List<int> { 1, 2, 3 },
            new List<int>(),
            new List<int> { 1 },
        };
        List<HashSet<string>> expected = new List<HashSet<string>>
        {
            new HashSet<string>
            {
                Key(new int[0]), Key(new[] { 1 }), Key(new[] { 2 }), Key(new[] { 3 }), Key(new[] { 1, 2 }),
                Key(new[] { 1, 3 }), Key(new[] { 2, 3 }), Key(new[] { 1, 2, 3 }),
            },
            new HashSet<string> { Key(new int[0]) },
            new HashSet<string> { Key(new int[0]), Key(new[] { 1 }) },
        };
        for (int i = 0; i < inputs.Count; i++)
        {
            List<int> elements = inputs[i];
            List<List<int>> result = PowerSet.Compute(elements);
            HashSet<string> got = new HashSet<string>();
            foreach (List<int> subset in result)
            {
                got.Add(Key(subset));
            }
            bool countOk = result.Count == (1 << elements.Count);
            Check(i + 1, got.SetEquals(expected[i]) && countOk,
                "Input: " + Fmt(elements) + " | Expected " + (1 << elements.Count) + " subsets, Got " + result.Count);
        }

        return failures > 0 ? 1 : 0;
    }
}
