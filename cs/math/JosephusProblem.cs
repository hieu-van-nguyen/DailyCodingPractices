/*
 * This problem was asked by Bloomberg.
 *
 * There are N prisoners standing in a circle, waiting to be executed. The
 * executions are carried out starting with the kth person, and removing
 * every successive kth person going clockwise until there is no one left.
 *
 * Given N and k, write an algorithm to determine where a prisoner should
 * stand in order to be the last survivor.
 *
 * For example, if N = 5 and k = 2, the order of executions would be
 * [2, 4, 1, 5, 3], so you should return 3.
 *
 * Bonus: Find an O(log N) solution if k = 2
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_JosephusProblem;

public static class JosephusProblem
{
    /**
     * The Josephus recurrence. With one prisoner the survivor is position 0 (counting from 0). After the first
     * execution of a circle of m, the count restarts k places further round with m - 1 people, so the survivor
     * of m, in the numbering of the larger circle, is (survivor of m - 1 + k) mod m. Build up from m = 1 to n,
     * then add 1 for the prompt's 1-based positions. (k is reduced mod m first so the sum cannot overflow a long.)
     *
     * Throws ArgumentException if n or k is below 1.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    public static long LastSurvivor(long n, long k)
    {
        if (n < 1 || k < 1)
        {
            throw new ArgumentException("n and k must be at least 1");
        }

        long survivor = 0;
        for (long people = 2; people <= n; people++)
        {
            survivor = (survivor + k % people) % people;
        }
        return survivor + 1;
    }

    /**
     * Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with 2^m the highest power of two not
     * above n and 0 <= L < 2^m; the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by one
     * place, moving the leading 1 to the end. (After the first L executions only 2^m people remain, and in such
     * a circle the person who started the counting always survives; that person is at position 2L + 1.)
     *
     * Throws ArgumentException if n is below 1.
     *
     * Time Complexity: O(log n)
     * Space Complexity: O(1)
     */
    public static long LastSurvivorK2(long n)
    {
        if (n < 1)
        {
            throw new ArgumentException("n must be at least 1");
        }
        long highestPower = 1L << (63 - BitOperations.LeadingZeroCount((ulong)n));     // Long.highestOneBit(n)
        return 2 * (n - highestPower) + 1;
    }

    /// <summary>Independent oracle: literally simulate the circle and record who is executed, in order.</summary>
    public static List<int> ExecutionOrder(int n, int k)
    {
        List<int> people = new List<int>();
        for (int i = 1; i <= n; i++)
        {
            people.Add(i);
        }
        List<int> order = new List<int>();
        int index = 0;
        while (people.Count > 0)
        {
            index = (index + k - 1) % people.Count;
            int removed = people[index];
            people.RemoveAt(index);
            order.Add(removed);
        }
        return order;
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

        List<int> order = JosephusProblem.ExecutionOrder(5, 2);
        Check(1, order.SequenceEqual(new List<int> { 2, 4, 1, 5, 3 }),
            "simulated order for N=5, k=2 matches the prompt | Got: " + Fmt(order));

        long result = JosephusProblem.LastSurvivor(5, 2);
        Check(2, result == 3, "prompt example | Expected: 3, Got: " + result);

        int[][] testCases = new int[][]
        {
            new int[] { 1, 1, 1 }, new int[] { 1, 7, 1 }, new int[] { 2, 2, 1 }, new int[] { 3, 2, 3 },
            new int[] { 7, 3, 4 }, new int[] { 10, 2, 5 }, new int[] { 41, 3, 31 }, new int[] { 6, 1, 6 }
        };
        int number = 2;
        foreach (int[] testCase in testCases)
        {
            number++;
            long got = JosephusProblem.LastSurvivor(testCase[0], testCase[1]);
            Check(number, got == testCase[2], "N=" + testCase[0] + ", k=" + testCase[1] + " | Expected: "
                + testCase[2] + ", Got: " + got);
        }

        number++;
        List<string> bad = new List<string>();
        for (int n = 1; n < 40; n++)
        {
            for (int k = 1; k < 12; k++)
            {
                List<int> simulated = JosephusProblem.ExecutionOrder(n, k);
                if (JosephusProblem.LastSurvivor(n, k) != simulated[simulated.Count - 1])
                {
                    bad.Add("(" + n + ", " + k + ")");
                }
            }
        }
        Check(number, bad.Count == 0, "every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        List<int> badK2 = new List<int>();
        for (int m = 1; m < 2000; m++)
        {
            if (JosephusProblem.LastSurvivorK2(m) != JosephusProblem.LastSurvivor(m, 2))
            {
                badK2.Add(m);
            }
        }
        Check(number, badK2.Count == 0, "O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: "
            + Fmt(badK2.GetRange(0, Math.Min(3, badK2.Count))));

        number++;
        long big = 1_000_000_000_000_000_000L;
        long bigResult = JosephusProblem.LastSurvivorK2(big);
        long highest = 1L << (63 - BitOperations.LeadingZeroCount((ulong)big));
        Check(number, bigResult == 2 * (big - highest) + 1 && 1 <= bigResult && bigResult <= big,
            "N = 10^18 is instant with the closed form | Got: " + bigResult);

        long[][] invalid = new long[][] { new long[] { 0, 2 }, new long[] { 5, 0 } };
        foreach (long[] args2 in invalid)
        {
            number++;
            bool raised = false;
            try
            {
                JosephusProblem.LastSurvivor(args2[0], args2[1]);
            }
            catch (ArgumentException)
            {
                raised = true;
            }
            Check(number, raised, "N=" + args2[0] + ", k=" + args2[1] + " raises IllegalArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
