/*
 * This problem was asked by Microsoft.
 *
 * Compute the running median of a sequence of numbers. That is, given a
 * stream of numbers, print out the median of the list so far on each new
 * element.
 *
 * Recall that the median of an even-numbered list is the average of the
 * two middle numbers.
 *
 * For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
 * should print out:
 *
 * 2
 * 1.5
 * 2
 * 3.5
 * 2
 * 2
 * 2
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_heap_RunningMedian;

/// <summary>Thrown when there is no median yet (stands in for java.util.NoSuchElementException).</summary>
public sealed class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

public class RunningMedian
{
    // Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
    // Comparators are used instead of negating values, so int.MinValue is safe.
    private readonly PriorityQueue<int, int> low = new PriorityQueue<int, int>(Comparer<int>.Create((a, b) => b.CompareTo(a)));
    private readonly PriorityQueue<int, int> high = new PriorityQueue<int, int>();

    /// <summary>
    /// Pushes the number through the lower half into the upper half, then moves one element back if the upper half
    /// became larger, so the lower half always holds the same number of elements as the upper half or one more.
    ///
    /// Time Complexity: O(log n) per insertion
    /// Space Complexity: O(n) total across all insertions
    /// </summary>
    public void Insert(int num)
    {
        low.Enqueue(num, num);
        int moved = low.Dequeue();
        high.Enqueue(moved, moved);

        if (high.Count > low.Count)
        {
            int back = high.Dequeue();
            low.Enqueue(back, back);
        }
    }

    /// <summary>
    /// Median of everything inserted so far: the middle element, or the average of the two middle elements for an
    /// even count (a whole-valued double such as 2.0 where Python returns the int 2). Throws
    /// NoSuchElementException when nothing was inserted (Python raises IndexError).
    ///
    /// Time Complexity: O(1)
    /// </summary>
    public double Median()
    {
        if (low.Count == 0)
        {
            throw new NoSuchElementException("no numbers inserted yet");
        }
        if (low.Count > high.Count)
        {
            return low.Peek();
        }
        long total = (long)low.Peek() + high.Peek();
        return total / 2.0;
    }

    public static double[] RunningMedians(int[] stream)
    {
        RunningMedian rm = new RunningMedian();
        double[] medians = new double[stream.Length];
        for (int i = 0; i < stream.Length; i++)
        {
            rm.Insert(stream[i]);
            medians[i] = rm.Median();
        }
        return medians;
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

    /// <summary>Formats a double like Java's Double.toString (1.0, 1.5, 2.147483648E9).</summary>
    private static string JavaDouble(double v)
    {
        if (double.IsNaN(v))
        {
            return "NaN";
        }
        if (double.IsPositiveInfinity(v))
        {
            return "Infinity";
        }
        if (double.IsNegativeInfinity(v))
        {
            return "-Infinity";
        }
        if (v == 0)
        {
            return double.IsNegative(v) ? "-0.0" : "0.0";
        }
        double abs = Math.Abs(v);
        string r = abs.ToString("R", CultureInfo.InvariantCulture);
        string sign = v < 0 ? "-" : "";
        if (abs >= 1e-3 && abs < 1e7)
        {
            return sign + (r.Contains('.') ? r : r + ".0");
        }
        int exp10 = 0;
        string mant = r;
        int ePos = r.IndexOfAny(new[] { 'E', 'e' });
        if (ePos >= 0)
        {
            exp10 = int.Parse(r.Substring(ePos + 1), CultureInfo.InvariantCulture);
            mant = r.Substring(0, ePos);
        }
        int dot = mant.IndexOf('.');
        string intPart = dot >= 0 ? mant.Substring(0, dot) : mant;
        string frac = dot >= 0 ? mant.Substring(dot + 1) : "";
        string digits = intPart + frac;
        int pointPos = intPart.Length + exp10;
        int lead = 0;
        while (lead < digits.Length - 1 && digits[lead] == '0')
        {
            lead++;
        }
        digits = digits.Substring(lead);
        pointPos -= lead;
        digits = digits.TrimEnd('0');
        if (digits.Length == 0)
        {
            digits = "0";
        }
        string m = digits.Substring(0, 1) + "." + (digits.Length > 1 ? digits.Substring(1) : "0");
        return sign + m + "E" + (pointPos - 1).ToString(CultureInfo.InvariantCulture);
    }

    private static string Str(double[] values)
    {
        return "[" + string.Join(", ", values.Select(JavaDouble)) + "]";
    }

    private static string Str(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] streams =
        {
            new int[] { 2, 1, 5, 7, 2, 0, 5 }, new int[] { 5 }, new int[] { 1, 2 }, new int[] { 3, 1, 2 },
        };
        double[][] expecteds =
        {
            new double[] { 2, 1.5, 2, 3.5, 2, 2, 2 }, new double[] { 5 }, new double[] { 1, 1.5 }, new double[] { 3, 2, 2 },
        };
        int number = 0;
        for (int i = 0; i < streams.Length; i++)
        {
            number++;
            double[] result = RunningMedian.RunningMedians(streams[i]);
            // The Python test also compares int-vs-float types; here values are compared exactly (halves are
            // exactly representable in a double).
            Check(number, result.SequenceEqual(expecteds[i]), "Input: " + Str(streams[i])
                    + " | Expected: " + Str(expecteds[i]) + ", Got: " + Str(result));
        }

        number++;
        bool emptyFails = false;
        try
        {
            new RunningMedian().Median();
        }
        catch (NoSuchElementException)
        {
            emptyFails = true;
        }
        Check(number, emptyFails, "median() with nothing inserted raises NoSuchElementException");

        number++;
        double[] extremes = RunningMedian.RunningMedians(new int[] { int.MinValue, int.MaxValue, int.MaxValue,
            int.MinValue });
        double[] expectedExtremes = { int.MinValue, -0.5, int.MaxValue, -0.5 };
        Check(number, extremes.SequenceEqual(expectedExtremes),
                "extreme int values neither overflow nor mis-order | Got: " + Str(extremes));

        number++;
        JavaRandom rng = new JavaRandom(33);
        int bad = 0;
        for (int round = 0; round < 300; round++)
        {
            int[] stream = new int[1 + rng.NextInt(40)];
            for (int i = 0; i < stream.Length; i++)
            {
                stream[i] = rng.NextInt(41) - 20;
            }
            double[] result = RunningMedian.RunningMedians(stream);
            for (int i = 0; i < stream.Length; i++)
            {
                int[] prefix = new int[i + 1];
                Array.Copy(stream, prefix, i + 1);
                Array.Sort(prefix);
                double expected = prefix.Length % 2 == 1 ? prefix[prefix.Length / 2]
                        : (prefix[prefix.Length / 2 - 1] + prefix[prefix.Length / 2]) / 2.0;
                if (result[i] != expected)
                {
                    bad++;
                }
            }
        }
        Check(number, bad == 0, "300 seeded random streams match sorting every prefix | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
