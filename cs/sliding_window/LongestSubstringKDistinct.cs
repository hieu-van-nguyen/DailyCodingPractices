/*
 * This problem was asked by Amazon.
 *
 * Given an integer k and a string s, find the length of the longest substring
 * that contains at most k distinct characters.
 *
 * For example, given s = "abcba" and k = 2, the longest substring with k
 * distinct characters is "bcb".
 *
 * This problem was asked by Google.
 *
 * A girl is walking along an apple orchard with a bag in each hand. She
 * likes to pick apples from each tree as she goes along, but is meticulous
 * about not putting different kinds of apples in the same bag.
 *
 * Given an input describing the types of apples she will pass on her path,
 * in order, determine the length of the longest portion of her path that
 * consists of just two types of apple trees.
 *
 * For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
 * portion will involve types 1 and 3, with a length of four.
 *
 * (The orchard is the same problem with k = 2 and a list of tree types
 * instead of a string: the function only indexes and iterates, so any
 * list of items with Equals/GetHashCode works.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_sliding_window_LongestSubstringKDistinct;

internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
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
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class LongestSubstringKDistinct
{
    /// <summary>
    /// Classic variable-size sliding window: expand the right edge, and while the window holds more than k
    /// distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
    /// the input is empty. Works on any list of items (the orchard version); the string overload treats each
    /// UTF-16 char as an item.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k) for the item-count window
    /// </summary>
    public static int Compute<T>(List<T> s, int k) where T : notnull
    {
        if (k <= 0 || s.Count == 0)
        {
            return 0;
        }

        Dictionary<T, int> counts = new Dictionary<T, int>();
        int left = 0;
        int best = 0;

        for (int right = 0; right < s.Count; right++)
        {
            T rightItem = s[right];
            counts.TryGetValue(rightItem, out int rightCount);
            counts[rightItem] = rightCount + 1;

            while (counts.Count > k)
            {
                T leftItem = s[left];
                int leftCount = counts[leftItem] - 1;
                if (leftCount == 0)
                {
                    counts.Remove(leftItem);
                }
                else
                {
                    counts[leftItem] = leftCount;
                }
                left++;
            }

            best = Math.Max(best, right - left + 1);
        }

        return best;
    }

    /// <summary>The string version of the problem.</summary>
    public static int Compute(string s, int k)
    {
        List<char> chars = new List<char>(s.Length);
        for (int i = 0; i < s.Length; i++)
        {
            chars.Add(s[i]);
        }
        return Compute(chars, k);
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

    private static string FmtList<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] strings = { "abcba", "aa", "", "abc", "eceba", "aaaa" };
        int[] ks = { 2, 1, 2, 0, 2, 5 };
        int[] expecteds = { 3, 2, 0, 0, 3, 4 };   // "bcb", "aa", -, -, "ece", k larger than distinct chars present

        int number = 0;
        for (int i = 0; i < strings.Length; i++)
        {
            number++;
            int result = LongestSubstringKDistinct.Compute(strings[i], ks[i]);
            Check(number, result == expecteds[i], "s: \"" + strings[i] + "\", k: " + ks[i] + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        List<List<int>> orchards = new List<List<int>>
        {
            new List<int> { 2, 1, 2, 3, 3, 1, 3, 5 },      // the prompt: trees 1 and 3
            new List<int> { 1, 2, 1 },
            new List<int> { 0, 1, 2, 2 },
            new List<int> { 1, 2, 3, 2, 2 },
            new List<int> { 7 },
            new List<int>(),
        };
        int[] orchardExpected = { 4, 3, 3, 4, 1, 0 };
        for (int i = 0; i < orchards.Count; i++)
        {
            number++;
            int result = LongestSubstringKDistinct.Compute(orchards[i], 2);
            Check(number, result == orchardExpected[i], "orchard " + FmtList(orchards[i]) + ", k=2 | Expected: " + orchardExpected[i]
                    + ", Got: " + result);
        }

        JavaRandom rng = new JavaRandom(81);
        List<string> bad = new List<string>();
        for (int round = 0; round < 500; round++)
        {
            List<int> trees = new List<int>();
            int length = rng.NextInt(13);
            for (int i = 0; i < length; i++)
            {
                trees.Add(rng.NextInt(5));
            }
            int k = 1 + rng.NextInt(3);
            int expected = 0;
            for (int i = 0; i < trees.Count; i++)
            {
                for (int j = i; j <= trees.Count; j++)
                {
                    if (new HashSet<int>(trees.GetRange(i, j - i)).Count <= k)
                    {
                        expected = Math.Max(expected, j - i);
                    }
                }
            }
            if (LongestSubstringKDistinct.Compute(trees, k) != expected)
            {
                bad.Add(FmtList(trees) + " k=" + k);
            }
        }
        number++;
        Check(number, bad.Count == 0, "500 seeded random orchards match checking every window | Bad: "
                + FmtList(bad.GetRange(0, Math.Min(2, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
