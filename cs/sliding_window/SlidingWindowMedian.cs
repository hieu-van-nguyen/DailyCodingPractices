/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
 *
 * For example, given the following array and k = 3:
 *
 * [-1, 5, 13, 8, 2, 3, 3, 1]
 * Your function should print out the following:
 *
 * 5 <- median of [-1, 5, 13]
 * 8 <- median of [5, 13, 8]
 * 8 <- median of [13, 8, 2]
 * 3 <- median of [8, 2, 3]
 * 3 <- median of [2, 3, 3]
 * 3 <- median of [3, 3, 1]
 * Recall that the median of an even-sized list is the average of the two middle numbers.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

namespace Dcp_sliding_window_SlidingWindowMedian;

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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

public static class SlidingWindowMedian
{
    /// <summary>Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes).</summary>
    private sealed class Window
    {
        public readonly PriorityQueue<double, double> Low =
            new PriorityQueue<double, double>(Comparer<double>.Create((a, b) => b.CompareTo(a)));   // max-heap: smaller half
        public readonly PriorityQueue<double, double> High = new PriorityQueue<double, double>();   // min-heap: larger half
        public readonly Dictionary<double, int> Delayed = new Dictionary<double, int>();
        public int LowSize = 0;
        public int HighSize = 0;

        private void AddDelayed(double value, int delta)
        {
            Delayed.TryGetValue(value, out int current);
            Delayed[value] = current + delta;
        }

        public void Prune(PriorityQueue<double, double> heap)
        {
            while (heap.Count > 0 && Delayed.TryGetValue(heap.Peek(), out int pending) && pending > 0)
            {
                AddDelayed(heap.Peek(), -1);
                heap.Dequeue();
            }
        }

        public void Rebalance()
        {
            if (LowSize > HighSize + 1)
            {
                double moved = Low.Dequeue();
                High.Enqueue(moved, moved);
                LowSize--;
                HighSize++;
                Prune(Low);
            }
            else if (LowSize < HighSize)
            {
                double moved = High.Dequeue();
                Low.Enqueue(moved, moved);
                HighSize--;
                LowSize++;
                Prune(High);
            }
        }

        public void Add(double value)
        {
            if (Low.Count == 0 || value <= Low.Peek())
            {
                Low.Enqueue(value, value);
                LowSize++;
            }
            else
            {
                High.Enqueue(value, value);
                HighSize++;
            }
            Rebalance();
        }

        public void Remove(double value)
        {
            AddDelayed(value, 1);
            if (value <= Low.Peek())
            {
                LowSize--;
                if (value == Low.Peek())
                {
                    Prune(Low);
                }
            }
            else
            {
                HighSize--;
                if (High.Count > 0 && value == High.Peek())
                {
                    Prune(High);
                }
            }
            Rebalance();
        }
    }

    /// <summary>
    /// Two heaps hold the current window: <c>low</c> is a max-heap with the smaller half and <c>high</c> a
    /// min-heap with the larger half, kept so that low has either as many items as high or one more. The median
    /// is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds the new
    /// element to the right heap, removes the old one and rebalances. Removing from the middle of a heap is
    /// O(k), so removal is LAZY: the outgoing value is only recorded in a <c>delayed</c> counter and its stale
    /// entry is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately
    /// as counts of live (non-delayed) items. Each element is pushed and popped at most once.
    ///
    /// Returns the array of medians as doubles (an odd-size window gives the element itself, an even-size one
    /// the average of the two middle values). k must be positive (<see cref="ArgumentException"/> otherwise);
    /// if k is larger than the array the result is empty. NaN values are rejected with
    /// <see cref="ArgumentException"/> (they have no order); -0.0 is treated as 0.0.
    ///
    /// Time Complexity: O(n log k)
    /// Space Complexity: O(k) live items, plus stale entries awaiting removal
    /// </summary>
    public static double[] SlidingWindowMedians(double[] arr, int k)
    {
        if (k < 1)
        {
            throw new ArgumentException("k must be a positive integer");
        }
        int n = arr.Length;
        double[] values = new double[n];
        for (int i = 0; i < n; i++)
        {
            if (double.IsNaN(arr[i]))
            {
                throw new ArgumentException("values must not be NaN");
            }
            values[i] = arr[i] + 0.0;           // turns -0.0 into 0.0 so equal values hash and compare alike
        }
        if (k > n)
        {
            return new double[0];
        }

        Window w = new Window();
        for (int i = 0; i < k; i++)
        {
            w.Add(values[i]);
        }
        double[] result = new double[n - k + 1];
        result[0] = Median(w, k);
        for (int i = k; i < n; i++)
        {
            w.Add(values[i]);
            w.Remove(values[i - k]);
            result[i - k + 1] = Median(w, k);
        }
        return result;
    }

    private static double Median(Window w, int k)
    {
        return k % 2 == 1 ? w.Low.Peek() : (w.Low.Peek() + w.High.Peek()) / 2;
    }

    /// <summary>Convenience overload for int arrays.</summary>
    public static double[] SlidingWindowMedians(int[] arr, int k)
    {
        double[] values = new double[arr.Length];
        for (int i = 0; i < arr.Length; i++)
        {
            values[i] = arr[i];
        }
        return SlidingWindowMedians(values, k);
    }

    /// <summary>Java's Double.toString for the values this file prints.</summary>
    internal static string JavaDouble(double value)
    {
        if (double.IsNaN(value))
        {
            return "NaN";
        }
        if (double.IsPositiveInfinity(value))
        {
            return "Infinity";
        }
        if (double.IsNegativeInfinity(value))
        {
            return "-Infinity";
        }
        if (value == 0.0)
        {
            return double.IsNegative(value) ? "-0.0" : "0.0";
        }
        string sign = value < 0 ? "-" : "";
        double abs = Math.Abs(value);
        string text = abs.ToString("R", CultureInfo.InvariantCulture);
        int exp10 = 0;
        int ePos = text.IndexOf('E');
        if (ePos >= 0)
        {
            exp10 = int.Parse(text.Substring(ePos + 1), CultureInfo.InvariantCulture);
            text = text.Substring(0, ePos);
        }
        int dot = text.IndexOf('.');
        string intPart = dot >= 0 ? text.Substring(0, dot) : text;
        string fracPart = dot >= 0 ? text.Substring(dot + 1) : "";
        string digits = intPart + fracPart;
        int pointPos = intPart.Length + exp10;       // value = 0.<digits> * 10^pointPos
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
        if (abs >= 1e-3 && abs < 1e7)
        {
            if (pointPos <= 0)
            {
                return sign + "0." + new string('0', -pointPos) + digits;
            }
            if (pointPos >= digits.Length)
            {
                return sign + digits + new string('0', pointPos - digits.Length) + ".0";
            }
            return sign + digits.Substring(0, pointPos) + "." + digits.Substring(pointPos);
        }
        string mantissaTail = digits.Length > 1 ? digits.Substring(1) : "0";
        return sign + digits.Substring(0, 1) + "." + mantissaTail + "E" + (pointPos - 1).ToString(CultureInfo.InvariantCulture);
    }

    private static string Show(double value)
    {
        return value == Math.Round(value) && Math.Abs(value) < 1e15
                ? ((long)value).ToString(CultureInfo.InvariantCulture)
                : JavaDouble(value);
    }

    private static string ShowWindow(double[] arr, int start, int k)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = start; i < start + k; i++)
        {
            sb.Append(i > start ? ", " : "").Append(Show(arr[i]));
        }
        return sb.Append("]").ToString();
    }

    /// <summary>Print each median with the window it belongs to, as in the prompt (to <paramref name="output"/>, default Console.Out).</summary>
    public static void PrintWindowMedians(double[] arr, int k, TextWriter? output = null)
    {
        TextWriter writer = output ?? Console.Out;
        double[] medians = SlidingWindowMedians(arr, k);
        for (int start = 0; start < medians.Length; start++)
        {
            writer.WriteLine(Show(medians[start]) + " <- median of " + ShowWindow(arr, start, k));
        }
    }

    public static void PrintWindowMedians(int[] arr, int k, TextWriter? output = null)
    {
        double[] values = new double[arr.Length];
        for (int i = 0; i < arr.Length; i++)
        {
            values[i] = arr[i];
        }
        PrintWindowMedians(values, k, output);
    }

    /// <summary>Independent oracle: sort every window.</summary>
    public static double[] SlidingWindowMediansBySorting(double[] arr, int k)
    {
        int count = Math.Max(0, arr.Length - k + 1);
        double[] result = new double[count];
        for (int start = 0; start < count; start++)
        {
            double[] window = new double[k];
            Array.Copy(arr, start, window, 0, k);
            Array.Sort(window);
            result[start] = k % 2 == 1 ? window[k / 2] : (window[k / 2 - 1] + window[k / 2]) / 2;
        }
        return result;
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

    // Java's Arrays.toString(double[]).
    private static string FmtDoubles(double[] values)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < values.Length; i++)
        {
            sb.Append(i > 0 ? ", " : "").Append(SlidingWindowMedian.JavaDouble(values[i]));
        }
        return sb.Append("]").ToString();
    }

    private static double[] CopyOfRange(double[] source, int from, int to)
    {
        double[] copy = new double[to - from];
        Array.Copy(source, from, copy, 0, to - from);
        return copy;
    }

    /// <summary>Numeric (not bitwise) equality, so 0.0 and -0.0 compare equal as they do in Python.</summary>
    private static bool SameValues(double[] a, double[] b)
    {
        if (a.Length != b.Length)
        {
            return false;
        }
        for (int i = 0; i < a.Length; i++)
        {
            if (a[i] != b[i])
            {
                return false;
            }
        }
        return true;
    }

    private static double[] D(params double[] values)
    {
        return values;
    }

    private static bool Rejects(double[] values, int k)
    {
        try
        {
            SlidingWindowMedian.SlidingWindowMedians(values, k);
            return false;
        }
        catch (ArgumentException)
        {
            return true;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] arr = { -1, 5, 13, 8, 2, 3, 3, 1 };
        double[] result = SlidingWindowMedian.SlidingWindowMedians(arr, 3);
        Check(1, SameValues(result, D(5, 8, 8, 3, 3, 3)),
                "prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: " + FmtDoubles(result));

        // System.out capture replaced by an injected TextWriter.
        StringWriter buffer = new StringWriter();
        SlidingWindowMedian.PrintWindowMedians(arr, 3, buffer);
        string expectedOutput = "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n"
                + "3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n";
        Check(2, buffer.ToString().Replace(Environment.NewLine, "\n") == expectedOutput,
                "the printed output matches the prompt line by line");

        double[][] values =
        {
            D(1, 2, 3, 4), D(1, 2, 3, 4), D(5), D(4, 4, 4, 4), D(1, 2), D(),
            D(int.MaxValue, int.MaxValue), D(1, 3, -1, -3, 5, 3, 6, 7),
        };
        int[] ks = { 2, 4, 1, 2, 3, 1, 2, 3 };
        double[][] expecteds =
        {
            D(1.5, 2.5, 3.5), D(2.5), D(5), D(4, 4, 4), D(), D(), D(int.MaxValue), D(1, -1, -1, 3, 5, 6),
        };
        int number = 2;
        for (int i = 0; i < values.Length; i++)
        {
            number++;
            double[] got = SlidingWindowMedian.SlidingWindowMedians(values[i], ks[i]);
            Check(number, SameValues(got, expecteds[i]) && SameValues(expecteds[i], SlidingWindowMedian.SlidingWindowMediansBySorting(values[i], ks[i])),
                    FmtDoubles(values[i]) + ", k=" + ks[i] + " | Expected: " + FmtDoubles(expecteds[i]) + ", Got: "
                            + FmtDoubles(got));
        }

        // The Python test also feeds non-integer / non-numeric k; Java's type system rules those out, so the
        // nearest meaningful cases are k below 1 (including Integer.MIN_VALUE) and NaN values.
        number++;
        bool allRejected = Rejects(D(1, 2, 3), 0) && Rejects(D(1, 2, 3), -2) && Rejects(D(1, 2, 3), int.MinValue)
                && Rejects(D(1, double.NaN, 3), 2);
        Check(number, allRejected, "k below 1 (and NaN values) raise IllegalArgumentException");

        number++;
        JavaRandom rng = new JavaRandom(183);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            double[] v = new double[rng.NextInt(26)];
            for (int i = 0; i < v.Length; i++)
            {
                v[i] = rng.NextInt(13) - 6;
            }
            int k = 1 + rng.NextInt(8);
            if (!SameValues(SlidingWindowMedian.SlidingWindowMedians(v, k), SlidingWindowMedian.SlidingWindowMediansBySorting(v, k)))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "2000 seeded random arrays (many duplicate values) match sorting each window | Bad: " + bad);

        number++;
        double[] floats = new double[300];
        for (int i = 0; i < floats.Length; i++)
        {
            floats[i] = rng.NextDouble() * 200 - 100;
        }
        bool ok = true;
        foreach (int k in new int[] { 1, 2, 5, 50, 299, 300 })
        {
            ok &= SameValues(SlidingWindowMedian.SlidingWindowMedians(floats, k), SlidingWindowMedian.SlidingWindowMediansBySorting(floats, k));
        }
        Check(number, ok, "floats, window sizes from 1 to the whole array");

        number++;
        int n = 100_000;
        int[] big = new int[n];
        double[] bigAsDouble = new double[n];
        for (int i = 0; i < n; i++)
        {
            big[i] = (int)(((long)i * 7919) % 10007);
            bigAsDouble[i] = big[i];
        }
        double[] bigResult = SlidingWindowMedian.SlidingWindowMedians(big, 1001);
        double[] firstWindow = SlidingWindowMedian.SlidingWindowMediansBySorting(CopyOfRange(bigAsDouble, 0, 1001), 1001);
        double[] lastWindow = SlidingWindowMedian.SlidingWindowMediansBySorting(CopyOfRange(bigAsDouble, n - 1001, n), 1001);
        Check(number, bigResult.Length == n - 1000 && bigResult[0] == firstWindow[0]
                && bigResult[bigResult.Length - 1] == lastWindow[0],
                n + " elements with a window of 1001 in O(n log k) (first and last windows checked)");

        // Extra (Java): -0.0 and 0.0 are the same value, and a huge k simply gives no windows.
        number++;
        Check(number, SameValues(SlidingWindowMedian.SlidingWindowMedians(D(-0.0, 0.0, -0.0, 1.0), 2), D(0, 0, 0.5))
                && SlidingWindowMedian.SlidingWindowMedians(D(1, 2, 3), int.MaxValue).Length == 0,
                "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians");

        return failures > 0 ? 1 : 0;
    }
}
