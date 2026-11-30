/*
 * This problem was asked by Dropbox.
 *
 * Conway's Game of Life takes place on an infinite two-dimensional board of
 * square cells. Each cell is either dead or alive, and at each tick, the
 * following rules apply:
 *
 * Any live cell with less than two live neighbours dies.
 * Any live cell with two or three live neighbours remains living.
 * Any live cell with more than three live neighbours dies.
 * Any dead cell with exactly three live neighbours becomes a live cell.
 * A cell neighbours another cell if it is horizontally, vertically, or
 * diagonally adjacent.
 *
 * Implement Conway's Game of Life. It should be able to be initialized with
 * a starting list of live cell coordinates and the number of steps it
 * should run for. Once initialized, it should print out the board state at
 * each step. Since it's an infinite board, print out only the relevant
 * coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
 * live cell.
 *
 * You can represent a live cell with an asterisk (*) and a dead cell with a
 * dot (.).
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_simulation_GameOfLife;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

public static class GameOfLife
{
    /// <summary>A cell coordinate (row, column). Coordinates must stay well inside the int range (no overflow handling).</summary>
    public record Cell(int Row, int Col);

    private static readonly int[][] NeighborOffsets = new int[][]
    {
        new int[] { -1, -1 }, new int[] { -1, 0 }, new int[] { -1, 1 },
        new int[] { 0, -1 }, new int[] { 0, 1 },
        new int[] { 1, -1 }, new int[] { 1, 0 }, new int[] { 1, 1 },
    };

    /// <summary>
    /// Sparse representation: only live cells are tracked, so the "infinite" board costs nothing when mostly dead.
    /// Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a dead cell
    /// that ends up alive next tick will show up here even though it was never itself alive this tick.
    ///
    /// Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
    /// Space Complexity: O(L)
    /// </summary>
    public static HashSet<Cell> Step(HashSet<Cell> liveCells)
    {
        Dictionary<Cell, int> neighborCounts = new Dictionary<Cell, int>();
        foreach (Cell cell in liveCells)
        {
            foreach (int[] offset in NeighborOffsets)
            {
                Cell neighbor = new Cell(cell.Row + offset[0], cell.Col + offset[1]);
                neighborCounts[neighbor] = neighborCounts.GetValueOrDefault(neighbor, 0) + 1;
            }
        }

        HashSet<Cell> nextLive = new HashSet<Cell>();
        foreach (KeyValuePair<Cell, int> entry in neighborCounts)
        {
            int count = entry.Value;
            if (count == 3 || (count == 2 && liveCells.Contains(entry.Key)))
            {
                nextLive.Add(entry.Key);
            }
        }
        return nextLive;
    }

    /// <summary>
    /// Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
    /// renders as an empty list of lines.
    /// </summary>
    public static List<string> Render(HashSet<Cell> liveCells)
    {
        if (liveCells.Count == 0)
        {
            return new List<string>();
        }

        int minR = int.MaxValue;
        int maxR = int.MinValue;
        int minC = int.MaxValue;
        int maxC = int.MinValue;
        foreach (Cell cell in liveCells)
        {
            minR = Math.Min(minR, cell.Row);
            maxR = Math.Max(maxR, cell.Row);
            minC = Math.Min(minC, cell.Col);
            maxC = Math.Max(maxC, cell.Col);
        }

        List<string> lines = new List<string>();
        for (int r = minR; r <= maxR; r++)
        {
            StringBuilder line = new StringBuilder();
            for (int c = minC; c <= maxC; c++)
            {
                line.Append(liveCells.Contains(new Cell(r, c)) ? '*' : '.');
            }
            lines.Add(line.ToString());
        }
        return lines;
    }

    /// <summary>
    /// Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
    /// <c>steps</c> ticks later. A non-positive <c>steps</c> yields just the initial render.
    /// </summary>
    public static List<List<string>> Simulate(IEnumerable<Cell> initialLiveCells, int steps)
    {
        HashSet<Cell> liveCells = new HashSet<Cell>(initialLiveCells);
        List<List<string>> boards = new List<List<string>>();
        boards.Add(Render(liveCells));

        for (int i = 0; i < steps; i++)
        {
            liveCells = Step(liveCells);
            boards.Add(Render(liveCells));
        }
        return boards;
    }

    /// <summary>Prints every board of <see cref="Simulate"/>, separated by a blank line, as the prompt asks.</summary>
    public static void PrintSimulation(IEnumerable<Cell> initialLiveCells, int steps)
    {
        foreach (List<string> board in Simulate(initialLiveCells, steps))
        {
            foreach (string line in board)
            {
                Console.WriteLine(line);
            }
            Console.WriteLine();
        }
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

    /// <summary>Java's List.toString(): [a, b, c].</summary>
    private static string Fmt(IEnumerable<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static bool[][] NewGrid(int n)
    {
        bool[][] grid = new bool[n][];
        for (int i = 0; i < n; i++)
        {
            grid[i] = new bool[n];
        }
        return grid;
    }

    /// <summary>Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested).</summary>
    private static HashSet<GameOfLife.Cell> DenseSteps(HashSet<GameOfLife.Cell> start, int steps, int pad, int size)
    {
        bool[][] grid = NewGrid(size + 2 * pad);
        foreach (GameOfLife.Cell cell in start)
        {
            grid[cell.Row + pad][cell.Col + pad] = true;
        }
        int n = grid.Length;
        for (int s = 0; s < steps; s++)
        {
            bool[][] next = NewGrid(n);
            for (int r = 0; r < n; r++)
            {
                for (int c = 0; c < n; c++)
                {
                    int count = 0;
                    for (int dr = -1; dr <= 1; dr++)
                    {
                        for (int dc = -1; dc <= 1; dc++)
                        {
                            int rr = r + dr;
                            int cc = c + dc;
                            if ((dr != 0 || dc != 0) && rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc])
                            {
                                count++;
                            }
                        }
                    }
                    next[r][c] = count == 3 || (count == 2 && grid[r][c]);
                }
            }
            grid = next;
        }
        HashSet<GameOfLife.Cell> result = new HashSet<GameOfLife.Cell>();
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                if (grid[r][c])
                {
                    result.Add(new GameOfLife.Cell(r - pad, c - pad));
                }
            }
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
        List<GameOfLife.Cell> blinker = new List<GameOfLife.Cell>
        {
            new GameOfLife.Cell(0, 0), new GameOfLife.Cell(0, 1), new GameOfLife.Cell(0, 2),
        };
        List<List<string>> boards = GameOfLife.Simulate(blinker, 2);

        List<string> expectedTick0 = new List<string> { "***" };
        // Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
        // which renders as a single-column 3-row board.
        List<string> expectedTick1 = new List<string> { "*", "*", "*" };
        List<string> expectedTick2 = new List<string> { "***" };  // back to horizontal (period-2 oscillator)

        Check(1, boards[0].SequenceEqual(expectedTick0), "Tick 0: " + Fmt(boards[0]));
        Check(2, boards[1].SequenceEqual(expectedTick1), "Tick 1: " + Fmt(boards[1]));
        Check(3, boards[2].SequenceEqual(expectedTick2), "Tick 2: " + Fmt(boards[2]));

        // Single live cell dies out completely within one tick.
        List<List<string>> deadBoards = GameOfLife.Simulate(new List<GameOfLife.Cell> { new GameOfLife.Cell(5, 5) }, 1);
        Check(4, deadBoards[0].SequenceEqual(new List<string> { "*" }), "Tick 0: " + Fmt(deadBoards[0]));
        Check(5, deadBoards[1].Count == 0, "Tick 1 (died out): " + Fmt(deadBoards[1]));

        // Empty starting board stays empty.
        List<List<string>> emptyBoards = GameOfLife.Simulate(new List<GameOfLife.Cell>(), 1);
        Check(6, emptyBoards[0].Count == 0 && emptyBoards[1].Count == 0, "Empty board stays empty");

        // Extra (Java): a 2x2 block is a still life.
        HashSet<GameOfLife.Cell> block = new HashSet<GameOfLife.Cell>
        {
            new GameOfLife.Cell(0, 0), new GameOfLife.Cell(0, 1), new GameOfLife.Cell(1, 0), new GameOfLife.Cell(1, 1),
        };
        Check(7, GameOfLife.Step(block).SetEquals(block), "a 2x2 block is a still life");

        // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
        HashSet<GameOfLife.Cell> glider = new HashSet<GameOfLife.Cell>
        {
            new GameOfLife.Cell(-3, -2), new GameOfLife.Cell(-2, -1), new GameOfLife.Cell(-1, -3),
            new GameOfLife.Cell(-1, -2), new GameOfLife.Cell(-1, -1),
        };
        HashSet<GameOfLife.Cell> moved = glider;
        for (int i = 0; i < 4; i++)
        {
            moved = GameOfLife.Step(moved);
        }
        HashSet<GameOfLife.Cell> expectedGlider = new HashSet<GameOfLife.Cell>();
        foreach (GameOfLife.Cell gliderCell in glider)
        {
            expectedGlider.Add(new GameOfLife.Cell(gliderCell.Row + 1, gliderCell.Col + 1));
        }
        Check(8, moved.SetEquals(expectedGlider), "a glider translates by (1, 1) after 4 ticks (negative coordinates work)");

        // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
        JavaRandom rng = new JavaRandom(77);
        int bad = 0;
        for (int round = 0; round < 200; round++)
        {
            HashSet<GameOfLife.Cell> start = new HashSet<GameOfLife.Cell>();
            for (int r = 0; r < 8; r++)
            {
                for (int c = 0; c < 8; c++)
                {
                    if (rng.NextDouble() < 0.4)
                    {
                        start.Add(new GameOfLife.Cell(r, c));
                    }
                }
            }
            HashSet<GameOfLife.Cell> sparse = start;
            for (int i = 0; i < 5; i++)
            {
                sparse = GameOfLife.Step(sparse);
            }
            if (!sparse.SetEquals(DenseSteps(start, 5, 8, 8)))
            {
                bad++;
            }
        }
        Check(9, bad == 0, "200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: " + bad);

        // Extra (Java): the render covers exactly the bounding box of the live cells.
        List<string> lShape = GameOfLife.Render(new HashSet<GameOfLife.Cell>
        {
            new GameOfLife.Cell(2, 3), new GameOfLife.Cell(4, 3), new GameOfLife.Cell(4, 5),
        });
        Check(10, lShape.SequenceEqual(new List<string> { "*..", "...", "*.*" }), "render shows only the bounding box | Got: " + Fmt(lShape));

        return failures > 0 ? 1 : 0;
    }
}
