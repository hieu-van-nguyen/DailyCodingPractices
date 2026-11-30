/*
 * This problem was asked by Microsoft.
 *
 * Given a number in the form of a list of digits, return all possible
 * permutations.
 *
 * For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
 * [3,1,2],[3,2,1]].
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_backtracking_Permutations;

public static class Permutations
{
    /// <summary>
    /// Backtracking: build each permutation one position at a time, at each step choosing an unused digit (tracked
    /// by a used array rather than removing from the input, so the original order is preserved for
    /// choosing digits in input order) and recursing into the remaining positions. Choosing digits in their
    /// original left-to-right order at every step produces the permutations in lexicographic order for free when
    /// the input itself is already sorted. An empty input yields a list holding one empty permutation.
    ///
    /// (Java name permutations is renamed Compute: a member may not share its enclosing type's name, CS0542.)
    ///
    /// Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
    /// Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
    /// </summary>
    public static List<List<T>> Compute<T>(List<T> digits)
    {
        List<List<T>> result = new List<List<T>>();
        Backtrack(digits, new List<T>(), new bool[digits.Count], result);
        return result;
    }

    private static void Backtrack<T>(List<T> digits, List<T> current, bool[] used, List<List<T>> result)
    {
        if (current.Count == digits.Count)
        {
            result.Add(new List<T>(current));
            return;
        }
        for (int i = 0; i < digits.Count; i++)
        {
            if (!used[i])
            {
                used[i] = true;
                current.Add(digits[i]);
                Backtrack(digits, current, used, result);
                current.RemoveAt(current.Count - 1);
                used[i] = false;
            }
        }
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

    private static string Fmt(List<List<int>> lists)
    {
        return "[" + string.Join(", ", lists.Select(l => "[" + string.Join(", ", l) + "]")) + "]";
    }

    private static bool SameLists(List<List<int>> a, List<List<int>> b)
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        for (int i = 0; i < a.Count; i++)
        {
            if (!a[i].SequenceEqual(b[i]))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<int>> result1 = Permutations.Compute(new List<int> { 1, 2, 3 });
        List<List<int>> expected1 = new List<List<int>>
        {
            new List<int> { 1, 2, 3 }, new List<int> { 1, 3, 2 }, new List<int> { 2, 1, 3 },
            new List<int> { 2, 3, 1 }, new List<int> { 3, 1, 2 }, new List<int> { 3, 2, 1 }
        };
        Check(1, SameLists(result1, expected1),
            "permutations([1,2,3]) | Expected: " + Fmt(expected1) + ", Got: " + Fmt(result1));

        List<List<int>> result2 = Permutations.Compute(new List<int>());
        Check(2, SameLists(result2, new List<List<int>> { new List<int>() }),
            "permutations([]) | Expected: [[]], Got: " + Fmt(result2));

        List<List<int>> result3 = Permutations.Compute(new List<int> { 7 });
        Check(3, SameLists(result3, new List<List<int>> { new List<int> { 7 } }),
            "permutations([7]) | Expected: [[7]], Got: " + Fmt(result3));

        List<List<int>> result4 = Permutations.Compute(new List<int> { 1, 2 });
        List<List<int>> expected4 = new List<List<int>> { new List<int> { 1, 2 }, new List<int> { 2, 1 } };
        Check(4, SameLists(result4, expected4),
            "permutations([1,2]) | Expected: " + Fmt(expected4) + ", Got: " + Fmt(result4));

        return failures > 0 ? 1 : 0;
    }
}
