/*
 * This problem was asked by Flipkart.
 *
 * Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
 *
 * On the ith jump, you may move exactly i places to the left or right.
 *
 * Find a path with the fewest number of jumps required to get from 0 to N.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_MinJumpsOnNumberLine;

public static class MinJumpsOnNumberLine
{
    /// <summary>
    /// Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
    /// from 0 to n.
    /// <list type="number">
    /// <item>Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
    /// the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
    /// values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.</item>
    /// <item>So take the smallest k with k(k+1)/2 &gt;= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
    /// jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
    /// and a k with the wrong parity cannot hit it exactly).</item>
    /// <item>The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
    /// j whenever j &lt;= what is still needed. For consecutive integers this greedy always lands exactly on d
    /// (every value from 0 to the full sum is a subset sum).</item>
    /// </list>
    /// A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. long.MinValue is
    /// rejected with <see cref="ArgumentException"/> (its absolute value does not fit in a long; the Python
    /// "n must be an integer" type check has no C# counterpart). The returned path has about sqrt(2|n|)
    /// entries, so |n| must be small enough for that array to fit in memory.
    ///
    /// Time Complexity: O(sqrt(|n|))
    /// Space Complexity: O(sqrt(|n|)) for the path
    /// </summary>
    public static long[] MinJumpPath(long n)
    {
        if (n == long.MinValue)
        {
            throw new ArgumentException("n must be an integer with a representable absolute value");
        }
        long target = Math.Abs(n);
        int k = 0;
        long total = 0;
        while (total < target || (total - target) % 2 != 0)
        {
            k++;
            total += k;
        }
        long flip = (total - target) / 2;
        long[] jumps = new long[k];   // jumps[i] is jump number i + 1
        for (int size = k; size >= 1; size--)
        {
            if (size <= flip)
            {
                flip -= size;
                jumps[size - 1] = -size;
            }
            else
            {
                jumps[size - 1] = size;
            }
        }
        if (n < 0)
        {
            for (int i = 0; i < k; i++)
            {
                jumps[i] = -jumps[i];
            }
        }
        return jumps;
    }

    /// <summary>Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps.</summary>
    public static int MinJumpCountByBfs(long n)
    {
        HashSet<long> positions = new HashSet<long>();
        positions.Add(0L);
        int jumps = 0;
        while (!positions.Contains(n))
        {
            jumps++;
            HashSet<long> next = new HashSet<long>();
            foreach (long p in positions)
            {
                next.Add(p + jumps);
                next.Add(p - jumps);
            }
            positions = next;
        }
        return jumps;
    }

    internal static bool IsValidPath(long[] path, long n)
    {
        long sum = 0;
        for (int i = 0; i < path.Length; i++)
        {
            if (Math.Abs(path[i]) != i + 1)
            {
                return false;
            }
            sum += path[i];
        }
        return sum == n;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 0, 0 }, new long[] { 1, 1 }, new long[] { 2, 3 }, new long[] { 3, 2 }, new long[] { 4, 3 },
            new long[] { 5, 5 }, new long[] { 6, 3 }, new long[] { 7, 5 }, new long[] { 8, 4 }, new long[] { 9, 5 },
            new long[] { 10, 4 }, new long[] { -3, 2 }, new long[] { -7, 5 }
        };
        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long n = testCase[0];
            long[] path = MinJumpsOnNumberLine.MinJumpPath(n);
            bool valid = MinJumpsOnNumberLine.IsValidPath(path, n);
            Check(number, path.Length == testCase[1] && path.Length == MinJumpsOnNumberLine.MinJumpCountByBfs(Math.Abs(n)) && valid,
                    "N=" + n + " | Expected " + testCase[1] + " jumps, Got: " + Fmt(path));
        }

        number++;
        List<long> bad = new List<long>();
        for (long n = -120; n <= 120; n++)
        {
            long[] path = MinJumpsOnNumberLine.MinJumpPath(n);
            if (!MinJumpsOnNumberLine.IsValidPath(path, n) || path.Length != MinJumpsOnNumberLine.MinJumpCountByBfs(Math.Abs(n)))
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "every N from -120 to 120: a valid path (jump i has size i, total is N) with the "
                + "fewest jumps found by breadth-first search | Bad: " + Fmt(bad.GetRange(0, Math.Min(5, bad.Count))));

        number++;
        long big = 1_000_000_000_000L + 7;
        long[] bigPath = MinJumpsOnNumberLine.MinJumpPath(big);
        Check(number, MinJumpsOnNumberLine.IsValidPath(bigPath, big) && bigPath.Length < 1_500_000,
                "N = 10^12 + 7 in O(sqrt N) steps: " + bigPath.Length + " jumps, valid");

        // Python checks that non-integers (2.5, "3", None, True) raise ValueError; C#'s type system rules those
        // out, so the nearest meaningful check is the one unrepresentable long value.
        number++;
        bool raised = false;
        try
        {
            MinJumpsOnNumberLine.MinJumpPath(long.MinValue);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(number, raised, "Long.MIN_VALUE (absolute value not representable) raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
