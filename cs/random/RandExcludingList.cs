/*
 * This problem was asked by Google.
 *
 * Given an integer n and a list of integers l, write a function that
 * randomly generates a number from 0 to n-1 that isn't in l (uniform).
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_random_RandExcludingList;

public static class RandExcludingList
{
    /// <summary>Uses a thread-local generator drawing uniformly from [0, n - 1].</summary>
    public static int RandExcluding(int n, ICollection<int> excluded)
    {
        return RandExcluding(n, excluded, null);
    }

    /// <summary>
    /// Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
    /// Every allowed value has equal probability of being accepted on each try, so the conditional distribution
    /// over accepted draws is exactly uniform over the allowed values.
    ///
    /// Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
    /// As in the Python version the check is on the number of distinct excluded values: if it is at least n,
    /// ArgumentException is thrown (even if some excluded values lie outside [0, n - 1]).
    /// randFn (nullable) replaces the default uniform draw, for deterministic tests.
    ///
    /// Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
    /// O(|excluded|) set conversion
    /// Space Complexity: O(|excluded|)
    /// </summary>
    public static int RandExcluding(int n, ICollection<int> excluded, Func<int>? randFn)
    {
        HashSet<int> excludedSet = new HashSet<int>(excluded);
        if (excludedSet.Count >= n)
        {
            throw new ArgumentException("every value in [0, n - 1] is excluded; no valid draw exists");
        }

        Func<int> draw = randFn != null ? randFn : () => Random.Shared.Next(n);

        while (true)
        {
            int candidate = draw();
            if (!excludedSet.Contains(candidate))
            {
                return candidate;
            }
        }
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    /// <summary>A supplier replaying the given values in order (InvalidOperationException once they run out).</summary>
    private static Func<int> Sequence(params int[] values)
    {
        int[] position = { 0 };
        return () =>
        {
            if (position[0] >= values.Length)
            {
                throw new InvalidOperationException("no more values");
            }
            return values[position[0]++];
        };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
        // actually exercised.
        int result1 = RandExcludingList.RandExcluding(5, new List<int> { 2, 4 }, Sequence(2, 4, 1));
        Check(1, result1 == 1, $"Rejects 2, 4, then accepts 1 | Expected: 1, Got: {result1}");

        // No rejection needed.
        int result2 = RandExcludingList.RandExcluding(5, new List<int> { 0, 1 }, Sequence(3));
        Check(2, result2 == 3, $"No rejection needed | Expected: 3, Got: {result2}");

        // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
        // value eventually appears (the latter with a seeded generator).
        List<int> excluded = new List<int> { 1, 3 };
        bool inRange = true;
        bool neverExcluded = true;
        for (int i = 0; i < 2000; i++)
        {
            int v = RandExcludingList.RandExcluding(5, excluded);
            inRange &= 0 <= v && v < 5;
            neverExcluded &= !excluded.Contains(v);
        }
        JavaRandom rng = new JavaRandom(2024);
        HashSet<int> results = new HashSet<int>();
        for (int j = 0; j < 2000; j++)
        {
            results.Add(RandExcludingList.RandExcluding(5, excluded, () => rng.NextInt(5)));
        }
        Check(3, inRange, "All results within [0, n-1]");
        Check(4, neverExcluded, "No result is ever in the excluded list");
        Check(5, results.SetEquals(new HashSet<int> { 0, 2, 4 }),
            $"All allowed values appeared at least once | Got: {Fmt(results.OrderBy(x => x))}");

        // Every value excluded -> no valid draw exists, should raise.
        bool raised = false;
        try
        {
            RandExcludingList.RandExcluding(3, new List<int> { 0, 1, 2 });
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(6, raised, "All values excluded raises ArgumentException");

        // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
        bool duplicatesOk = RandExcludingList.RandExcluding(3, new List<int> { 0, 0, 0, 1, 1 }, Sequence(0, 1, 2)) == 2;
        bool zeroRaises = false;
        try
        {
            RandExcludingList.RandExcluding(0, new List<int>());
        }
        catch (ArgumentException)
        {
            zeroRaises = true;
        }
        Check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
