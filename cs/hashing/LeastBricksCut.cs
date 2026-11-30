/*
 * This problem was asked by LinkedIn.
 *
 * A wall consists of several rows of bricks of various integer lengths and
 * uniform height. Your goal is to find a vertical line going from the top to
 * the bottom of the wall that cuts through the fewest number of bricks. If
 * the line goes through the edge between two bricks, this does not count as a
 * cut.
 *
 * For example, suppose the input is as follows, where values in each row
 * represent the lengths of bricks in that row:
 *
 * [[3, 5, 1, 1],
 *  [2, 3, 3, 2],
 *  [5, 5],
 *  [4, 4, 2],
 *  [1, 3, 3, 3],
 *  [1, 1, 6, 1, 1]]
 *
 * The best we can we do here is to draw a line after the eighth brick, which
 * will only require cutting through the bricks in the third and fifth row.
 *
 * Given an input consisting of brick lengths for each row such as the one
 * above, return the fewest number of bricks that must be cut to create a
 * vertical line.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_hashing_LeastBricksCut;

public static class LeastBricksCut
{
    /// <summary>
    /// A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
    /// every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
    /// position with the most; every other row is cut once: answer = number of rows - max boundary count.
    /// The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
    /// each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
    ///
    /// (The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
    /// not after the eighth brick.)
    ///
    /// Every row must have the same total length and positive brick lengths, otherwise
    /// ArgumentException. An empty wall needs no cuts. Positions are summed as longs.
    ///
    /// Time Complexity: O(total number of bricks)
    /// Space Complexity: O(number of distinct boundary positions)
    /// </summary>
    public static int FewestBricksCut(List<List<int>> wall)
    {
        if (wall.Count == 0)
        {
            return 0;
        }
        long? width = null;
        foreach (List<int> row in wall)
        {
            if (row.Count == 0)
            {
                throw new ArgumentException("rows must be non-empty, equal in total length, with positive bricks");
            }
            long total = 0;
            foreach (int brick in row)
            {
                if (brick <= 0)
                {
                    throw new ArgumentException("rows must be non-empty, equal in total length, with positive bricks");
                }
                total += brick;
            }
            if (width == null)
            {
                width = total;
            }
            else if (width.Value != total)
            {
                throw new ArgumentException("rows must be non-empty, equal in total length, with positive bricks");
            }
        }

        Dictionary<long, int> boundaries = new Dictionary<long, int>();
        int mostShared = 0;
        foreach (List<int> row in wall)
        {
            long position = 0;
            for (int i = 0; i < row.Count - 1; i++)
            {
                position += row[i];
                int count = boundaries.GetValueOrDefault(position) + 1;
                boundaries[position] = count;
                mostShared = Math.Max(mostShared, count);
            }
        }
        return wall.Count - mostShared;
    }

    /// <summary>Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick.</summary>
    public static int FewestBricksCutBruteForce(List<List<int>> wall)
    {
        if (wall.Count == 0)
        {
            return 0;
        }
        long width = 0;
        foreach (int brick in wall[0])
        {
            width += brick;
        }
        int best = wall.Count;
        for (long x = 1; x < width; x++)
        {
            int cuts = 0;
            foreach (List<int> row in wall)
            {
                long start = 0;
                foreach (int brick in row)
                {
                    if (start < x && x < start + brick)
                    {
                        cuts++;
                    }
                    start += brick;
                }
            }
            best = Math.Min(best, cuts);
        }
        return best;
    }
}

/// <summary>Exact java.util.Random 48-bit LCG so seeded tests reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    private static List<List<int>> Wall(params int[][] rows)
    {
        List<List<int>> result = new List<List<int>>();
        foreach (int[] row in rows)
        {
            List<int> bricks = new List<int>();
            foreach (int brick in row)
            {
                bricks.Add(brick);
            }
            result.Add(bricks);
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<int>> promptWall = Wall(new int[] { 3, 5, 1, 1 }, new int[] { 2, 3, 3, 2 }, new int[] { 5, 5 }, new int[] { 4, 4, 2 },
                new int[] { 1, 3, 3, 3 }, new int[] { 1, 1, 6, 1, 1 });
        int result = LeastBricksCut.FewestBricksCut(promptWall);
        Check(1, result == 2, $"prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: {result}");

        string[] names = { "empty wall", "one row of bricks: cut at any joint", "one brick per row: every row is cut",
            "single unit-wide column", "all rows share a boundary", "no shared boundary", "two rows, one joint in common",
            "whole-wall edges do not count as a free line" };
        List<List<List<int>>> walls = new List<List<List<int>>>
        {
            Wall(),
            Wall(new int[] { 1, 2, 3 }),
            Wall(new int[] { 6 }, new int[] { 6 }, new int[] { 6 }),
            Wall(new int[] { 1 }, new int[] { 1 }),
            Wall(new int[] { 2, 2 }, new int[] { 2, 2 }, new int[] { 2, 2 }),
            Wall(new int[] { 1, 3 }, new int[] { 3, 1 }, new int[] { 2, 2 }),
            Wall(new int[] { 1, 2, 1 }, new int[] { 2, 2 }),
            Wall(new int[] { 4 }, new int[] { 1, 3 }),
        };
        int[] expecteds = { 0, 0, 3, 2, 0, 2, 1, 1 };
        int number = 1;
        for (int i = 0; i < names.Length; i++)
        {
            number++;
            result = LeastBricksCut.FewestBricksCut(walls[i]);
            Check(number, result == expecteds[i], $"{names[i]} | Expected: {expecteds[i]}, Got: {result}");
        }

        number++;
        List<List<List<int>>> invalid = new List<List<List<int>>>
        {
            Wall(new int[] { 1, 2 }, new int[] { 4 }),
            Wall(new int[] { 0, 3 }, new int[] { 3 }),
            Wall(new int[] { }),
            Wall(new int[] { -1, 4 }, new int[] { 3 }),
        };
        int accepted = 0;
        foreach (List<List<int>> badWall in invalid)
        {
            try
            {
                LeastBricksCut.FewestBricksCut(badWall);
                accepted++;
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, accepted == 0, $"uneven rows, non-positive bricks and empty rows raise ArgumentException | Accepted: {accepted}");

        number++;
        JavaRandom rng = new JavaRandom(104);
        int bad = 0;
        for (int round = 0; round < 600; round++)
        {
            int width = rng.NextInt(12) + 1;
            int rowCount = rng.NextInt(6) + 1;
            List<List<int>> random = new List<List<int>>();
            for (int r = 0; r < rowCount; r++)
            {
                List<int> row = new List<int>();
                int remaining = width;
                while (remaining > 0)
                {
                    int brick = rng.NextInt(remaining) + 1;
                    row.Add(brick);
                    remaining -= brick;
                }
                random.Add(row);
            }
            if (LeastBricksCut.FewestBricksCut(random) != LeastBricksCut.FewestBricksCutBruteForce(random))
            {
                bad++;
            }
        }
        Check(number, bad == 0, $"600 seeded random walls match trying every position | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
