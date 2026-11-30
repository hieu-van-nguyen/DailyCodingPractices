/*
 * This problem was asked by Uber.
 *
 * One way to unlock an Android phone is through a pattern of swipes across
 * a 1-9 keypad.
 *
 * For a pattern to be valid, it must satisfy the following:
 *
 * All of its keys must be distinct.
 * It must not connect two keys by jumping over a third key, unless that key
 * has already been used.
 * For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.
 *
 * Find the total number of valid unlock patterns of length N, where
 * 1 <= N <= 9
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_backtracking_AndroidUnlockPatterns;

public static class AndroidUnlockPatterns
{
    // The keypad is
    //     1 2 3
    //     4 5 6
    //     7 8 9
    // SKIP[a][b] is the key lying exactly between a and b, or 0 if there is none.
    private static readonly int[][] SKIP = BuildSkip();

    private static int[][] BuildSkip()
    {
        int[][] skip = new int[10][];
        for (int i = 0; i < 10; i++)
        {
            skip[i] = new int[10];
        }
        int[][] triples =
        {
            new int[] {1, 3, 2}, new int[] {4, 6, 5}, new int[] {7, 9, 8}, new int[] {1, 7, 4},
            new int[] {2, 8, 5}, new int[] {3, 9, 6}, new int[] {1, 9, 5}, new int[] {3, 7, 5},
        };
        foreach (int[] t in triples)
        {
            skip[t[0]][t[1]] = t[2];
            skip[t[1]][t[0]] = t[2];
        }
        return skip;
    }

    /// <summary>
    /// Depth-first search over the keys. From the current key, move to any unused key; if the straight line to it
    /// passes over another key (the SKIP table), that key must already have been used. The keypad's symmetry is
    /// exploited: every corner (1, 3, 7, 9) has the same count, every edge key (2, 4, 6, 8) has the same count, so
    /// only keys 1, 2 and 5 are searched and the results weighted by 4, 4 and 1.
    ///
    /// Throws ArgumentException unless 1 &lt;= n &lt;= 9.
    ///
    /// Time Complexity: O(9!) at worst, a few hundred thousand nodes
    /// Space Complexity: O(n) recursion
    /// </summary>
    public static long CountPatterns(int n)
    {
        if (n < 1 || n > 9)
        {
            throw new ArgumentException("n must be between 1 and 9");
        }
        return 4 * Extend(1, 1, 1 << 1, n)
                + 4 * Extend(2, 1, 1 << 2, n)
                + Extend(5, 1, 1 << 5, n);
    }

    private static long Extend(int key, int length, int used, int n)
    {
        if (length == n)
        {
            return 1;
        }
        long total = 0;
        for (int next = 1; next < 10; next++)
        {
            if (((used >> next) & 1) != 0)
            {
                continue;
            }
            int middle = SKIP[key][next];
            if (middle != 0 && ((used >> middle) & 1) == 0)
            {
                continue;
            }
            total += Extend(next, length + 1, used | (1 << next), n);
        }
        return total;
    }

    /// <summary>
    /// Independent oracle: the same count with no lookup table. A move from key a to key b passes over a third key
    /// exactly when the keys' grid coordinates have even sums in both directions (and a != b), and the key jumped
    /// over is the midpoint of the two.
    /// </summary>
    public static long CountPatternsByGeometry(int n)
    {
        long total = 0;
        for (int start = 1; start < 10; start++)
        {
            int[] path = new int[10];
            path[0] = start;
            total += ExtendByGeometry(path, 1, n);
        }
        return total;
    }

    /// <summary>Key jumped over by a move from a to b, or 0 when the move jumps over nothing.</summary>
    private static int JumpedKey(int a, int b)
    {
        int r1 = (a - 1) / 3;
        int c1 = (a - 1) % 3;
        int r2 = (b - 1) / 3;
        int c2 = (b - 1) % 3;
        if ((r1 + r2) % 2 == 0 && (c1 + c2) % 2 == 0)
        {
            return (r1 + r2) / 2 * 3 + (c1 + c2) / 2 + 1;
        }
        return 0;
    }

    private static bool Contains(int[] path, int length, int key)
    {
        for (int i = 0; i < length; i++)
        {
            if (path[i] == key)
            {
                return true;
            }
        }
        return false;
    }

    private static long ExtendByGeometry(int[] path, int length, int n)
    {
        if (length == n)
        {
            return 1;
        }
        long total = 0;
        for (int next = 1; next < 10; next++)
        {
            if (Contains(path, length, next))
            {
                continue;
            }
            int middle = JumpedKey(path[length - 1], next);
            if (middle != 0 && !Contains(path, length, middle))
            {
                continue;
            }
            path[length] = next;
            total += ExtendByGeometry(path, length + 1, n);
        }
        return total;
    }

    /// <summary>Checks a whole pattern move by move with the SKIP table: keys distinct, no unused key jumped over.</summary>
    public static bool IsValidPattern(params int[] path)
    {
        bool[] used = new bool[10];
        int previous = 0;
        foreach (int key in path)
        {
            int middle = SKIP[previous][key];
            if (used[key] || (middle != 0 && !used[middle]))
            {
                return false;
            }
            used[key] = true;
            previous = key;
        }
        return true;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[] expected = {9, 56, 320, 1624, 7152, 26016, 72912, 140704, 140704};

        int testNumber = 0;
        for (int n = 1; n <= 9; n++)
        {
            testNumber++;
            long count = expected[n - 1];
            long oracle = AndroidUnlockPatterns.CountPatternsByGeometry(n);
            long result = AndroidUnlockPatterns.CountPatterns(n);
            Check(testNumber, result == count && count == oracle, "length " + n + " | Expected: " + count + ", Got: "
                    + result + ", geometry oracle: " + oracle);
        }

        testNumber++;
        long total = 0;
        for (int n = 1; n <= 9; n++)
        {
            total += AndroidUnlockPatterns.CountPatterns(n);
        }
        Check(testNumber, total == 389497, "all lengths together | Expected: 389497, Got: " + total);

        testNumber++;
        // The prompt's two examples, checked move by move with the table.
        Check(testNumber, AndroidUnlockPatterns.IsValidPattern(4, 2, 1, 7) && !AndroidUnlockPatterns.IsValidPattern(2, 1, 7),
                "the prompt's 4-2-1-7 is valid and 2-1-7 is not");

        foreach (int bad in new int[] {0, 10})
        {
            testNumber++;
            try
            {
                AndroidUnlockPatterns.CountPatterns(bad);
                Check(testNumber, false, "n=" + bad + " | Expected: IllegalArgumentException");
            }
            catch (ArgumentException)
            {
                Check(testNumber, true, "n=" + bad + " raises IllegalArgumentException");
            }
        }

        return failures > 0 ? 1 : 0;
    }
}
