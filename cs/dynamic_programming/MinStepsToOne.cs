/*
 * This problem was asked by PagerDuty.
 *
 * Given a positive integer N, find the smallest number of steps it will take
 * to reach 1.
 *
 * There are two kinds of permitted steps:
 *
 * You may decrement N to N - 1.
 * If a * b = N, you may decrement N to the larger of a and b.
 * For example, given 100, you can reach 1 in five steps with the following
 * route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_MinStepsToOne;

public static class MinStepsToOne
{
    /// <summary>
    /// Dynamic programming over 1..n. steps[m] is the fewest steps to get from
    /// m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
    /// for every factorisation m = a * b with 2 &lt;= a &lt;= b, the move to b.
    /// Because every move goes to a SMALLER number, each steps[m] depends only
    /// on values below m, so the table can be filled in increasing order. It
    /// is done as a "push": when m is final, it improves every number
    /// t = m * a (a from 2 to m) that can step down to it. Each m has at
    /// most min(m, n / m) multiples to update, O(n log n) work overall.
    /// <para>A factor of 1 is not a real move (it would go from m to m) and is
    /// ignored. Returns the list of values visited, from n down to 1, so its
    /// size minus one is the number of steps. Where several routes are
    /// equally short, one of them is returned: for 100 it is
    /// [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
    /// route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
    /// 9 -> 3). n must be a positive integer, otherwise <c>ArgumentException</c>.</para>
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static List<int> ShortestRoute(int n)
    {
        if (n < 1)
        {
            throw new ArgumentException("n must be a positive integer");
        }
        int[] steps = new int[n + 1];
        Array.Fill(steps, int.MaxValue);
        int[] nextValue = new int[n + 1];
        steps[1] = 0;
        for (int m = 1; m <= n; m++)
        {
            if (m > 1 && steps[m - 1] + 1 < steps[m])
            {
                steps[m] = steps[m - 1] + 1;
                nextValue[m] = m - 1;
            }
            for (long a = 2; a <= m && (long)m * a <= n; a++)
            {
                int target = (int)(m * a);
                if (steps[m] + 1 < steps[target])
                {
                    steps[target] = steps[m] + 1;
                    nextValue[target] = m;
                }
            }
        }
        List<int> route = new List<int>();
        route.Add(n);
        while (route[route.Count - 1] != 1)
        {
            route.Add(nextValue[route[route.Count - 1]]);
        }
        return route;
    }

    /// <summary>
    /// The number of steps the prompt asks for.
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static int Compute(int n)
    {
        return ShortestRoute(n).Count - 1;
    }

    /// <summary>Independent oracle: breadth-first search from n over the moves, looking at every divisor pair.</summary>
    public static int MinStepsByBfs(int n)
    {
        Dictionary<int, int> distance = new Dictionary<int, int>();
        distance[n] = 0;
        Queue<int> queue = new Queue<int>();
        queue.Enqueue(n);
        while (queue.Count > 0)
        {
            int current = queue.Dequeue();
            if (current == 1)
            {
                return distance[1];
            }
            List<int> moves = new List<int>();
            if (current > 1)
            {
                moves.Add(current - 1);
            }
            for (int a = 2; (long)a * a <= current; a++)
            {
                if (current % a == 0)
                {
                    moves.Add(Math.Max(a, current / a));
                }
            }
            foreach (int next in moves)
            {
                if (!distance.ContainsKey(next))
                {
                    distance[next] = distance[current] + 1;
                    queue.Enqueue(next);
                }
            }
        }
        return distance[1];
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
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

    /// <summary>True if every consecutive pair of the route is a permitted step and the route ends at 1.</summary>
    private static bool Legal(List<int> route)
    {
        for (int i = 0; i + 1 < route.Count; i++)
        {
            int x = route[i];
            int y = route[i + 1];
            bool byFactor = false;
            for (int a = 2; a < x; a++)
            {
                if (x % a == 0 && Math.Max(a, x / a) == y)
                {
                    byFactor = true;
                    break;
                }
            }
            if (y != x - 1 && !byFactor)
            {
                return false;
            }
        }
        return route[route.Count - 1] == 1;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> route = MinStepsToOne.ShortestRoute(100);
        Check(1, route.SequenceEqual(new List<int> { 100, 10, 5, 4, 2, 1 }),
            $"prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: {Fmt(route)}");

        Check(2, Legal(route) && route[0] == 100, "the route returned uses only permitted steps");
        Check(3, Legal(new List<int> { 100, 10, 9, 3, 2, 1 }) && !Legal(new List<int> { 100, 50, 1 }),
            "sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)");

        int[][] testCases =
        {
            new[] { 1, 0 }, new[] { 2, 1 }, new[] { 3, 2 }, new[] { 4, 2 }, new[] { 5, 3 },
            new[] { 6, 3 }, new[] { 9, 3 }, new[] { 10, 4 }, new[] { 100, 5 },
        };
        int testNumber = 3;
        foreach (int[] tc in testCases)
        {
            testNumber++;
            int result = MinStepsToOne.Compute(tc[0]);
            int bfs = MinStepsToOne.MinStepsByBfs(tc[0]);
            Check(testNumber, result == tc[1] && tc[1] == bfs,
                $"N={tc[0]} | Expected: {tc[1]}, Got: {result}, BFS: {bfs}");
        }

        testNumber++;
        List<int> bad = new List<int>();
        for (int n = 1; n <= 800; n++)
        {
            if (MinStepsToOne.Compute(n) != MinStepsToOne.MinStepsByBfs(n) || !Legal(MinStepsToOne.ShortestRoute(n)))
            {
                bad.Add(n);
            }
        }
        Check(testNumber, bad.Count == 0, "every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        testNumber++;
        JavaRandom rng = new JavaRandom(133);
        bad = new List<int>();
        for (int i = 0; i < 40; i++)
        {
            int n = 801 + rng.NextInt(20_000 - 801 + 1);
            if (MinStepsToOne.Compute(n) != MinStepsToOne.MinStepsByBfs(n))
            {
                bad.Add(n);
            }
        }
        Check(testNumber, bad.Count == 0, "40 seeded random N up to 20000 match breadth-first search | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        testNumber++;
        route = MinStepsToOne.ShortestRoute(200_000);
        Check(testNumber, Legal(route) && route.Count - 1 == MinStepsToOne.MinStepsByBfs(200_000),
            $"N = 200000: {route.Count - 1} steps, legal, and equal to the BFS answer");

        testNumber++;
        // Python also rejects 2.5 and "7"; those wrong types cannot be expressed in C#, so extreme ints stand in.
        List<int> accepted = new List<int>();
        foreach (int badInput in new int[] { 0, -4, int.MinValue })
        {
            try
            {
                MinStepsToOne.ShortestRoute(badInput);
                accepted.Add(badInput);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0, $"zero and negative input raise ArgumentException | Accepted: {Fmt(accepted)}");

        return failures > 0 ? 1 : 0;
    }
}
