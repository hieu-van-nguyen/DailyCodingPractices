/*
 * This problem was asked by Facebook.
 *
 * Given a stream of elements too large to store in memory, pick a random
 * element from the stream with uniform probability.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_random_ReservoirSampling;

/// <summary>A hasNext/next iterator (the Java Iterator facade); Next() throws once exhausted.</summary>
public interface IIterator<T>
{
    bool HasNext();

    T Next();
}

/// <summary>Iterates a list front to back.</summary>
public sealed class ListIterator<T> : IIterator<T>
{
    private readonly IList<T> items;
    private int index = 0;

    public ListIterator(IList<T> items)
    {
        this.items = items;
    }

    public bool HasNext()
    {
        return index < items.Count;
    }

    public T Next()
    {
        if (index >= items.Count)
        {
            throw new InvalidOperationException("no more elements");
        }
        return items[index++];
    }
}

/// <summary>A true one-pass generator: elements are produced on demand and never stored.</summary>
public sealed class CountingGenerator : IIterator<int?>
{
    private int current = 0;

    public bool HasNext()
    {
        return current < 1000;
    }

    public int? Next()
    {
        if (current >= 1000)
        {
            throw new InvalidOperationException("no more elements");
        }
        return current++;
    }
}

public static class ReservoirSampling
{
    /// <summary>Uses a thread-local random generator.</summary>
    public static T? ReservoirSample<T>(IIterator<T> stream)
    {
        return ReservoirSample(stream, null);
    }

    /// <summary>
    /// Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
    /// element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
    /// never holds more than one element at a time.
    ///
    /// An empty stream returns null (default(T); use a nullable T such as int? to observe null). A null rng
    /// means the shared thread-safe System.Random.
    ///
    /// Time Complexity: O(n), one pass over the stream
    /// Space Complexity: O(1)
    /// </summary>
    public static T? ReservoirSample<T>(IIterator<T> stream, JavaRandom? rng)
    {
        Func<int, int> nextInt;
        if (rng != null)
        {
            nextInt = rng.NextInt;
        }
        else
        {
            nextInt = bound => Random.Shared.Next(bound);
        }
        T? chosen = default;
        int i = 0;

        while (stream.HasNext())
        {
            T item = stream.Next();
            i++;
            if (nextInt(i) == 0)
            {   // probability 1/i (Python: randint(1, i) == 1)
                chosen = item;
            }
        }

        return chosen;
    }
}

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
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

    /// <summary>Java-style rendering of a nullable int: the number or "null".</summary>
    private static string Str(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        JavaRandom rng = new JavaRandom(7);

        // Test 1: single-element stream always returns that element.
        int? result = ReservoirSampling.ReservoirSample<int?>(new ListIterator<int?>(new List<int?> { 42 }), rng);
        Check(1, result.HasValue && result.Value == 42, $"Expected: 42, Got: {Str(result)}");

        // Test 2: empty stream returns null.
        result = ReservoirSampling.ReservoirSample<int?>(new ListIterator<int?>(new List<int?>()), rng);
        Check(2, result == null, $"Expected: null, Got: {Str(result)}");

        // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
        // time; allow generous slack since this is a randomized statistical test, not an exact one.
        List<int?> population = new List<int?> { 0, 1, 2, 3, 4 };
        int trials = 20_000;
        int[] counts = new int[population.Count];
        for (int t = 0; t < trials; t++)
        {
            int picked = ReservoirSampling.ReservoirSample<int?>(new ListIterator<int?>(population), rng)!.Value;
            counts[picked]++;
        }
        double expectedShare = (double)trials / population.Count;
        bool withinTolerance = true;
        foreach (int count in counts)
        {
            withinTolerance &= Math.Abs(count - expectedShare) / expectedShare < 0.15;
        }
        Check(3, withinTolerance, "Counts: [" + string.Join(", ", counts) + "] | Expected each near: "
            + expectedShare.ToString("F0", CultureInfo.InvariantCulture));

        // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
        // demand and never stored.
        IIterator<int?> generator = new CountingGenerator();
        result = ReservoirSampling.ReservoirSample<int?>(generator, rng);
        bool inRange = result.HasValue && 0 <= result.Value && result.Value < 1000;
        Check(4, inRange, $"Got: {Str(result)} (expected in [0, 1000))");

        // Extra: the default (thread-local) generator also returns a member of the stream.
        int? fromDefault = ReservoirSampling.ReservoirSample<int?>(new ListIterator<int?>(population));
        Check(5, fromDefault.HasValue && population.Contains(fromDefault),
            $"default generator returns a stream element | Got: {Str(fromDefault)}");

        return failures > 0 ? 1 : 0;
    }
}
