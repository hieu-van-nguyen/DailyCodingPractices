/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the length of the smallest window that contains every
 * distinct character. Characters may appear more than once in the window.
 *
 * For example, given "jiujitsu", you should return 5, corresponding to the
 * final five letters.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_sliding_window_SmallestWindowAllDistinct;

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

/// <summary>A window's length together with its text (the Python version returns the tuple (length, window)).</summary>
public sealed record Window(int Length, string Text)
{
    // Java's record toString format, kept so the test descriptions read the same.
    public override string ToString()
    {
        return "Window[length=" + Length + ", text=" + Text + "]";
    }
}

public static class SmallestWindowAllDistinct
{
    /// <summary>
    /// Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
    /// window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
    /// record its size and then shrink it from the left as far as it still holds all D (dropping a character that
    /// occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
    /// shrinking). Every character is added once and removed at most once.
    ///
    /// Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
    /// "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
    /// Characters are C# <c>char</c>s (UTF-16 code units).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(D)
    /// </summary>
    public static Window SmallestWindow(string text)
    {
        HashSet<char> all = new HashSet<char>();
        for (int i = 0; i < text.Length; i++)
        {
            all.Add(text[i]);
        }
        int distinct = all.Count;
        Dictionary<char, int> counts = new Dictionary<char, int>();
        int held = 0;
        int bestLength = int.MaxValue;
        int bestStart = 0;
        int left = 0;
        for (int right = 0; right < text.Length; right++)
        {
            char c = text[right];
            counts.TryGetValue(c, out int count);
            count++;
            counts[c] = count;
            if (count == 1)
            {
                held++;
            }
            while (held == distinct)
            {
                if (right - left + 1 < bestLength)
                {
                    bestLength = right - left + 1;
                    bestStart = left;
                }
                char leaving = text[left];
                counts.TryGetValue(leaving, out int remaining);
                remaining--;
                counts[leaving] = remaining;
                if (remaining == 0)
                {
                    held--;
                }
                left++;
            }
        }
        if (text.Length == 0)
        {
            return new Window(0, "");
        }
        return new Window(bestLength, text.Substring(bestStart, bestLength));
    }

    /// <summary>
    /// The number the prompt asks for.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(D)
    /// </summary>
    public static int SmallestWindowLength(string text)
    {
        return SmallestWindow(text).Length;
    }

    /// <summary>
    /// Independent oracle: examine every substring from shortest to longest and take the first that has every
    /// distinct character.
    /// </summary>
    public static Window SmallestWindowByBruteForce(string text)
    {
        HashSet<char> distinct = new HashSet<char>();
        for (int i = 0; i < text.Length; i++)
        {
            distinct.Add(text[i]);
        }
        for (int length = 1; length <= text.Length; length++)
        {
            for (int start = 0; start + length <= text.Length; start++)
            {
                HashSet<char> inside = new HashSet<char>();
                for (int i = start; i < start + length; i++)
                {
                    inside.Add(text[i]);
                }
                if (inside.SetEquals(distinct))
                {
                    return new Window(length, text.Substring(start, length));
                }
            }
        }
        return new Window(0, "");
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

        Window result = SmallestWindowAllDistinct.SmallestWindow("jiujitsu");
        bool ok = result.Equals(new Window(5, "ujits")) && new HashSet<char> { 'j', 'i', 't', 's', 'u' }.Count == 5
                && "jitsu".Length == result.Length;
        Check(1, ok, "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two "
                + "shortest; the leftmost, 'ujits', is returned | Got: " + result);

        string[] texts = { "", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb" };
        Window[] expecteds =
        {
            new Window(0, ""), new Window(1, "a"), new Window(1, "a"), new Window(3, "abc"), new Window(3, "abc"),
            new Window(4, "dbca"), new Window(9, "abbbbbbbc"), new Window(2, "ab"), new Window(3, "zyx"),
            new Window(2, "ab"),
        };
        int number = 1;
        for (int i = 0; i < texts.Length; i++)
        {
            number++;
            Window got = SmallestWindowAllDistinct.SmallestWindow(texts[i]);
            Window oracle = SmallestWindowAllDistinct.SmallestWindowByBruteForce(texts[i]);
            Check(number, got.Length == oracle.Length && got.Equals(expecteds[i]), "\"" + texts[i]
                    + "\" | Expected: " + expecteds[i] + ", Got: " + got + ", brute force: " + oracle);
        }

        number++;
        Check(number, SmallestWindowAllDistinct.SmallestWindowLength("jiujitsu") == 5, "the length helper returns just the number");

        number++;
        JavaRandom rng = new JavaRandom(132);
        List<string> bad = new List<string>();
        for (int round = 0; round < 1500; round++)
        {
            int alphabet = 1 + rng.NextInt(5);
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(15);
            for (int i = 0; i < length; i++)
            {
                sb.Append((char)('a' + rng.NextInt(alphabet)));
            }
            string text = sb.ToString();
            if (!SmallestWindowAllDistinct.SmallestWindow(text).Equals(SmallestWindowAllDistinct.SmallestWindowByBruteForce(text)))
            {
                bad.Add(text);
            }
        }
        Check(number, bad.Count == 0, "1500 seeded random strings match trying every substring (length and leftmost "
                + "window) | Bad: " + FmtList(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        string big = Repeat("ab", 100_000) + "c" + Repeat("ba", 100_000);
        Check(number, SmallestWindowAllDistinct.SmallestWindow(big).Length == 3, "a 400001-character string is handled in linear time");

        return failures > 0 ? 1 : 0;
    }
}
