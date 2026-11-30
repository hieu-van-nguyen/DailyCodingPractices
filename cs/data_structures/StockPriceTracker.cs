/*
 * This problem was asked by Two Sigma.
 *
 * You're tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
 *
 * Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_data_structures_StockPriceTracker;

/// <summary>Stand-in for java.util.NoSuchElementException (tests distinguish it from ArgumentException).</summary>
public class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }

    public double NextDouble()
    {
        long high = (long)Next(26) << 27;
        long low = Next(27);
        return (high + low) * (1.0 / (1L << 53));
    }
}

/// <summary>
/// Datapoints live in a map timestamp -> price, together with a running exact sum (every double is an integer
/// multiple of 2^-1074, so the sum is kept as a BigInteger scaled by 2^1074: repeated add/remove never drifts the
/// way a double total would) and a count. Average() is therefore O(1). Max() and Min() use a max-heap and a
/// min-heap of (price, timestamp) entries with lazy deletion: update and remove do not search the heaps; an entry
/// is simply ignored, and popped, when it surfaces on top while the map no longer holds that exact
/// (timestamp, price). Each entry is popped at most once, so every operation is O(log n) amortised.
///
/// "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
/// price, and a removed point no longer counts. Max, Min and Average return null when there are none. Add on an
/// existing timestamp throws ArgumentException (use Update); Update or Remove on an unknown timestamp throws
/// NoSuchElementException. Prices must be finite numbers (NaN and infinities throw ArgumentException).
///
/// Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
/// Space Complexity: O(n + number of updates) until stale heap entries are purged
/// </summary>
public class StockPriceTracker
{
    private readonly record struct Entry(double Price, long Timestamp);

    // Java's Double.compare: orders -0.0 below 0.0 and treats NaN as the largest value.
    private static int JavaDoubleCompare(double a, double b)
    {
        if (a < b)
        {
            return -1;
        }
        if (a > b)
        {
            return 1;
        }
        long x = BitConverter.DoubleToInt64Bits(a);
        long y = BitConverter.DoubleToInt64Bits(b);
        return x == y ? 0 : (x < y ? -1 : 1);
    }

    // Same ordering as the Python tuples (-price, timestamp).
    private sealed class MaxOrder : IComparer<Entry>
    {
        public int Compare(Entry a, Entry b)
        {
            int c = JavaDoubleCompare(-a.Price, -b.Price);
            if (c != 0)
            {
                return c;
            }
            return a.Timestamp.CompareTo(b.Timestamp);
        }
    }

    // Same ordering as the Python tuples (price, timestamp).
    private sealed class MinOrder : IComparer<Entry>
    {
        public int Compare(Entry a, Entry b)
        {
            int c = JavaDoubleCompare(a.Price, b.Price);
            if (c != 0)
            {
                return c;
            }
            return a.Timestamp.CompareTo(b.Timestamp);
        }
    }

    private readonly Dictionary<long, double> prices = new Dictionary<long, double>();
    private readonly PriorityQueue<Entry, Entry> maxHeap = new PriorityQueue<Entry, Entry>(new MaxOrder());
    private readonly PriorityQueue<Entry, Entry> minHeap = new PriorityQueue<Entry, Entry>(new MinOrder());
    private BigInteger total = BigInteger.Zero; // scaled by 2^1074

    private static void CheckPrice(double price)
    {
        if (double.IsNaN(price) || double.IsInfinity(price))
        {
            throw new ArgumentException("price must be a finite number, got " + JavaDouble(price));
        }
    }

    private void Push(long timestamp, double price)
    {
        Entry entry = new Entry(price, timestamp);
        maxHeap.Enqueue(entry, entry);
        minHeap.Enqueue(entry, entry);
    }

    public void Add(long timestamp, double price)
    {
        CheckPrice(price);
        if (prices.ContainsKey(timestamp))
        {
            throw new ArgumentException($"timestamp {timestamp} already has a price; use update");
        }
        prices[timestamp] = price;
        total += ToScaled(price);
        Push(timestamp, price);
    }

    public void Update(long timestamp, double price)
    {
        CheckPrice(price);
        double old;
        if (!prices.TryGetValue(timestamp, out old))
        {
            throw new NoSuchElementException($"unknown timestamp {timestamp}");
        }
        total = total + ToScaled(price) - ToScaled(old);
        prices[timestamp] = price;
        if (price != old)
        {
            Push(timestamp, price);
        }
    }

    public void Remove(long timestamp)
    {
        double old;
        if (!prices.TryGetValue(timestamp, out old))
        {
            throw new NoSuchElementException($"unknown timestamp {timestamp}");
        }
        prices.Remove(timestamp);
        total -= ToScaled(old);
    }

    private bool IsLive(Entry entry)
    {
        double current;
        return prices.TryGetValue(entry.Timestamp, out current) && current == entry.Price;
    }

    /// <summary>Highest current price, or null when the tracker is empty.</summary>
    public double? Max()
    {
        while (maxHeap.Count > 0 && !IsLive(maxHeap.Peek()))
        {
            maxHeap.Dequeue();
        }
        if (maxHeap.Count == 0)
        {
            return null;
        }
        return maxHeap.Peek().Price;
    }

    /// <summary>Lowest current price, or null when the tracker is empty.</summary>
    public double? Min()
    {
        while (minHeap.Count > 0 && !IsLive(minHeap.Peek()))
        {
            minHeap.Dequeue();
        }
        if (minHeap.Count == 0)
        {
            return null;
        }
        return minHeap.Peek().Price;
    }

    /// <summary>Average of the current prices (exact sum, one final rounding to double), or null when empty.</summary>
    public double? Average()
    {
        if (prices.Count == 0)
        {
            return null;
        }
        return ExactAverage(total, prices.Count);
    }

    public int Size()
    {
        return prices.Count;
    }

    /// <summary>The exact value of a finite double as a BigInteger multiple of 2^-1074 (value * 2^1074).</summary>
    internal static BigInteger ToScaled(double d)
    {
        long bits = BitConverter.DoubleToInt64Bits(d);
        bool negative = bits < 0;
        int exponent = (int)((bits >> 52) & 0x7FFL);
        long fraction = bits & 0xFFFFFFFFFFFFFL;
        long mantissa;
        int shift;
        if (exponent == 0)
        {
            mantissa = fraction;
            shift = 0;
        }
        else
        {
            mantissa = fraction | (1L << 52);
            shift = exponent - 1;
        }
        BigInteger result = new BigInteger(mantissa) << shift;
        return negative ? -result : result;
    }

    /// <summary>
    /// scaledSum / count (scaledSum is a value times 2^1074), rounded once to the nearest double (ties to even).
    /// </summary>
    internal static double ExactAverage(BigInteger scaledSum, int count)
    {
        if (scaledSum.IsZero)
        {
            return 0.0;
        }
        bool negative = scaledSum.Sign < 0;
        BigInteger n = BigInteger.Abs(scaledSum);
        BigInteger d = new BigInteger(count);
        int k = (int)Math.Max(0L, 55L + d.GetBitLength() - n.GetBitLength());
        BigInteger shifted = n << k;
        BigInteger remainder;
        BigInteger q = BigInteger.DivRem(shifted, d, out remainder);
        bool sticky = !remainder.IsZero;
        int bitLen = (int)q.GetBitLength();
        int drop = Math.Max(bitLen - 53, k);
        BigInteger mant = q >> drop;
        BigInteger low = q - (mant << drop);
        BigInteger half = BigInteger.One << (drop - 1);
        int cmp = low.CompareTo(half);
        if (cmp > 0 || (cmp == 0 && (sticky || !mant.IsEven)))
        {
            mant += BigInteger.One;
        }
        double result = Math.ScaleB((double)mant, drop - k - 1074);
        return negative ? -result : result;
    }

    /// <summary>Java-style text of a double (integral values print as 1.0), or "null".</summary>
    internal static string JavaDouble(double? d)
    {
        if (d == null)
        {
            return "null";
        }
        string text = d.Value.ToString("R", CultureInfo.InvariantCulture);
        if (text.IndexOf('.') < 0 && text.IndexOf('E') < 0 && text.IndexOf('N') < 0 && text.IndexOf('I') < 0)
        {
            text += ".0";
        }
        return text;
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

    private static bool Raises(Action action)
    {
        try
        {
            action();
            return false;
        }
        catch (Exception e) when (e is ArgumentException || e is NoSuchElementException)
        {
            return true;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        StockPriceTracker tracker = new StockPriceTracker();
        bool ok = tracker.Max() == null && tracker.Min() == null && tracker.Average() == null && tracker.Size() == 0;
        Check(1, ok, "an empty tracker has no max, min or average");

        tracker.Add(1600000000L, 100.0);
        tracker.Add(1600000060L, 105.5);
        tracker.Add(1600000120L, 98.25);
        ok = tracker.Max() == 105.5 && tracker.Min() == 98.25
                && Math.Abs(tracker.Average()!.Value - (100 + 105.5 + 98.25) / 3) < 1e-12;
        string averageText = tracker.Average()!.Value.ToString("F4", CultureInfo.InvariantCulture);
        Check(2, ok, "three datapoints: max 105.5, min 98.25, average " + averageText);

        tracker.Update(1600000060L, 90.0);
        ok = tracker.Max() == 100.0 && tracker.Min() == 90.0
                && Math.Abs(tracker.Average()!.Value - (100 + 90 + 98.25) / 3) < 1e-12;
        Check(3, ok, "updating the old maximum down to 90 moves max to 100 and min to 90 | Got: "
                + StockPriceTracker.JavaDouble(tracker.Max()) + ", " + StockPriceTracker.JavaDouble(tracker.Min()));

        tracker.Remove(1600000000L);
        ok = tracker.Max() == 98.25 && tracker.Min() == 90.0 && tracker.Size() == 2;
        Check(4, ok, "removing the 100 datapoint leaves max 98.25 | Got: " + StockPriceTracker.JavaDouble(tracker.Max()));

        tracker.Update(1600000060L, 90.0);
        tracker.Update(1600000060L, 99.0);
        tracker.Update(1600000060L, 90.0);
        ok = tracker.Min() == 90.0 && tracker.Max() == 98.25;
        Check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)");

        // The Python test also feeds "9" and True; wrong types cannot be expressed with a double parameter, so
        // an update with NaN and a -infinity add take their places.
        StockPriceTracker capturedTracker = tracker;
        Action[] actions =
        {
            () => capturedTracker.Add(1600000060L, 1),
            () => capturedTracker.Update(5, 1),
            () => capturedTracker.Remove(5),
            () => capturedTracker.Add(7, double.NaN),
            () => capturedTracker.Add(7, double.PositiveInfinity),
            () => capturedTracker.Add(7, double.NegativeInfinity),
            () => capturedTracker.Update(1600000060L, double.NaN),
        };
        int errors = 0;
        foreach (Action action in actions)
        {
            if (Raises(action))
            {
                errors++;
            }
        }
        Check(6, errors == 7 && tracker.Size() == 2 && tracker.Min() == 90.0 && tracker.Max() == 98.25,
                "duplicate add, unknown update/remove and non-finite prices are rejected without changing state");

        tracker = new StockPriceTracker();
        for (int i = 0; i < 1000; i++)
        {
            tracker.Add(i, 0.1);
        }
        for (int i = 0; i < 1000; i++)
        {
            tracker.Remove(i);
        }
        tracker.Add(5, 0.1);
        Check(7, tracker.Average() == 0.1, "the exact running sum has no double drift after 1000 adds and removes "
                + "(average is exactly 0.1) | Got: " + StockPriceTracker.JavaDouble(tracker.Average()));

        int testNumber = 7;
        long[][] seedsAndSpans = { new long[] { 176, 8 }, new long[] { 177, 60 }, new long[] { 178, 1000 } };
        foreach (long[] seedAndSpan in seedsAndSpans)
        {
            testNumber++;
            int span = (int)seedAndSpan[1];
            JavaRandom rng = new JavaRandom(seedAndSpan[0]);
            StockPriceTracker subject = new StockPriceTracker();
            Dictionary<long, double> oracle = new Dictionary<long, double>();
            string? bad = null;
            for (int step = 0; step < 5000; step++)
            {
                long timestamp = rng.NextInt(span);
                double price = rng.NextBoolean()
                        ? 1 + rng.NextInt(50)
                        : (double)(long)Math.Floor((1 + rng.NextDouble() * 49) * 100 + 0.5) / 100.0;
                if (!oracle.ContainsKey(timestamp))
                {
                    subject.Add(timestamp, price);
                    oracle[timestamp] = price;
                }
                else if (rng.NextDouble() < 0.5)
                {
                    subject.Update(timestamp, price);
                    oracle[timestamp] = price;
                }
                else
                {
                    subject.Remove(timestamp);
                    oracle.Remove(timestamp);
                }
                if (oracle.Count > 0)
                {
                    BigInteger sum = BigInteger.Zero;
                    double expectedMax = double.NegativeInfinity;
                    double expectedMin = double.PositiveInfinity;
                    foreach (double v in oracle.Values)
                    {
                        sum += StockPriceTracker.ToScaled(v);
                        expectedMax = Math.Max(expectedMax, v);
                        expectedMin = Math.Min(expectedMin, v);
                    }
                    double exact = StockPriceTracker.ExactAverage(sum, oracle.Count);
                    if (subject.Max() != expectedMax || subject.Min() != expectedMin || subject.Average() != exact)
                    {
                        bad = "mismatch at step " + step;
                        break;
                    }
                }
                else if (subject.Max() != null || subject.Average() != null)
                {
                    bad = "expected empty at step " + step;
                    break;
                }
            }
            Check(testNumber, bad == null, "5000 seeded random add/update/remove over " + span + " timestamps: max, "
                    + "min and average match a recomputation after every step | " + (bad == null ? "" : bad));
        }

        return failures > 0 ? 1 : 0;
    }
}
