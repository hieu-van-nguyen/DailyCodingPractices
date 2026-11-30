/*
 * This problem was asked by Google.
 *
 * You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
 *
 * Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
 *
 * For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
 *
 * ---------------------
 * | . | . | x | . | o |
 * ---------------------
 * | o | . | . | . | . |
 * ---------------------
 * | o | . | . | . | o |
 * ---------------------
 * | . | . | o | . | . |
 * ---------------------
 * return (0, 4), since that coin is closest. This map would be represented in our question as:
 *
 * Our position: (0, 2)
 * Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
 *
 * (In C# a position or coin is an int[] {row, column}.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_geometry_ClosestCoin;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeded tests reproduce Java's streams.</summary>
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
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class ClosestCoin
{
    /// <summary>
    /// One pass computing |row difference| + |column difference| to every coin and keeping the smallest. With no
    /// obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
    /// nothing more is needed. Ties go to the coin that appears first in the array (the prompt allows any).
    /// Returns null when there are no coins. Distances are computed in long arithmetic, so extreme int
    /// coordinates cannot overflow. (Java's closestCoin is named Compute here: a member may not share its
    /// enclosing type's name.)
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int[]? Compute(int[] position, int[][] coins)
    {
        int[]? best = null;
        long bestDistance = 0;
        foreach (int[] coin in coins)
        {
            long distance = Math.Abs((long)coin[0] - position[0]) + Math.Abs((long)coin[1] - position[1]);
            if (best == null || distance < bestDistance)
            {
                best = coin;
                bestDistance = distance;
            }
        }
        return best;
    }

    /// <summary>
    /// Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps.
    /// Returns the number of steps, or -1 (Python's None) when the target is not reachable.
    /// </summary>
    public static int WalkingDistance(int[] start, int[] target, int size)
    {
        int[][] dist = new int[size][];
        for (int i = 0; i < size; i++)
        {
            dist[i] = new int[size];
            Array.Fill(dist[i], -1);
        }
        dist[start[0]][start[1]] = 0;
        Queue<int[]> queue = new Queue<int[]>();
        queue.Enqueue(start);
        int[][] steps = new int[][] { new[] { 1, 0 }, new[] { -1, 0 }, new[] { 0, 1 }, new[] { 0, -1 } };
        while (queue.Count > 0)
        {
            int[] cell = queue.Dequeue();
            if (cell[0] == target[0] && cell[1] == target[1])
            {
                return dist[cell[0]][cell[1]];
            }
            foreach (int[] step in steps)
            {
                int row = cell[0] + step[0];
                int col = cell[1] + step[1];
                if (row >= 0 && row < size && col >= 0 && col < size && dist[row][col] < 0)
                {
                    dist[row][col] = dist[cell[0]][cell[1]] + 1;
                    queue.Enqueue(new[] { row, col });
                }
            }
        }
        return -1;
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

    private static string Show(int[]? point)
    {
        return point == null ? "null" : "(" + point[0] + ", " + point[1] + ")";
    }

    private static bool SamePoint(int[]? a, int[]? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[]? result = ClosestCoin.Compute(new[] { 0, 2 },
            new int[][] { new[] { 0, 4 }, new[] { 1, 0 }, new[] { 2, 0 }, new[] { 3, 2 } });
        Check(1, SamePoint(result, new[] { 0, 4 }), $"prompt example | Expected: (0, 4), Got: {Show(result)}");

        int[][] positions = new int[][]
        {
            new[] { 0, 0 }, new[] { 0, 0 }, new[] { 2, 2 }, new[] { 0, 0 }, new[] { 0, 0 }, new[] { 5, 5 }, new[] { 0, 0 },
        };
        int[][][] coinSets = new int[][][]
        {
            new int[0][],
            new int[][] { new[] { 5, 5 } },
            new int[][] { new[] { 2, 2 }, new[] { 0, 0 } },                         // standing on a coin
            new int[][] { new[] { 3, 0 }, new[] { 0, 2 }, new[] { 1, 0 } },
            new int[][] { new[] { 0, 3 }, new[] { 3, 0 } },                         // tie: the first one listed
            new int[][] { new[] { 0, 5 }, new[] { 5, 0 }, new[] { 9, 9 }, new[] { 6, 6 } },
            new int[][] { new[] { -1, -1 }, new[] { 4, 4 } },                       // negative coordinates are fine
        };
        int[][] expecteds = new int[][]
        {
            null!, new[] { 5, 5 }, new[] { 2, 2 }, new[] { 1, 0 }, new[] { 0, 3 }, new[] { 6, 6 }, new[] { -1, -1 },
        };
        int number = 1;
        for (int i = 0; i < positions.Length; i++)
        {
            number++;
            result = ClosestCoin.Compute(positions[i], coinSets[i]);
            Check(number, SamePoint(result, expecteds[i]), "from " + Show(positions[i]) + ", " + coinSets[i].Length
                + " coins | Expected: " + Show(expecteds[i]) + ", Got: " + Show(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(182);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int size = rng.NextInt(8) + 2;
            List<int> cells = new List<int>();
            HashSet<int> seenCells = new HashSet<int>();
            int count = rng.NextInt(8) + 1;
            for (int i = 0; i < count; i++)
            {
                int cellValue = rng.NextInt(size) * size + rng.NextInt(size);
                if (seenCells.Add(cellValue))
                {
                    cells.Add(cellValue);
                }
            }
            int[][] coins = new int[cells.Count][];
            int idx = 0;
            foreach (int cell in cells)
            {
                coins[idx++] = new[] { cell / size, cell % size };
            }
            int[] position = new[] { rng.NextInt(size), rng.NextInt(size) };
            int[]? found = ClosestCoin.Compute(position, coins);
            int best = int.MaxValue;
            foreach (int[] coin in coins)
            {
                best = Math.Min(best, ClosestCoin.WalkingDistance(position, coin, size));
            }
            bool isCoin = false;
            foreach (int[] coin in coins)
            {
                isCoin |= SamePoint(coin, found);
            }
            if (!isCoin || found == null || ClosestCoin.WalkingDistance(position, found, size) != best)
            {
                bad++;
            }
        }
        Check(number, bad == 0, "500 seeded random maps: the coin returned is a coin at the true walking distance minimum "
            + "(checked by breadth-first search) | Bad: " + bad);

        number++;
        int[][] many = new int[200_000][];
        for (int i = 1; i <= many.Length; i++)
        {
            many[i - 1] = new[] { i, -i };
        }
        Check(number, SamePoint(ClosestCoin.Compute(new[] { 0, 0 }, many), new[] { 1, -1 }), "200000 coins in a single pass");

        number++;
        result = ClosestCoin.Compute(new[] { int.MinValue, int.MinValue },
            new int[][] { new[] { int.MaxValue, int.MaxValue }, new[] { 0, 0 } });
        Check(number, SamePoint(result, new[] { 0, 0 }),
            "extreme int coordinates: distances are computed as longs without overflow | Got: " + Show(result));

        return failures > 0 ? 1 : 0;
    }
}
