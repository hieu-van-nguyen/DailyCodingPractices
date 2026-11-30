/*
 * This problem was asked by Google.
 *
 * You are given an M by N matrix consisting of booleans that represents a
 * board. Each True boolean represents a wall. Each False boolean represents
 * a tile you can walk on.
 *
 * Given this matrix, a start coordinate, and an end coordinate, return the
 * minimum number of steps required to reach the end coordinate from the
 * start. If there is no possible path, then return null. You can move up,
 * left, down, and right. You cannot move through walls. You cannot wrap
 * around the edges of the board.
 *
 * For example, given the following board:
 *
 * [[f, f, f, f],
 *  [t, t, f, t],
 *  [f, f, f, f],
 *  [f, f, f, f]]
 *
 * and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
 * number of steps required to reach the end is 7, since we would need to go
 * through (1, 2) because there is a wall everywhere else on the second row.
 *
 * (C#: the board is a bool[][] where true is a wall; coordinates are int[]{row, col}.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_ShortestPathGrid;

public static class ShortestPathGrid
{
    private static readonly int[][] Moves = new int[][]
    {
        new int[] { -1, 0 }, new int[] { 1, 0 }, new int[] { 0, -1 }, new int[] { 0, 1 },
    };

    /// <summary>
    /// Plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile) has weight 1, so
    /// the first time BFS reaches end it has done so in the fewest possible steps.
    ///
    /// Coordinates are {row, col}, matching the board's own indexing. Returns null when there is no path, the
    /// board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not a
    /// pair throws ArgumentException.
    ///
    /// Time Complexity: O(M * N)
    /// Space Complexity: O(M * N)
    /// </summary>
    public static int? ShortestPath(bool[][] board, int[] start, int[] end)
    {
        if (start.Length != 2 || end.Length != 2)
        {
            throw new ArgumentException("coordinates must be {row, col}");
        }
        if (board.Length == 0 || board[0].Length == 0)
        {
            return null;
        }

        int rows = board.Length;
        int cols = board[0].Length;
        int sr = start[0];
        int sc = start[1];
        int er = end[0];
        int ec = end[1];

        if (!InBounds(rows, cols, sr, sc) || !InBounds(rows, cols, er, ec))
        {
            return null;
        }
        if (board[sr][sc] || board[er][ec])
        {
            return null;
        }
        if (sr == er && sc == ec)
        {
            return 0;
        }

        bool[][] visited = new bool[rows][];
        for (int i = 0; i < rows; i++)
        {
            visited[i] = new bool[cols];
        }
        visited[sr][sc] = true;
        Queue<int[]> queue = new Queue<int[]>();
        queue.Enqueue(new int[] { sr, sc, 0 });

        while (queue.Count > 0)
        {
            int[] current = queue.Dequeue();
            foreach (int[] move in Moves)
            {
                int nr = current[0] + move[0];
                int nc = current[1] + move[1];
                if (InBounds(rows, cols, nr, nc) && !visited[nr][nc] && !board[nr][nc])
                {
                    if (nr == er && nc == ec)
                    {
                        return current[2] + 1;
                    }
                    visited[nr][nc] = true;
                    queue.Enqueue(new int[] { nr, nc, current[2] + 1 });
                }
            }
        }
        return null;
    }

    private static bool InBounds(int rows, int cols, int r, int c)
    {
        return 0 <= r && r < rows && 0 <= c && c < cols;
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

    // Java prints a null Integer as "null".
    private static string Show(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    // Java's Arrays.toString for an int[], e.g. [3, 0].
    private static string Show(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        bool f = false;
        bool t = true;

        bool[][] board = new bool[][]
        {
            new bool[] { f, f, f, f },
            new bool[] { t, t, f, t },
            new bool[] { f, f, f, f },
            new bool[] { f, f, f, f },
        };

        bool[][][] boards = new bool[][][]
        {
            board,
            board,
            new bool[][] { new bool[] { f } },
            new bool[][] { new bool[] { f, t }, new bool[] { t, f } },
            board,
        };
        int[][] starts = new int[][]
        {
            new int[] { 3, 0 }, new int[] { 0, 0 }, new int[] { 0, 0 }, new int[] { 0, 0 }, new int[] { 3, 0 },
        };
        int[][] ends = new int[][]
        {
            new int[] { 0, 0 }, new int[] { 0, 0 }, new int[] { 0, 0 }, new int[] { 1, 1 }, new int[] { 0, 3 },
        };
        int?[] expecteds = new int?[] { 7, 0, 0, null, 6 };
        string[] notes =
        {
            "", "  start == end", "  single tile", "  fully blocked, no path exists",
            "  detour around the row-1 wall, then along row 0",
        };

        int number = 0;
        for (int i = 0; i < boards.Length; i++)
        {
            number++;
            int? result = ShortestPathGrid.ShortestPath(boards[i], starts[i], ends[i]);
            bool ok = result == expecteds[i];
            Check(number, ok, "start=" + Show(starts[i]) + ", end=" + Show(ends[i]) + " | Expected: "
                + Show(expecteds[i]) + ", Got: " + Show(result) + notes[i]);
        }

        // Extras for the validation paths the Python code also has.
        number++;
        Check(number, ShortestPathGrid.ShortestPath(new bool[0][], new int[] { 0, 0 }, new int[] { 0, 0 }) == null
                && ShortestPathGrid.ShortestPath(board, new int[] { -1, 0 }, new int[] { 0, 0 }) == null
                && ShortestPathGrid.ShortestPath(board, new int[] { 0, 0 }, new int[] { 4, 0 }) == null
                && ShortestPathGrid.ShortestPath(board, new int[] { 1, 0 }, new int[] { 0, 0 }) == null
                && ShortestPathGrid.ShortestPath(board, new int[] { 0, 0 }, new int[] { 1, 1 }) == null,
            "empty board, out-of-bounds coordinates and wall start/end all give null");

        number++;
        bool[][] open = new bool[500][];
        for (int i = 0; i < open.Length; i++)
        {
            open[i] = new bool[500];
        }
        int? far = ShortestPathGrid.ShortestPath(open, new int[] { 0, 0 }, new int[] { 499, 499 });
        Check(number, far == 998, "a 500 x 500 open board needs 998 steps corner to corner | Got: " + Show(far));

        return failures > 0 ? 1 : 0;
    }
}
