/*
 * This problem was asked by Twitter.
 *
 * A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
 *
 * Create a program that finds all strobogrammatic numbers with N digits.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_math_StrobogrammaticNumbers;

public static class StrobogrammaticNumbers
{
    private static readonly string[][] Pairs = new string[][]
    {
        new string[] { "0", "0" },
        new string[] { "1", "1" },
        new string[] { "8", "8" },
        new string[] { "6", "9" },
        new string[] { "9", "6" },
    };

    private static readonly string[] Centers = new string[] { "0", "1", "8" };   // digits that look the same upside down

    /**
     * Rotating by 180 degrees reverses the digit order and turns each digit upside down: 0, 1, 8 stay, 6 and 9
     * swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when digit i and digit
     * N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has a
     * self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
     * ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
     * number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
     *
     * Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
     * otherwise ArgumentException. The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2)
     * for odd N >= 3.
     *
     * Time Complexity: O(N * count)
     * Space Complexity: O(N * count)
     */
    public static List<string> Compute(int n)
    {
        if (n < 1)
        {
            throw new ArgumentException("n must be a positive integer");
        }
        List<string> layer = new List<string>();
        if (n % 2 == 0)
        {
            layer.Add("");
        }
        else
        {
            layer.AddRange(Centers);
        }
        int width = layer[0].Length;
        while (width < n)
        {
            bool outermost = width + 2 == n;
            List<string> next = new List<string>();
            foreach (string middle in layer)
            {
                foreach (string[] pair in Pairs)
                {
                    if (outermost && pair[0] == "0")
                    {
                        continue;
                    }
                    next.Add(pair[0] + middle + pair[1]);
                }
            }
            layer = next;
            width += 2;
        }
        if (n == 1)
        {
            layer.RemoveAll(d => d == "0");
        }
        layer.Sort((a, b) => string.CompareOrdinal(a, b));
        return layer;
    }

    /** Rotate the digits explicitly and compare. */
    public static bool IsStrobogrammatic(string text)
    {
        StringBuilder rotated = new StringBuilder();
        for (int i = text.Length - 1; i >= 0; i--)
        {
            char c = text[i];
            switch (c)
            {
                case '0':
                case '1':
                case '8':
                    rotated.Append(c);
                    break;
                case '6':
                    rotated.Append('9');
                    break;
                case '9':
                    rotated.Append('6');
                    break;
                default:
                    return false;
            }
        }
        return rotated.ToString() == text;
    }

    /** Independent oracle: check every N-digit number (N between 1 and 18 so the range fits in a long). */
    public static List<string> StrobogrammaticByBruteForce(int n)
    {
        if (n < 1 || n > 18)
        {
            throw new ArgumentException("n must be between 1 and 18");
        }
        long low = 1;
        for (int i = 1; i < n; i++)
        {
            low *= 10;
        }
        long high = low * 10;   // exclusive
        List<string> result = new List<string>();
        for (long v = low; v < high; v++)
        {
            string s = v.ToString(CultureInfo.InvariantCulture);
            if (IsStrobogrammatic(s))
            {
                result.Add(s);
            }
        }
        return result;
    }
}

public static class Program
{
    // --- Test Suite ---

    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    /// <summary>Formats a sequence like Java's List.toString: [a, b, c].</summary>
    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Check(1, StrobogrammaticNumbers.IsStrobogrammatic("16891") && !StrobogrammaticNumbers.IsStrobogrammatic("1689") && !StrobogrammaticNumbers.IsStrobogrammatic("12"),
                "prompt example: 16891 is strobogrammatic (sanity check of the rotation test)");

        int[] ns = new int[] { 1, 2, 3 };
        List<List<string>> expecteds = new List<List<string>>
        {
            new List<string> { "1", "8" },
            new List<string> { "11", "69", "88", "96" },
            new List<string> { "101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986" },
        };
        int number = 1;
        for (int i = 0; i < ns.Length; i++)
        {
            number++;
            List<string> result = StrobogrammaticNumbers.Compute(ns[i]);
            Check(number, result.SequenceEqual(expecteds[i]),
                    "N=" + ns[i] + " | Expected: " + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        number++;
        List<int> bad = new List<int>();
        for (int n = 1; n < 8; n++)
        {
            if (!StrobogrammaticNumbers.Compute(n).SequenceEqual(StrobogrammaticNumbers.StrobogrammaticByBruteForce(n)))
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "N = 1..7 equals the brute-force check of every N-digit number | Bad N: " + Fmt(bad));

        number++;
        List<string> five = StrobogrammaticNumbers.Compute(5);
        Check(number, five.Contains("16891") && five.Count == 60,
                "N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got " + five.Count);

        number++;
        List<long> counts = new List<long>();
        List<long> formula = new List<long>();
        for (int n = 2; n <= 12; n++)
        {
            counts.Add((long)StrobogrammaticNumbers.Compute(n).Count);
            long pow = 1;
            if (n % 2 == 0)
            {
                for (int i = 0; i < n / 2 - 1; i++)
                {
                    pow *= 5;
                }
                formula.Add(4 * pow);
            }
            else
            {
                for (int i = 0; i < (n - 3) / 2; i++)
                {
                    pow *= 5;
                }
                formula.Add(12 * pow);
            }
        }
        Check(number, counts.SequenceEqual(formula), "counts for N = 2..12 follow the closed form | Got: " + Fmt(counts));

        number++;
        List<string> ten = StrobogrammaticNumbers.Compute(10);
        HashSet<string> distinct = new HashSet<string>(ten);
        bool ok = distinct.Count == ten.Count;
        foreach (string x in ten)
        {
            ok &= StrobogrammaticNumbers.IsStrobogrammatic(x) && x[0] != '0' && x.Length == 10;
        }
        Check(number, ok, "N=10: " + ten.Count + " distinct valid numbers, none starting with 0");

        // Python also rejects 2.5, "3", None and True here (type errors); in C# the parameter is an int, so
        // the nearest meaningful check is the extreme and non-positive values.
        number++;
        List<int> errors = new List<int>();
        foreach (int badInput in new int[] { 0, -3, int.MinValue, -1 })
        {
            try
            {
                StrobogrammaticNumbers.Compute(badInput);
                errors.Add(badInput);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0, "N below 1 raises ArgumentException | Accepted: " + Fmt(errors));

        return failures > 0 ? 1 : 0;
    }
}
