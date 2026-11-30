/*
 * This problem was asked by IBM.
 *
 * Given a string with repeated characters, rearrange the string so that no
 * two adjacent characters are the same. If this is not possible, return
 * null.
 *
 * For example, given "aaabbc", you could return "ababac". Given "aaab",
 * return null
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_heap_RearrangeNoAdjacent;

public static class RearrangeNoAdjacent
{
    /// <summary>
    /// Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
    /// not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
    /// chosen twice in a row; the character held from the previous step goes back in. Always spending the most
    /// frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
    /// exactly when one exists. If the heap is empty while a held character still has copies left, only that
    /// character remains and it would have to sit next to itself, so the answer is null.
    ///
    /// Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
    /// Characters are UTF-16 units (char); the null input is not allowed.
    ///
    /// (Named Compute because C# forbids a member named like its enclosing type.)
    ///
    /// Time Complexity: O(n log k) for k distinct characters
    /// Space Complexity: O(k)
    /// </summary>
    public static string? Compute(string s)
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
        int[]? held = null;                      // {count, char} skipped this step
        while (heap.Count > 0 || held != null)
        {
            if (heap.Count == 0)
            {
                return null;                     // only the held character is left
            }
            int[] top = heap.Dequeue();
            result.Append((char)top[1]);
            if (held != null)
            {
                heap.Enqueue(held, (-held[0], held[1]));
            }
            held = top[0] - 1 > 0 ? new int[] { top[0] - 1, top[1] } : null;
        }
        return result.ToString();
    }

    /// <summary>Independent feasibility rule: the most common character may fill at most every other slot.</summary>
    public static bool CanRearrange(string s)
    {
        if (s.Length == 0)
        {
            return true;
        }
        Dictionary<char, int> counts = new Dictionary<char, int>();
        int max = 0;
        foreach (char c in s)
        {
            int updated = counts.GetValueOrDefault(c) + 1;
            counts[c] = updated;
            max = Math.Max(max, updated);
        }
        return max <= (s.Length + 1) / 2;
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

    private static bool NoEqualNeighbours(string text)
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

    private static string Sorted(string text)
    {
        char[] chars = text.ToCharArray();
        Array.Sort(chars);
        return new string(chars);
    }

    private static bool Valid(string original, string result)
    {
        return Sorted(result) == Sorted(original) && NoEqualNeighbours(result);
    }

    /// <summary>Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built).</summary>
    private static bool ExistsByPermutations(string s)
    {
        int[] counts = new int[128];
        foreach (char c in s)
        {
            counts[c]++;
        }
        return Search(counts, s.Length, -1);
    }

    private static bool Search(int[] counts, int remaining, int last)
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
                bool found = Search(counts, remaining - 1, c);
                counts[c]++;
                if (found)
                {
                    return true;
                }
            }
        }
        return false;
    }

    /// <summary>Java List.toString of the first (at most 3) entries.</summary>
    private static string FirstThree(List<string> items)
    {
        return "[" + string.Join(", ", items.GetRange(0, Math.Min(3, items.Count))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string? result = RearrangeNoAdjacent.Compute("aaabbc");
        Check(1, "ababac" == result, "prompt example | Expected: ababac, Got: " + (result ?? "null"));

        result = RearrangeNoAdjacent.Compute("aaab");
        Check(2, result == null, "prompt example, impossible | Expected: null, Got: " + (result ?? "null"));

        Check(3, "" == RearrangeNoAdjacent.Compute(""), "empty string");
        Check(4, "a" == RearrangeNoAdjacent.Compute("a"), "single character");
        Check(5, RearrangeNoAdjacent.Compute("aa") == null, "two equal characters | Expected: null");

        result = RearrangeNoAdjacent.Compute("aab");
        Check(6, "aba" == result, "the tightest possible fit | Expected: aba, Got: " + (result ?? "null"));

        result = RearrangeNoAdjacent.Compute("abcabc");
        Check(7, result != null && Valid("abcabc", result), "already balanced | Got: " + (result ?? "null"));

        List<string> bad = new List<string>();
        foreach (string letters in new string[] { "ab", "abc" })
        {
            for (int length = 0; length < 8; length++)
            {
                int total = 1;
                for (int p = 0; p < length; p++)
                {
                    total *= letters.Length;
                }
                for (int code = 0; code < total; code++)
                {
                    StringBuilder sb = new StringBuilder();
                    int rest = code;
                    for (int i = 0; i < length; i++)
                    {
                        sb.Append(letters[rest % letters.Length]);
                        rest /= letters.Length;
                    }
                    string s = sb.ToString();
                    string? r = RearrangeNoAdjacent.Compute(s);
                    bool exists = ExistsByPermutations(s);
                    if (exists != (r != null) || (r != null && !Valid(s, r)))
                    {
                        bad.Add(s);
                    }
                }
            }
        }
        Check(8, bad.Count == 0, "every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over "
                + "permutations | Bad: " + FirstThree(bad));

        JavaRandom rng = new JavaRandom(51);
        bad = new List<string>();
        int possible = 0;
        for (int round = 0; round < 500; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(31);
            for (int i = 0; i < length; i++)
            {
                sb.Append("abcde"[rng.NextInt(5)]);
            }
            string s = sb.ToString();
            string? r = RearrangeNoAdjacent.Compute(s);
            if (r != null)
            {
                possible++;
            }
            if ((r != null) != RearrangeNoAdjacent.CanRearrange(s) || (r != null && !Valid(s, r)))
            {
                bad.Add(s);
            }
        }
        Check(9, bad.Count == 0, "500 seeded random strings agree with the max-count <= ceil(n/2) rule (" + possible
                + " possible) | Bad: " + FirstThree(bad));

        // Extra: a large input on the feasibility boundary.
        StringBuilder big = new StringBuilder();
        for (int i = 0; i < 100_000; i++)
        {
            big.Append(i % 2 == 0 ? 'a' : 'b');
        }
        big.Append('c', 99_999);
        string bigText = big.ToString();
        string? bigResult = RearrangeNoAdjacent.Compute(bigText);
        Check(10, bigResult != null && Valid(bigText, bigResult),
                "199999 characters near the feasibility boundary are rearranged validly");

        return failures > 0 ? 1 : 0;
    }
}
