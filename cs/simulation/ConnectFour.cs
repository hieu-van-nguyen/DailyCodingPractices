/*
 * This problem was asked by Salesforce.
 *
 * Connect 4 is a game where opponents take turns dropping red or black
 * discs into a 7 x 6 vertically suspended grid. The game ends either when
 * one player creates a line of four consecutive discs of their color
 * (horizontally, vertically, or diagonally), or when there are no more
 * spots left in the grid.
 *
 * Design and implement Connect 4
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_simulation_ConnectFour;

/// <summary>
/// A 7-column, 6-row game. Red moves first and the players alternate.
///
/// State: grid[row][column], where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
/// column is filled upward), the player to move, the winner (null until someone connects four), and a move counter.
/// Drop(int) is the only way to change the game.
///
/// A new disc can only complete a line that passes through it, so after each drop only the four lines through that
/// one cell are examined (counting the connected run in both directions), which keeps every move O(1) instead of
/// rescanning the whole board.
/// </summary>
public class ConnectFour
{
    public const char Red = 'R';
    public const char Black = 'B';
    public const char Empty = '.';

    /// <summary>Raised when a move is attempted after the game has ended.</summary>
    public class GameOver : InvalidOperationException
    {
        public GameOver(string message) : base(message)
        {
        }
    }

    public const int Rows = 6;
    public const int Columns = 7;
    public const int ToWin = 4;

    private readonly char[][] grid = new char[Rows][];
    private char currentPlayer = Red;
    private char? winner = null;
    private int movesPlayed = 0;
    private readonly int[] columnHeights = new int[Columns];

    public ConnectFour()
    {
        for (int r = 0; r < Rows; r++)
        {
            grid[r] = new char[Columns];
            Array.Fill(grid[r], Empty);
        }
    }

    /// <summary>A copy of the grid, indexed [row][column] with row 0 at the bottom.</summary>
    public char[][] Grid()
    {
        char[][] copy = new char[Rows][];
        for (int r = 0; r < Rows; r++)
        {
            copy[r] = (char[])grid[r].Clone();
        }
        return copy;
    }

    public char CurrentPlayer()
    {
        return currentPlayer;
    }

    /// <summary>The winner, or null until someone connects four.</summary>
    public char? Winner()
    {
        return winner;
    }

    public int MovesPlayed()
    {
        return movesPlayed;
    }

    public bool IsDraw()
    {
        return winner == null && movesPlayed == Rows * Columns;
    }

    public bool IsOver()
    {
        return winner != null || IsDraw();
    }

    /// <summary>Columns that can still take a disc (none once the game is over).</summary>
    public List<int> ValidColumns()
    {
        List<int> columns = new List<int>();
        if (IsOver())
        {
            return columns;
        }
        for (int c = 0; c < Columns; c++)
        {
            if (columnHeights[c] < Rows)
            {
                columns.Add(c);
            }
        }
        return columns;
    }

    /// <summary>
    /// Drops the current player's disc into column and returns the row it landed on. Throws
    /// GameOver after the end, and ArgumentException for a column outside 0..6 or one that
    /// is already full (the player keeps the turn after an invalid move).
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public int Drop(int column)
    {
        if (IsOver())
        {
            throw new GameOver("the game is already over");
        }
        if (column < 0 || column >= Columns)
        {
            throw new ArgumentException("column must be between 0 and " + (Columns - 1));
        }
        int row = columnHeights[column];
        if (row >= Rows)
        {
            throw new ArgumentException("column " + column + " is full");
        }

        char player = currentPlayer;
        grid[row][column] = player;
        columnHeights[column]++;
        movesPlayed++;

        if (ConnectsFour(row, column, player))
        {
            winner = player;
        }
        else
        {
            currentPlayer = player == Red ? Black : Red;
        }
        return row;
    }

    private bool ConnectsFour(int row, int column, char player)
    {
        int[][] lines = { new[] { 0, 1 }, new[] { 1, 0 }, new[] { 1, 1 }, new[] { 1, -1 } };
        foreach (int[] line in lines)
        {
            int run = 1;
            for (int direction = 1; direction >= -1; direction -= 2)
            {
                int r = row + line[0] * direction;
                int c = column + line[1] * direction;
                while (r >= 0 && r < Rows && c >= 0 && c < Columns && grid[r][c] == player)
                {
                    run++;
                    r += line[0] * direction;
                    c += line[1] * direction;
                }
            }
            if (run >= ToWin)
            {
                return true;
            }
        }
        return false;
    }

    /// <summary>The board as text, top row first, with column numbers underneath.</summary>
    public string Render()
    {
        StringBuilder sb = new StringBuilder();
        for (int r = Rows - 1; r >= 0; r--)
        {
            sb.Append(new string(grid[r])).Append('\n');
        }
        for (int c = 0; c < Columns; c++)
        {
            sb.Append(c.ToString(CultureInfo.InvariantCulture));
        }
        return sb.ToString();
    }

    /// <summary>Independent oracle: look for four in a row anywhere on a finished grid.</summary>
    public static bool HasFourByScanning(char[][] cells, char player)
    {
        int rows = cells.Length;
        int columns = cells[0].Length;
        int[][] lines = { new[] { 0, 1 }, new[] { 1, 0 }, new[] { 1, 1 }, new[] { 1, -1 } };
        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < columns; c++)
            {
                foreach (int[] line in lines)
                {
                    bool all = true;
                    for (int k = 0; k < 4 && all; k++)
                    {
                        int rr = r + line[0] * k;
                        int cc = c + line[1] * k;
                        all = rr >= 0 && rr < rows && cc >= 0 && cc < columns && cells[rr][cc] == player;
                    }
                    if (all)
                    {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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

    /// <summary>Java-style rendering of a nullable char: the character or "null".</summary>
    private static string W(char? value)
    {
        return value.HasValue ? value.Value.ToString() : "null";
    }

    /// <summary>Java-style boolean text.</summary>
    private static string Jb(bool value)
    {
        return value ? "true" : "false";
    }

    private static ConnectFour Play(params int[] columns)
    {
        ConnectFour game = new ConnectFour();
        foreach (int column in columns)
        {
            game.Drop(column);
        }
        return game;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        ConnectFour game = Play(0, 1, 0, 1, 0, 1);
        bool ok = game.Winner() == null && game.CurrentPlayer() == ConnectFour.Red && game.MovesPlayed() == 6;
        Check(1, ok, "three each in two columns: no winner, Red to move | Got: winner=" + W(game.Winner()) + ", to move=" + game.CurrentPlayer());

        game = Play(0, 1, 0, 1, 0, 1, 0);
        ok = game.Winner() != null && game.Winner() == ConnectFour.Red && game.IsOver() && !game.IsDraw();
        Check(2, ok, "vertical four wins for Red on move 7 | Got: " + W(game.Winner()));

        game = Play(0, 0, 1, 1, 2, 2, 3);
        Check(3, game.Winner() != null && game.Winner() == ConnectFour.Red, "horizontal four along the bottom row | Got: " + W(game.Winner()));

        game = Play(0, 0, 1, 1, 3, 3, 2);
        Check(4, game.Winner() != null && game.Winner() == ConnectFour.Red, "the last disc fills the middle of a horizontal line | Got: " + W(game.Winner()));

        game = Play(0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3);
        Check(5, game.Winner() != null && game.Winner() == ConnectFour.Red && game.MovesPlayed() == 11, "rising diagonal (/) | Got: " + W(game.Winner()));

        game = Play(6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3);
        Check(6, game.Winner() != null && game.Winner() == ConnectFour.Red && game.MovesPlayed() == 11, "falling diagonal (\\) | Got: " + W(game.Winner()));

        // Black wins too: Red wastes moves while Black stacks column 1.
        game = Play(0, 1, 2, 1, 4, 1, 6, 1);
        Check(7, game.Winner() != null && game.Winner() == ConnectFour.Black, "Black can win | Got: " + W(game.Winner()));

        // A full draw, found once by a backtracking search and checked here by the engine.
        int[] drawMoves =
        {
            2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
            4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5,
        };
        game = Play(drawMoves);
        ok = game.IsDraw() && game.Winner() == null && game.MovesPlayed() == 42 && game.ValidColumns().Count == 0
            && !ConnectFour.HasFourByScanning(game.Grid(), ConnectFour.Red) && !ConnectFour.HasFourByScanning(game.Grid(), ConnectFour.Black);
        Check(8, ok, "a full board with no four is a draw | Got: draw=" + Jb(game.IsDraw()) + ", moves=" + game.MovesPlayed());

        game = new ConnectFour();
        int[] rows = { game.Drop(3), game.Drop(3), game.Drop(4) };
        char[][] cells = game.Grid();
        ok = rows.SequenceEqual(new int[] { 0, 1, 0 }) && cells[0][3] == ConnectFour.Red && cells[1][3] == ConnectFour.Black && cells[0][4] == ConnectFour.Red;
        Check(9, ok, "discs fall to the lowest free row | Got rows: " + Fmt(rows));

        game = new ConnectFour();
        for (int i = 0; i < 6; i++)
        {
            game.Drop(0);                       // alternating R/B: no four in column 0
        }
        List<string> results = new List<string>();
        foreach (int bad in new int[] { 0, 7, -1 })
        {
            try
            {
                game.Drop(bad);
                results.Add("no error");
            }
            catch (ArgumentException)
            {
                results.Add("ArgumentException");
            }
        }
        ok = results.SequenceEqual(new List<string> { "ArgumentException", "ArgumentException", "ArgumentException" })
            && game.CurrentPlayer() == ConnectFour.Red && game.MovesPlayed() == 6;
        Check(10, ok, "full or out-of-range columns raise ArgumentException and keep the turn | Got: " + Fmt(results));

        game = Play(0, 1, 0, 1, 0, 1, 0);
        try
        {
            game.Drop(2);
            Check(11, false, "move after the game ended | Expected: GameOver");
        }
        catch (ConnectFour.GameOver)
        {
            Check(11, true, "move after the game ended raises GameOver");
        }

        game = new ConnectFour();
        game.Drop(3);
        game.Drop(3);
        string[] topDown = game.Render().Split('\n');
        ok = topDown[topDown.Length - 2] == "...R..." && topDown[topDown.Length - 3] == "...B..."
            && topDown[topDown.Length - 1] == "0123456" && topDown.Length == 7;
        Check(12, ok, "render shows the bottom row last, above the column numbers");

        JavaRandom rng = new JavaRandom(41);
        int mismatches = 0;
        int wins = 0;
        int draws = 0;
        for (int g = 0; g < 300; g++)
        {
            game = new ConnectFour();
            while (!game.IsOver())
            {
                char mover = game.CurrentPlayer();
                List<int> valid = game.ValidColumns();
                game.Drop(valid[rng.NextInt(valid.Count)]);
                // The incremental winner check must agree with a full-board scan after every move.
                char other = mover == ConnectFour.Red ? ConnectFour.Black : ConnectFour.Red;
                bool moverWon = game.Winner() != null && game.Winner() == mover;
                if (moverWon != ConnectFour.HasFourByScanning(game.Grid(), mover) || ConnectFour.HasFourByScanning(game.Grid(), other))
                {
                    mismatches++;
                    break;
                }
            }
            if (game.Winner() != null)
            {
                wins++;
            }
            else
            {
                draws++;
            }
        }
        ok = mismatches == 0 && wins > 0;
        Check(13, ok, "300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {win="
            + wins + ", draw=" + draws + "}");

        return failures > 0 ? 1 : 0;
    }
}
