/*
 * This problem was asked by Palantir.
 *
 * You are given a list of N numbers, in which each number is located at most
 * k places away from its sorted position. For example, if k = 1, a given
 * element at index 4 might end up at indices 3, 4, or 5.
 *
 * Come up with an algorithm that sorts this list in O(N log k) time.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_heap_SortKSorted;

public static class SortKSorted
{
    /// <summary>
    /// The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
    /// i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
    /// is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
    /// than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
    /// minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
    /// minimum), then drain the heap at the end.
    ///
    /// A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
    /// O(N log N) for an ordinary sort (and O(N) when k = 0).
    ///
    /// Returns a new sorted list. If the input is NOT k-sorted the output is not guaranteed to be sorted.
    /// Throws ArgumentException for negative k.
    ///
    /// Time Complexity: O(N log k)
    /// Space Complexity: O(k)
    /// </summary>
    public static List<T> Compute<T>(List<T> values, int k) where T : IComparable<T>
    {
        if (k < 0)
        {
            throw new ArgumentException("k must not be negative");
        }
        int windowSize = (int)Math.Min((long)values.Count, (long)k + 1);
        PriorityQueue<T, T> window = new PriorityQueue<T, T>();
        for (int i = 0; i < windowSize; i++)
        {
            window.Enqueue(values[i], values[i]);
        }
        List<T> result = new List<T>(values.Count);
        for (int i = windowSize; i < values.Count; i++)
        {
            T value = values[i];
            if (window.Count == 0 || window.Peek().CompareTo(value) >= 0)
            {
                result.Add(value);               // the new value is no larger than the window's minimum
            }
            else
            {
                result.Add(window.Dequeue());
                window.Enqueue(value, value);
            }
        }
        while (window.Count > 0)
        {
            result.Add(window.Dequeue());
        }
        return result;
    }

    /// <summary>Convenience overload for int arrays; returns a new sorted array.</summary>
    public static int[] Compute(int[] values, int k)
    {
        List<int> boxed = new List<int>(values.Length);
        foreach (int v in values)
        {
            boxed.Add(v);
        }
        List<int> sorted = Compute<int>(boxed, k);
        int[] result = new int[sorted.Count];
        for (int i = 0; i < result.Length; i++)
        {
            result[i] = sorted[i];
        }
        return result;
    }

    /// <summary>
    /// The smallest k for which values is k-sorted: how far an element must travel to reach its place,
    /// taking equal elements in their original order (a stable sort decides each element's sorted position).
    /// </summary>
    public static int MaxDisplacement(int[] values)
    {
        // LINQ OrderBy is stable: ties keep original order
        int[] order = Enumerable.Range(0, values.Length).OrderBy(idx => values[idx]).ToArray();
        int max = 0;
        for (int target = 0; target < order.Length; target++)
        {
            max = Math.Max(max, Math.Abs(target - order[target]));
        }
        return max;
    }
}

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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }

    /// <summary>Same algorithm as Collections.shuffle(list, rnd) for a random-access list.</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

/// <summary>A number that counts every comparison made on it.</summary>
public sealed class Counted : IComparable<Counted>
{
    public static long Comparisons = 0;
    public readonly int Value;

    public Counted(int value)
    {
        Value = value;
    }

    public int CompareTo(Counted? other)
    {
        Comparisons++;
        return Value.CompareTo(other!.Value);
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

    private static readonly JavaRandom Rng = new JavaRandom(121);

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static int[] KSortedList(int n, int k, bool distinct)
    {
        List<int> pool = new List<int>();
        if (distinct)
        {
            SortedSet<int> chosen = new SortedSet<int>();
            while (chosen.Count < n)
            {
                chosen.Add(Rng.NextInt(10 * n + 10));
            }
            pool.AddRange(chosen);
        }
        else
        {
            for (int i = 0; i < n; i++)
            {
                pool.Add(Rng.NextInt(n / 3 + 2));
            }
            pool.Sort();
        }
        int[] shuffled = new int[n];
        int pos = 0;
        for (int start = 0; start < n; start += k + 1)
        {
            List<int> block = pool.GetRange(start, Math.Min(n, start + k + 1) - start);
            Rng.Shuffle(block);     // within a block of k + 1, nobody moves more than k places
            foreach (int v in block)
            {
                shuffled[pos++] = v;
            }
        }
        return shuffled;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] result = SortKSorted.Compute(new int[] { 2, 1, 4, 3, 6, 5 }, 1);
        Check(1, result.SequenceEqual(new int[] { 1, 2, 3, 4, 5, 6 }),
            "the prompt's k = 1 case (each element one place off) | Got: " + Fmt(result));

        var testCases = new (int[] Values, int K, int[] Expected)[]
        {
            (new int[] { }, 3, new int[] { }),
            (new int[] { 5 }, 0, new int[] { 5 }),
            (new int[] { 1, 2, 3 }, 0, new int[] { 1, 2, 3 }),
            (new int[] { 3, 1, 2 }, 2, new int[] { 1, 2, 3 }),
            (new int[] { 3, 2, 1 }, 5, new int[] { 1, 2, 3 }),                  // k larger than the list: still a full sort
            (new int[] { 2, 1, 2, 1, 3, 3 }, 1, new int[] { 1, 1, 2, 2, 3, 3 }),
            (new int[] { -1, -3, -2, 0, 5, 4 }, 1, new int[] { -3, -2, -1, 0, 4, 5 }),
        };
        int number = 1;
        foreach (var testCase in testCases)
        {
            number++;
            int[] tcValues = testCase.Values;
            int tcK = testCase.K;
            int[] tcExpected = testCase.Expected;
            result = SortKSorted.Compute(tcValues, tcK);
            Check(number, result.SequenceEqual(tcExpected), "values=" + Fmt(tcValues) + ", k=" + tcK
                + " | Expected: " + Fmt(tcExpected) + ", Got: " + Fmt(result));
        }

        number++;
        int[] original = { 2, 1, 4, 3 };
        SortKSorted.Compute(original, 1);
        Check(number, original.SequenceEqual(new int[] { 2, 1, 4, 3 }), "the input array is not modified");

        number++;
        try
        {
            SortKSorted.Compute(new int[] { 1, 2 }, -1);
            Check(number, false, "k = -1 | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "negative k raises ArgumentException");
        }

        number++;
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            int n = Rng.NextInt(41);
            int k = Rng.NextInt(7);
            int[] values = KSortedList(n, k, Rng.NextDouble() < 0.5);
            int[] expected = (int[])values.Clone();
            Array.Sort(expected);
            if (SortKSorted.MaxDisplacement(values) > k || !SortKSorted.Compute(values, k).SequenceEqual(expected))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 seeded random k-sorted lists (with and without duplicates) come out exactly "
            + "sorted | Bad: " + bad);

        number++;
        int bigN = 20_000;
        int bigK = 3;
        int[] raw = KSortedList(bigN, bigK, true);
        List<Counted> countedValues = new List<Counted>();
        foreach (int v in raw)
        {
            countedValues.Add(new Counted(v));
        }
        Counted.Comparisons = 0;
        List<Counted> sortedCounted = SortKSorted.Compute(countedValues, bigK);
        long used = Counted.Comparisons;
        double fullSortBound = bigN * (Math.Log(bigN) / Math.Log(2));
        int[] bigExpected = (int[])raw.Clone();
        Array.Sort(bigExpected);
        bool sortedOk = sortedCounted.Count == bigN;
        for (int i = 0; sortedOk && i < bigN; i++)
        {
            sortedOk = sortedCounted[i].Value == bigExpected[i];
        }
        bool ok = sortedOk && used < 5 * bigN * (Math.Log(bigK + 1) / Math.Log(2)) + 10 * bigN && used < fullSortBound / 2;
        Check(number, ok, "N = " + bigN + ", k = " + bigK + ": " + used + " comparisons, well under the ~"
            + (long)fullSortBound + " an N log N sort needs");

        number++;
        List<string> words = SortKSorted.Compute(new List<string> { "b", "a", "d", "c" }, 1);
        Check(number, words.SequenceEqual(new List<string> { "a", "b", "c", "d" })
                && SortKSorted.Compute(new int[] { 2, 1 }, int.MaxValue)[0] == 1,
            "generic overload sorts strings, and a huge k does not overflow | Got: " + Fmt(words));

        return failures > 0 ? 1 : 0;
    }
}
