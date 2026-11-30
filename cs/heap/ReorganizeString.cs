/*
 * This problem was asked by Flexport.
 *
 * Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return null.
 *
 * For example, if s = yyz then return yzy. If s = yyy then return null
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_heap_ReorganizeString;

public static class ReorganizeString
{
    /// <summary>
    /// Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
    /// not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
    /// in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
    /// held back with count left, the same character would have to be adjacent to itself: return null.
    /// A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
    /// count &lt;= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
    /// result is deterministic (for yyz it is yzy). Characters are UTF-16 units (char).
    ///
    /// Time Complexity: O(n log k) for k distinct characters
    /// Space Complexity: O(n)
    /// </summary>
    public static string? Reorganize(string s)
    {
        Dictionary<char, int> counts = new Dictionary<char, int>();
        foreach (char c in s)
        {
            counts[c] = counts.GetValueOrDefault(c) + 1;
        }
        // Entries are {count, char}: larger count first, then smaller char first (priority is {-count, char}).
        PriorityQueue<int[], (int, int)> heap = new PriorityQueue<int[], (int, int)>();
        foreach (KeyValuePair<char, int> e in counts)
        {
            heap.Enqueue(new int[] { e.Value, e.Key }, (-e.Value, e.Key));
        }

        StringBuilder result = new StringBuilder(s.Length);
        int[]? held = null;                      // {count, char} of the last placed character
        while (heap.Count > 0)
        {
            int[] top = heap.Dequeue();
            result.Append((char)top[1]);
            if (held != null)
            {
                heap.Enqueue(held, (-held[0], held[1]));
            }
            held = top[0] - 1 > 0 ? new int[] { top[0] - 1, top[1] } : null;
        }
        if (held != null)
        {
            return null;
        }
        return result.ToString();
    }

    public static bool HasNoEqualNeighbours(string text)
    {
        for (int i = 1; i < text.Length; i++)
        {
            if (text[i] == text[i - 1])
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Independent oracle: try every distinct permutation.</summary>
    public static bool CanReorganizeByBruteForce(string s)
    {
        int[] counts = new int[128];
        foreach (char c in s)
        {
            counts[c]++;
        }
        return AnyPermutationValid(counts, s.Length, -1);
    }

    // Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
    // letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
    private static bool AnyPermutationValid(int[] counts, int remaining, int last)
    {
        if (remaining == 0)
        {
            return true;
        }
        for (int c = 0; c < counts.Length; c++)
        {
            if (counts[c] > 0 && c != last)
            {
                counts[c]--;
                bool found = AnyPermutationValid(counts, remaining - 1, c);
                counts[c]++;
                if (found)
                {
                    return true;
                }
            }
        }
        return false;
    }
}

// --- Test Suite ---

/// <summary>Exact port of java.util.Random's 48-bit LCG.</summary>
public sealed class JavaRandom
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
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    private static string Sorted(string text)
    {
        char[] chars = text.ToCharArray();
        Array.Sort(chars);
        return new string(chars);
    }

    private static string Quote(string? s)
    {
        return s == null ? "null" : "'" + s + "'";
    }

    private static string Repeat(string unit, int times)
    {
        StringBuilder sb = new StringBuilder(unit.Length * times);
        for (int i = 0; i < times; i++)
        {
            sb.Append(unit);
        }
        return sb.ToString();
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string? result = ReorganizeString.Reorganize("yyz");
        Check(1, "yzy" == result, "prompt example: yyz -> yzy | Got: " + (result ?? "null"));

        result = ReorganizeString.Reorganize("yyy");
        Check(2, result == null, "prompt example: yyy -> null | Got: " + (result ?? "null"));

        (string Input, string? Expected)[] testCases =
        {
            ("", ""), ("a", "a"), ("ab", "ab"), ("aab", "aba"), ("aaab", null), ("aabb", "abab"),
            ("aaabb", "ababa"), ("aaaaabbc", null), ("aaaabbc", "ababaca"),
        };
        int number = 2;
        foreach (var testCase in testCases)
        {
            number++;
            result = ReorganizeString.Reorganize(testCase.Input);
            Check(number, result == testCase.Expected, Quote(testCase.Input) + " | Expected: "
                    + Quote(testCase.Expected) + ", Got: " + Quote(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(171);
        List<string> bad = new List<string>();
        int solvable = 0;
        for (int round = 0; round < 1500; round++)
        {
            int alphabet = 1 + rng.NextInt(4);
            int length = rng.NextInt(8);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < length; i++)
            {
                sb.Append("abcd"[rng.NextInt(alphabet)]);
            }
            string candidate = sb.ToString();
            result = ReorganizeString.Reorganize(candidate);
            bool expected = ReorganizeString.CanReorganizeByBruteForce(candidate);
            if (expected)
            {
                solvable++;
            }
            if ((result != null) != expected
                    || (result != null && (Sorted(result) != Sorted(candidate) || !ReorganizeString.HasNoEqualNeighbours(result))))
            {
                bad.Add(candidate);
            }
        }
        string badText = "[" + string.Join(", ", bad.GetRange(0, Math.Min(3, bad.Count))) + "]";
        Check(number, bad.Count == 0 && solvable > 300, "1500 seeded random strings: possible/impossible matches brute "
                + "force (" + solvable + " possible) and every answer is a valid rearrangement | Bad: "
                + badText);

        number++;
        string bigText = Repeat("ab", 50_000) + Repeat("c", 49_999);
        result = ReorganizeString.Reorganize(bigText);
        bool ok = result != null && Sorted(result) == Sorted(bigText) && ReorganizeString.HasNoEqualNeighbours(result);
        Check(number, ok, "150000 characters on the feasibility boundary (a character filling every other slot) in "
                + "n log k");

        number++;
        Check(number, ReorganizeString.Reorganize(Repeat("c", 50_002) + Repeat("ab", 25_000)) == null,
                "one character just over the limit (50002 of 100002) is impossible");

        return failures > 0 ? 1 : 0;
    }
}
