/*
 * This problem was asked by Palantir.
 *
 * In academia, the h-index is a metric used to calculate the impact of a
 * researcher's papers. It is calculated as follows:
 *
 * A researcher has index h if at least h of her N papers have h citations
 * each. If there are multiple h satisfying this formula, the maximum is
 * chosen.
 *
 * For example, suppose N = 5, and the respective citations of each paper
 * are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
 * has 3 papers with at least 3 citations.
 *
 * Given a list of paper citations of a researcher, calculate their h-index
 *
 * This problem was asked by Google.
 *
 * The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
 *
 * A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
 *
 * Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
 *
 * For example, if the array was:
 *
 * [4, 0, 0, 2, 3]
 * This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
 *
 * The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
 *
 * (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
 * condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_HIndex;

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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
            while (u - r + m < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class HIndex
{
    /**
     * Returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
     *
     * Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
     * may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
     * N keeping a running total of papers with at least h citations; the first h where that total reaches h
     * is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
     * such h and is 0 when no paper has a citation.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(n)
     *
     * (Named Compute because a member may not share its enclosing class's name in C#; Java: hIndex.)
     */
    public static int Compute(int[] citations)
    {
        int n = citations.Length;
        int[] buckets = new int[n + 1];
        foreach (int count in citations)
        {
            buckets[Math.Min(Math.Max(count, 0), n)]++;
        }

        int papersWithAtLeast = 0;
        for (int h = n; h >= 1; h--)
        {
            papersWithAtLeast += buckets[h];
            if (papersWithAtLeast >= h)
            {
                return h;
            }
        }
        return 0;
    }

    /**
     * Independent oracle: test every h from N down to 1 against the definition.
     */
    public static int HIndexBruteForce(int[] citations)
    {
        for (int h = citations.Length; h >= 1; h--)
        {
            int atLeast = 0;
            foreach (int c in citations)
            {
                if (c >= h)
                {
                    atLeast++;
                }
            }
            if (atLeast >= h)
            {
                return h;
            }
        }
        return 0;
    }

    /**
     * Independent oracle for the second prompt: the largest h for which some h papers have at least h
     * citations each and the other N - h have at most h.
     */
    public static int HIndexByDefinition(int[] citations)
    {
        int[] ordered = (int[])citations.Clone();
        Array.Sort(ordered);                                  // ascending; the top papers are at the end
        int n = ordered.Length;
        for (int h = n; h >= 0; h--)
        {
            bool topOk = true;
            for (int i = n - h; i < n; i++)
            {
                topOk &= ordered[i] >= h;
            }
            bool restOk = true;
            for (int i = 0; i < n - h; i++)
            {
                restOk &= ordered[i] <= h;
            }
            if (topOk && restOk)
            {
                return h;
            }
        }
        return 0;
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

        int[][] inputs =
        {
            new int[] { 4, 3, 0, 1, 5 },
            new int[] { },
            new int[] { 0 },
            new int[] { 0, 0, 0 },
            new int[] { 1 },
            new int[] { 100 },                    // one paper can give at most h = 1
            new int[] { 3, 3, 3 },
            new int[] { 10, 8, 5, 4, 3 },
            new int[] { 25, 8, 5, 3, 3 },
            new int[] { 1, 1, 1, 1 },
            new int[] { 5, 5, 5, 5, 5 },
        };
        int[] expected = { 3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5 };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            int[] snapshot = (int[])inputs[i].Clone();
            int got = HIndex.Compute(inputs[i]);
            Check(testNumber, got == expected[i] && inputs[i].SequenceEqual(snapshot), "citations="
                    + Fmt(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + got);
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(61);
        int bad = 0;
        string firstBad = "[]";
        for (int round = 0; round < 500; round++)
        {
            int[] citations = new int[rng.NextInt(13)];
            for (int i = 0; i < citations.Length; i++)
            {
                citations[i] = rng.NextInt(13);
            }
            if (HIndex.Compute(citations) != HIndex.HIndexBruteForce(citations))
            {
                if (bad == 0)
                {
                    firstBad = Fmt(citations);
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0, "500 seeded random lists match the definition checked directly | Bad: " + firstBad);

        int[] second = { 4, 0, 0, 2, 3 };
        int result = HIndex.Compute(second);
        Check(testNumber + 1, result == 2 && result == HIndex.HIndexByDefinition(second),
                "second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: "
                        + result);

        rng = new JavaRandom(375);
        bad = 0;
        firstBad = "[]";
        for (int round = 0; round < 3000; round++)
        {
            int[] citations = new int[rng.NextInt(11)];
            for (int i = 0; i < citations.Length; i++)
            {
                citations[i] = rng.NextInt(10);
            }
            if (HIndex.Compute(citations) != HIndex.HIndexByDefinition(citations))
            {
                if (bad == 0)
                {
                    firstBad = Fmt(citations);
                }
                bad++;
            }
        }
        testNumber += 2;
        Check(testNumber, bad == 0, "3000 seeded random citation lists: hIndex equals the largest h satisfying both clauses of the definition | Bad: "
                + firstBad);

        return failures > 0 ? 1 : 0;
    }
}
