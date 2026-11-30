/*
 * This problem was asked by Twitter.
 *
 * A permutation can be specified by an array P, where P[i] represents the
 * location of the element at i in the permutation. For example, [2, 1, 0]
 * represents the permutation where elements at the index 0 and 2 are
 * swapped.
 *
 * Given an array and a permutation, apply the permutation to the array. For
 * example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
 * return ["c", "b", "a"]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_ApplyPermutation;

public static class ApplyPermutation
{
    /// <summary>
    /// Applies the permutation to the items and returns a new list.
    ///
    /// Reading: permutation[i] is the NEW position of the element currently at index i, so
    /// result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
    /// distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
    /// with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
    /// The wording "location of the element at i" supports the reading used here.)
    ///
    /// The input list is not modified. Throws ArgumentException if the lengths differ or the
    /// permutation is not a rearrangement of 0..n-1.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static List<T> Compute<T>(List<T> items, int[] permutation)
    {
        int n = items.Count;
        if (permutation.Length != n || !IsRearrangement(permutation))
        {
            throw new ArgumentException("permutation must contain each index 0..n-1 exactly once");
        }

        List<T> result = new List<T>(n);
        for (int i = 0; i < n; i++)
        {
            result.Add(default!);
        }
        for (int i = 0; i < n; i++)
        {
            result[permutation[i]] = items[i];
        }
        return result;
    }

    private static bool IsRearrangement(int[] permutation)
    {
        bool[] seen = new bool[permutation.Length];
        foreach (int destination in permutation)
        {
            if (destination < 0 || destination >= permutation.Length || seen[destination])
            {
                return false;
            }
            seen[destination] = true;
        }
        return true;
    }

    /// <summary>
    /// The permutation that undoes the given permutation: inverse[permutation[i]] = i.
    /// </summary>
    public static int[] InvertPermutation(int[] permutation)
    {
        int[] inverse = new int[permutation.Length];
        for (int i = 0; i < permutation.Length; i++)
        {
            inverse[permutation[i]] = i;
        }
        return inverse;
    }
}

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return (int)(seed >>> (48 - bits));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    public static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

public static class Fmt
{
    public static string Seq<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> result = ApplyPermutation.Compute(new List<string> { "a", "b", "c" }, new int[] { 2, 1, 0 });
        Check(1, result.SequenceEqual(new List<string> { "c", "b", "a" }), $"prompt example | Expected: [c, b, a], Got: {Fmt.Seq(result)}");

        result = ApplyPermutation.Compute(new List<string> { "a", "b", "c" }, new int[] { 1, 2, 0 });
        Check(2, result.SequenceEqual(new List<string> { "c", "a", "b" }),
                $"a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: {Fmt.Seq(result)}");

        Check(3, ApplyPermutation.Compute(new List<string>(), new int[0]).Count == 0, "empty");
        Check(4, ApplyPermutation.Compute(new List<int> { 5, 6, 7 }, new int[] { 0, 1, 2 }).SequenceEqual(new List<int> { 5, 6, 7 }), "identity permutation");

        List<string> letters = new List<string> { "w", "x", "y", "z" };
        int[] permutation = { 3, 0, 2, 1 };
        bool ok = ApplyPermutation.Compute(ApplyPermutation.Compute(letters, permutation), ApplyPermutation.InvertPermutation(permutation)).SequenceEqual(letters);
        Check(5, ok, "the inverse permutation restores the original");

        List<string> source = new List<string> { "a", "b", "c" };
        ApplyPermutation.Compute(source, new int[] { 2, 1, 0 });
        Check(6, source.SequenceEqual(new List<string> { "a", "b", "c" }), "input is not modified");

        int[][] badItems = { new int[] { 1, 2, 3 }, new int[] { 1, 2, 3 }, new int[] { 1, 2 } };
        int[][] badPermutations = { new int[] { 0, 0, 1 }, new int[] { 0, 1 }, new int[] { 1, 2 } };
        for (int c = 0; c < badItems.Length; c++)
        {
            int number = 7 + c;
            List<int> items = new List<int>();
            foreach (int value in badItems[c])
            {
                items.Add(value);
            }
            string badText = Fmt.Seq(badPermutations[c]);
            try
            {
                ApplyPermutation.Compute(items, badPermutations[c]);
                Check(number, false, $"invalid permutation {badText} | Expected: ArgumentException");
            }
            catch (ArgumentException)
            {
                Check(number, true, $"invalid permutation {badText} raises ArgumentException");
            }
        }

        JavaRandom rng = new JavaRandom(32);
        int bad = 0;
        string firstBad = "[]";
        for (int round = 0; round < 200; round++)
        {
            int n = rng.NextInt(10);
            List<int> items = new List<int>();
            List<int> order = new List<int>();
            for (int i = 0; i < n; i++)
            {
                items.Add(rng.NextInt(100));
                order.Add(i);
            }
            JavaRandom.Shuffle(order, rng);
            int[] p = new int[n];
            for (int i = 0; i < n; i++)
            {
                p[i] = order[i];
            }
            List<int> placed = ApplyPermutation.Compute(items, p);
            bool good = true;
            for (int i = 0; i < n; i++)
            {
                if (placed[p[i]] != items[i])
                {
                    good = false;
                }
            }
            if (!good)
            {
                if (bad == 0)
                {
                    firstBad = Fmt.Seq(items) + " with " + Fmt.Seq(p);
                }
                bad++;
            }
        }
        Check(10, bad == 0, $"200 seeded random permutations place every element where P says | Bad: {(bad == 0 ? "[]" : firstBad)}");

        return failures > 0 ? 1 : 0;
    }
}
