/*
 * This problem was asked by Dropbox.
 *
 * Create an algorithm to efficiently compute the approximate median of a list
 * of numbers.
 *
 * More precisely, given an unordered list of N numbers, find an element whose
 * rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
 * less than O(N) time.
 */

#nullable enable

using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_random_ApproximateMedian;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    /// <summary>Unseeded generator (seeded from System.Random.Shared).</summary>
    public JavaRandom() : this(Random.Shared.NextInt64())
    {
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
}

public static class ApproximateMedian
{
    /**
     * How many random elements to sample so that the sample's median fails to land in the middle half of the data
     * with probability at most failureProbability.
     *
     * A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
     * elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
     * exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
     * 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
     * all. The result is rounded up to an odd number so the sample has a single middle element.
     *
     * The probability must be strictly between 0 and 1 (NaN included), otherwise
     * ArgumentException.
     */
    public static int SampleSize(double failureProbability)
    {
        if (!(failureProbability > 0 && failureProbability < 1))
        {
            throw new ArgumentException("failureProbability must be strictly between 0 and 1");
        }
        int size = (int)Math.Ceiling(8 * Math.Log(2 / failureProbability));
        return size % 2 == 0 ? size + 1 : size;
    }

    /** Uses the default failure probability of one in a million and a fresh JavaRandom. */
    public static T Compute<T>(IReadOnlyList<T> numbers) where T : IComparable<T>
    {
        return Compute(numbers, 1e-6, new JavaRandom());
    }

    /** Default failure probability of one in a million, with a caller-supplied (e.g. seeded) generator. */
    public static T Compute<T>(IReadOnlyList<T> numbers, JavaRandom rng) where T : IComparable<T>
    {
        return Compute(numbers, 1e-6, rng);
    }

    /**
     * Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
     * sample. With the sample size from SampleSize the returned element's rank is between N/4 and 3N/4
     * with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
     * reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
     * pass over everything) cannot be.
     *
     * If the list is no longer than the sample would be, the exact (lower) median is returned instead
     * (sampling would not save anything). The list is never modified. rng supplies the random positions
     * (a seeded JavaRandom gives reproducible runs). The list must not be empty
     * (ArgumentException).
     *
     * Time Complexity: O(s log s) with s the sample size: independent of N
     * Space Complexity: O(s)
     */
    public static T Compute<T>(IReadOnlyList<T> numbers, double failureProbability, JavaRandom rng)
        where T : IComparable<T>
    {
        int n = numbers.Count;
        if (n == 0)
        {
            throw new ArgumentException("cannot take the median of an empty list");
        }
        int size = SampleSize(failureProbability);
        if (n <= size)
        {
            List<T> copy = new List<T>(numbers);
            copy.Sort((a, b) => a.CompareTo(b));
            return copy[(n - 1) / 2];
        }
        List<T> sample = new List<T>(size);
        for (int i = 0; i < size; i++)
        {
            sample.Add(numbers[rng.NextInt(n)]);
        }
        sample.Sort((a, b) => a.CompareTo(b));
        return sample[size / 2];
    }

    /**
     * The positions (1-based, in sorted order) that value can occupy: from (count of smaller elements + 1)
     * to (count of elements <= value), returned as {low, high}. With ties an element covers several ranks; it
     * counts as "in the middle half" if any of them is.
     */
    public static int[] RankRange<T>(IReadOnlyList<T> numbers, T value) where T : IComparable<T>
    {
        int smaller = 0;
        int atMost = 0;
        foreach (T x in numbers)
        {
            int cmp = x.CompareTo(value);
            if (cmp < 0)
            {
                smaller++;
            }
            if (cmp <= 0)
            {
                atMost++;
            }
        }
        return new int[] { smaller + 1, atMost };
    }

    /** True if some rank of value lies in [N/4, 3N/4]. */
    public static bool IsApproximateMedian<T>(IReadOnlyList<T> numbers, T value) where T : IComparable<T>
    {
        int[] ranks = RankRange(numbers, value);
        int n = numbers.Count;
        return ranks[0] <= 3 * n / 4.0 && ranks[1] >= n / 4.0;
    }
}

public static class Program
{
    // --- Test Suite ---

    /// <summary>Wraps a list and counts how many elements are read through the indexer.</summary>
    internal sealed class CountingList : IReadOnlyList<int>
    {
        private readonly List<int> data;
        internal int Reads = 0;

        internal CountingList(List<int> data)
        {
            this.data = data;
        }

        public int Count
        {
            get { return data.Count; }
        }

        public int this[int index]
        {
            get
            {
                Reads++;
                return data[index];
            }
        }

        public IEnumerator<int> GetEnumerator()
        {
            for (int i = 0; i < Count; i++)
            {
                yield return this[i];
            }
        }

        IEnumerator IEnumerable.GetEnumerator()
        {
            return GetEnumerator();
        }
    }

    private static List<int> MakeRange(int n)
    {
        List<int> list = new List<int>(n);
        for (int i = 0; i < n; i++)
        {
            list.Add(i);
        }
        return list;
    }

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, rnd.nextInt(i)).</summary>
    private static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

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

        double[] ps = new double[] { 0.5, 0.1, 1e-3, 1e-6, 1e-12 };
        List<int> sizes = new List<int>();
        bool sortedOdd = true;
        foreach (double p in ps)
        {
            sizes.Add(ApproximateMedian.SampleSize(p));
        }
        for (int i = 0; i < sizes.Count; i++)
        {
            sortedOdd &= sizes[i] % 2 == 1 && (i == 0 || sizes[i - 1] <= sizes[i]);
        }
        Check(1, sizes[3] == 117 && sortedOdd,
                "the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: " + Fmt(sizes));

        Check(2, ApproximateMedian.Compute(new List<int> { 5 }) == 5 && ApproximateMedian.Compute(new List<int> { 3, 1, 2 }) == 2
                        && ApproximateMedian.Compute(new List<int> { 4, 1, 3, 2 }) == 2,
                "short lists get the exact (lower) median");

        bool raised = false;
        try
        {
            ApproximateMedian.Compute(new List<int>());
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(3, raised, "an empty list raises ArgumentException");

        List<double> errors = new List<double>();
        foreach (double p in new double[] { 0, 1, -0.5, 2, double.NaN })
        {
            try
            {
                ApproximateMedian.SampleSize(p);
                errors.Add(p);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(4, errors.Count == 0, "a failure probability outside (0, 1) raises ArgumentException | Accepted: " + Fmt(errors));

        JavaRandom rng = new JavaRandom(134);
        List<int> numbers = MakeRange(10_000);
        Shuffle(numbers, rng);
        List<int> original = new List<int>(numbers);
        int misses5 = 0;
        for (int i = 0; i < 2000; i++)
        {
            if (!ApproximateMedian.IsApproximateMedian(numbers, ApproximateMedian.Compute(numbers, rng)))
            {
                misses5++;
            }
        }
        Check(5, misses5 == 0 && numbers.SequenceEqual(original),
                "2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in "
                        + "[N/4, 3N/4] (" + misses5 + " misses), and the list is untouched");

        // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
        double loose = 0.2;
        int trials = 4000;
        int misses = 0;
        for (int i = 0; i < trials; i++)
        {
            if (!ApproximateMedian.IsApproximateMedian(numbers, ApproximateMedian.Compute(numbers, loose, rng)))
            {
                misses++;
            }
        }
        double missRate = (double)misses / trials;
        string missRateText = missRate.ToString("F4", CultureInfo.InvariantCulture);
        Check(6, missRate <= loose, "with the failure bound loosened to " + loose.ToString(CultureInfo.InvariantCulture) + " ("
                + ApproximateMedian.SampleSize(loose) + " samples) the measured miss rate " + missRateText
                + " stays within the promised bound");

        CountingList small = new CountingList(MakeRange(10_000));
        CountingList large = new CountingList(MakeRange(2_000_000));
        ApproximateMedian.Compute(small, rng);
        ApproximateMedian.Compute(large, rng);
        Check(7, small.Reads == large.Reads && large.Reads == ApproximateMedian.SampleSize(1e-6),
                "the number of elements read does not depend on N: " + small.Reads + " reads for 10000 elements and "
                        + large.Reads + " for 2 million");

        List<int> skewed = new List<int>(Enumerable.Repeat(0, 9_000));
        skewed.AddRange(MakeRange(1_001).GetRange(1, 1_000));
        Shuffle(skewed, rng);
        bool ok = true;
        for (int i = 0; i < 300; i++)
        {
            ok &= ApproximateMedian.IsApproximateMedian(skewed, ApproximateMedian.Compute(skewed, rng));
        }
        Check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half");

        List<int> sortedInput = MakeRange(100_000);
        ok = true;
        for (int i = 0; i < 300; i++)
        {
            ok &= ApproximateMedian.IsApproximateMedian(sortedInput, ApproximateMedian.Compute(sortedInput, rng));
        }
        Check(9, ok, "already-sorted input works as well (the sampling is random, not positional)");

        ok = ApproximateMedian.RankRange(new List<int> { 1, 2, 2, 2, 5 }, 2).SequenceEqual(new int[] { 2, 4 })
                && !ApproximateMedian.IsApproximateMedian(MakeRange(8), 0) && ApproximateMedian.IsApproximateMedian(MakeRange(8), 3);
        Check(10, ok, "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers "
                + "(rank 1 < N/4 = 2) is not an approximate median");

        return failures > 0 ? 1 : 0;
    }
}
