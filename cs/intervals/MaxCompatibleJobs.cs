/*
 * This problem was asked by Microsoft.
 *
 * You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
 *
 * For example, given the following jobs (there is no guarantee that jobs will be sorted):
 *
 * [(0, 6),
 * (1, 4),
 * (3, 5),
 * (3, 8),
 * (4, 7),
 * (5, 9),
 * (6, 10),
 * (8, 11)]
 *
 * (In C#: a long[][] {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}}, one {start, end}
 * pair per job.)
 *
 * Return:
 *
 * [(1, 4),
 * (4, 7),
 * (8, 11)]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_MaxCompatibleJobs;

public static class MaxCompatibleJobs
{
    /// <summary>
    /// Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
    /// what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
    /// first job of any optimal schedule by the earliest-finishing one never makes it worse).
    /// 1. Sort jobs by end time (ties by start time).
    /// 2. Scan; take a job if it starts at or after the end of the last job taken.
    /// Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
    /// (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
    /// throws ArgumentException (Python: ValueError). Several optimal subsets can exist; this returns the
    /// one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long[][] Compute(long[][] jobs)
    {
        foreach (long[] job in jobs)
        {
            if (job.Length != 2)
            {
                throw new ArgumentException("a job must be a {start, end} pair");
            }
            if (job[0] > job[1])
            {
                throw new ArgumentException("job (" + job[0] + ", " + job[1] + ") ends before it starts");
            }
        }
        // LINQ OrderBy is stable and leaves the input untouched
        long[][] sorted = jobs.OrderBy(j => j[1]).ThenBy(j => j[0]).ToArray();
        List<long[]> chosen = new List<long[]>();
        bool haveLast = false;
        long lastEnd = 0;
        foreach (long[] job in sorted)
        {
            if (!haveLast || job[0] >= lastEnd)
            {
                chosen.Add(new long[] { job[0], job[1] });
                lastEnd = job[1];
                haveLast = true;
            }
        }
        return chosen.ToArray();
    }

    /// <summary>
    /// Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
    /// next job that starts after it ends' (memoised on the position and the last job taken).
    /// </summary>
    public static int MaxCompatibleCountByDp(long[][] jobs)
    {
        long[][] ordered = jobs.OrderBy(j => j[0]).ThenBy(j => j[1]).ToArray();
        int[][] memo = new int[ordered.Length + 1][];
        for (int r = 0; r < memo.Length; r++)
        {
            memo[r] = new int[ordered.Length + 1];
            Array.Fill(memo[r], -1);
        }
        return Best(ordered, 0, -1, memo);
    }

    /// <summary>Best count from jobs[index..] when the last job taken is last (-1 for none, i.e. free from -inf).</summary>
    private static int Best(long[][] ordered, int index, int last, int[][] memo)
    {
        if (index == ordered.Length)
        {
            return 0;
        }
        if (memo[index][last + 1] >= 0)
        {
            return memo[index][last + 1];
        }
        int result = Best(ordered, index + 1, last, memo);
        if (last < 0 || ordered[index][0] >= ordered[last][1])
        {
            result = Math.Max(result, 1 + Best(ordered, index + 1, index, memo));
        }
        memo[index][last + 1] = result;
        return result;
    }

    /// <summary>True if no two of the jobs overlap (touching is fine).</summary>
    public static bool AreCompatible(long[][] jobs)
    {
        long[][] ordered = jobs.OrderBy(j => j[0]).ThenBy(j => j[1]).ToArray();
        for (int i = 0; i + 1 < ordered.Length; i++)
        {
            if (ordered[i][1] > ordered[i + 1][0])
            {
                return false;
            }
        }
        return true;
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

    // Arrays.deepToString for long[][]
    private static string Show(long[][] jobs)
    {
        return "[" + string.Join(", ", jobs.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    // Arrays.deepEquals for long[][]
    private static bool DeepEq(long[][] a, long[][] b)
    {
        if (a.Length != b.Length)
        {
            return false;
        }
        for (int i = 0; i < a.Length; i++)
        {
            if (!a[i].SequenceEqual(b[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static long[] P(long start, long end)
    {
        return new long[] { start, end };
    }

    private static long[][] A(params long[][] jobs)
    {
        return jobs;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] jobs = A(P(0, 6), P(1, 4), P(3, 5), P(3, 8), P(4, 7), P(5, 9), P(6, 10), P(8, 11));
        long[][] result = MaxCompatibleJobs.Compute(jobs);
        Check(1, DeepEq(result, A(P(1, 4), P(4, 7), P(8, 11))), "prompt example | Got: " + Show(result));

        List<long[]> shuffled = new List<long[]>(jobs);
        new JavaRandom(5).Shuffle(shuffled);
        Check(2, DeepEq(MaxCompatibleJobs.Compute(shuffled.ToArray()), result),
            "the order of the input does not matter");

        long[][][] inputs = new long[][][]
        {
            A(),
            A(P(1, 2)),
            A(P(1, 5), P(2, 3), P(4, 6)),
            A(P(1, 3), P(3, 5)),
            A(P(1, 10), P(2, 3), P(4, 5), P(6, 7)),
            A(P(1, 4), P(2, 5), P(3, 6)),
            A(P(2, 2), P(2, 2)),
            A(P(0, 100)),
        };
        long[][][] expecteds = new long[][][]
        {
            A(),
            A(P(1, 2)),
            A(P(2, 3), P(4, 6)),
            A(P(1, 3), P(3, 5)),
            A(P(2, 3), P(4, 5), P(6, 7)),
            A(P(1, 4)),
            A(P(2, 2), P(2, 2)),
            A(P(0, 100)),
        };
        int testNumber = 2;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            result = MaxCompatibleJobs.Compute(inputs[i]);
            Check(testNumber, DeepEq(result, expecteds[i]) && result.Length == MaxCompatibleJobs.MaxCompatibleCountByDp(inputs[i]),
                Show(inputs[i]) + " | Expected: " + Show(expecteds[i]) + ", Got: " + Show(result));
        }

        testNumber++;
        bool threw = false;
        try
        {
            MaxCompatibleJobs.Compute(A(P(5, 1)));
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(testNumber, threw, "a job that ends before it starts throws ArgumentException");

        testNumber++;
        JavaRandom rng = new JavaRandom(197);
        List<long[][]> bad = new List<long[][]>();
        for (int round = 0; round < 1500; round++)
        {
            long[][] items = new long[rng.NextInt(11)][];
            for (int i = 0; i < items.Length; i++)
            {
                long start = rng.NextInt(21);
                items[i] = new long[] { start, start + rng.NextInt(9) };
            }
            long[][] chosen = MaxCompatibleJobs.Compute(items);
            List<long[]> remaining = new List<long[]>(items);
            bool subsetOk = true;
            foreach (long[] job in chosen)
            {
                int found = -1;
                for (int i = 0; i < remaining.Count; i++)
                {
                    if (remaining[i].SequenceEqual(job))
                    {
                        found = i;
                        break;
                    }
                }
                if (found >= 0)
                {
                    remaining.RemoveAt(found);
                }
                else
                {
                    subsetOk = false;
                }
            }
            if (!subsetOk || !MaxCompatibleJobs.AreCompatible(chosen) || chosen.Length != MaxCompatibleJobs.MaxCompatibleCountByDp(items))
            {
                bad.Add(items);
            }
        }
        string badText = bad.Count == 0 ? "[]" : Show(bad[0]);
        Check(testNumber, bad.Count == 0,
            "1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the "
                + "DP optimum | Bad: " + badText);

        testNumber++;
        long[][] big = new long[300_000][];
        for (int i = 0; i < big.Length; i++)
        {
            big[i] = new long[] { i, i + 3 };
        }
        Check(testNumber, MaxCompatibleJobs.Compute(big).Length == 100_000,
            "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken");

        return failures > 0 ? 1 : 0;
    }
}
