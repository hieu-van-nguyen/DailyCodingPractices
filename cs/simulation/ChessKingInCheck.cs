/*
 * This problem was asked by Oracle.
 *
 * You are presented with an 8 by 8 matrix representing the positions of
 * pieces on a chess board. The only pieces on the board are the black king
 * and various white pieces. Given this matrix, determine whether the king is
 * in check.
 *
 * For details on how each piece moves, see here.
 *
 * For example, given the following matrix:
 *
 * ...K....
 * ........
 * .B......
 * ......P.
 * .......R
 * ..N.....
 * ........
 * .....Q..
 *
 * You should return True, since the bishop is attacking the king diagonally
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_simulation_ChessKingInCheck;

public static class ChessKingInCheck
{
    private static readonly int[][] KnightJumps =
    {
        new[] { -2, -1 }, new[] { -2, 1 }, new[] { -1, -2 }, new[] { -1, 2 },
        new[] { 1, -2 }, new[] { 1, 2 }, new[] { 2, -1 }, new[] { 2, 1 },
    };
    private static readonly int[][] Straight = { new[] { -1, 0 }, new[] { 1, 0 }, new[] { 0, -1 }, new[] { 0, 1 } };
    private static readonly int[][] Diagonal = { new[] { -1, -1 }, new[] { -1, 1 }, new[] { 1, -1 }, new[] { 1, 1 } };

    private static bool Inside(int r, int c)
    {
        return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    private static char[][] ToGrid(string[] board)
    {
        char[][] grid = new char[board.Length][];
        for (int i = 0; i < board.Length; i++)
        {
            grid[i] = board[i].ToCharArray();
        }
        return grid;
    }

    /// <summary>Same as IsInCheck(char[][]) for a board given as 8 strings of 8 characters.</summary>
    public static bool IsInCheck(string[] board)
    {
        return IsInCheck(ToGrid(board));
    }

    /// <summary>
    /// Look outwards from the black king instead of from every white piece. If a piece attacks the king, the king
    /// can "see" that piece along the same line or jump, so check:
    /// - the four straight directions: the first piece met must be a rook or queen;
    /// - the four diagonals: the first piece met must be a bishop or queen;
    /// - the eight knight jumps: a white knight on any of those squares;
    /// - the two squares a white pawn would attack from.
    /// Pieces block each other, so only the FIRST piece in a sliding direction counts.
    ///
    /// Board: 8 rows of 8 characters; '.' is empty, 'K' is the black king, and white pieces are 'P' pawn,
    /// 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on this board.) Row 0 is the top, the
    /// side the black pieces start on, so White's pawns advance towards row 0 and capture diagonally forward: a
    /// white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the king from the
    /// square diagonally BELOW it, not from above.
    ///
    /// Throws ArgumentException unless the board is 8 x 8 with exactly one king.
    ///
    /// Time Complexity: O(1) (a fixed 8 x 8 board)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsInCheck(char[][] board)
    {
        ValidateShape(board);
        int kingRow = -1;
        int kingCol = -1;
        int kings = 0;
        for (int r = 0; r < 8; r++)
        {
            for (int c = 0; c < 8; c++)
            {
                if (board[r][c] == 'K')
                {
                    kings++;
                    kingRow = r;
                    kingCol = c;
                }
            }
        }
        if (kings != 1)
        {
            throw new ArgumentException("board must contain exactly one king");
        }

        foreach (int[] d in Straight)
        {
            char piece = FirstPiece(board, kingRow, kingCol, d[0], d[1]);
            if (piece == 'R' || piece == 'Q')
            {
                return true;
            }
        }
        foreach (int[] d in Diagonal)
        {
            char piece = FirstPiece(board, kingRow, kingCol, d[0], d[1]);
            if (piece == 'B' || piece == 'Q')
            {
                return true;
            }
        }
        foreach (int[] d in KnightJumps)
        {
            int r = kingRow + d[0];
            int c = kingCol + d[1];
            if (Inside(r, c) && board[r][c] == 'N')
            {
                return true;
            }
        }
        for (int dCol = -1; dCol <= 1; dCol += 2)
        {
            int r = kingRow + 1;                       // a white pawn below the king attacks upwards
            int c = kingCol + dCol;
            if (Inside(r, c) && board[r][c] == 'P')
            {
                return true;
            }
        }
        return false;
    }

    private static void ValidateShape(char[][] board)
    {
        if (board.Length != 8)
        {
            throw new ArgumentException("board must be 8 x 8");
        }
        foreach (char[] row in board)
        {
            if (row.Length != 8)
            {
                throw new ArgumentException("board must be 8 x 8");
            }
        }
    }

    /// <summary>First non-empty cell met walking from the king in the given direction, or '.' if there is none.</summary>
    private static char FirstPiece(char[][] board, int kingRow, int kingCol, int dRow, int dCol)
    {
        int r = kingRow + dRow;
        int c = kingCol + dCol;
        while (Inside(r, c))
        {
            if (board[r][c] != '.')
            {
                return board[r][c];
            }
            r += dRow;
            c += dCol;
        }
        return '.';
    }

    /// <summary>
    /// Independent oracle: project attacks FROM every white piece (the opposite direction to IsInCheck) and return
    /// the set of attacked squares, each encoded as row * 8 + column.
    /// </summary>
    public static HashSet<int> AttackedSquares(string[] board)
    {
        char[][] grid = ToGrid(board);
        HashSet<int> attacked = new HashSet<int>();
        for (int r = 0; r < 8; r++)
        {
            for (int c = 0; c < 8; c++)
            {
                switch (grid[r][c])
                {
                    case 'R':
                        Slide(grid, attacked, r, c, Straight);
                        break;
                    case 'B':
                        Slide(grid, attacked, r, c, Diagonal);
                        break;
                    case 'Q':
                        Slide(grid, attacked, r, c, Straight);
                        Slide(grid, attacked, r, c, Diagonal);
                        break;
                    case 'N':
                        foreach (int[] d in KnightJumps)
                        {
                            if (Inside(r + d[0], c + d[1]))
                            {
                                attacked.Add((r + d[0]) * 8 + c + d[1]);
                            }
                        }
                        break;
                    case 'P':
                        for (int dc = -1; dc <= 1; dc += 2)
                        {
                            if (r - 1 >= 0 && Inside(r - 1, c + dc))
                            {
                                attacked.Add((r - 1) * 8 + c + dc);
                            }
                        }
                        break;
                    default:
                        break;
                }
            }
        }
        return attacked;
    }

    private static void Slide(char[][] board, HashSet<int> attacked, int r, int c, int[][] directions)
    {
        foreach (int[] d in directions)
        {
            int rr = r + d[0];
            int cc = c + d[1];
            while (Inside(rr, cc))
            {
                attacked.Add(rr * 8 + cc);
                if (board[rr][cc] != '.')
                {
                    break;
                }
                rr += d[0];
                cc += d[1];
            }
        }
    }

    public static bool InCheckByProjection(string[] board)
    {
        for (int r = 0; r < 8; r++)
        {
            for (int c = 0; c < 8; c++)
            {
                if (board[r][c] == 'K')
                {
                    return AttackedSquares(board).Contains(r * 8 + c);
                }
            }
        }
        throw new InvalidOperationException("no king on the board");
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

    /// <summary>Java-style boolean text.</summary>
    private static string Jb(bool value)
    {
        return value ? "true" : "false";
    }

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, rnd.nextInt(i)).</summary>
    private static void ShuffleList(List<int> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            (list[i - 1], list[j]) = (list[j], list[i - 1]);
        }
    }

    /// <summary>MakeBoard("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit.</summary>
    private static string[] MakeBoard(string placements)
    {
        char[][] grid = new char[8][];
        for (int r = 0; r < 8; r++)
        {
            grid[r] = new char[8];
            Array.Fill(grid[r], '.');
        }
        foreach (string token in placements.Trim().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
        {
            if (token.Length > 0)
            {
                grid[token[1] - '0'][token[2] - '0'] = token[0];
            }
        }
        string[] board = new string[8];
        for (int r = 0; r < 8; r++)
        {
            board[r] = new string(grid[r]);
        }
        return board;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] promptBoard =
        {
            "...K....",
            "........",
            ".B......",
            "......P.",
            ".......R",
            "..N.....",
            "........",
            ".....Q..",
        };
        Check(1, ChessKingInCheck.IsInCheck(promptBoard), "prompt example: the bishop attacks along the diagonal | Expected: true");

        string[] withoutBishop = new string[8];
        for (int r = 0; r < 8; r++)
        {
            withoutBishop[r] = promptBoard[r].Replace('B', '.');
        }
        Check(2, !ChessKingInCheck.IsInCheck(withoutBishop), "the same board with the bishop removed is not check | Expected: false");

        var cases = new (string Name, string[] Board, bool Expected)[]
        {
            ("rook on the same file", MakeBoard("K44 R04"), true),
            ("rook on the same rank", MakeBoard("K44 R40"), true),
            ("rook blocked by a pawn", MakeBoard("K44 R40 P42"), false),
            ("queen on a diagonal", MakeBoard("K44 Q77"), true),
            ("queen blocked by a knight", MakeBoard("K44 Q77 N55"), false),
            ("bishop on a file does not attack", MakeBoard("K44 B04"), false),
            ("rook on a diagonal does not attack", MakeBoard("K44 R22"), false),
            ("knight jump", MakeBoard("K44 N23"), true),
            ("knight one square off", MakeBoard("K44 N22"), false),
            ("pawn below-left attacks", MakeBoard("K33 P42"), true),
            ("pawn below-right attacks", MakeBoard("K33 P44"), true),
            ("pawn above does not attack (it moves up the board)", MakeBoard("K33 P22"), false),
            ("pawn directly below does not attack", MakeBoard("K33 P43"), false),
            ("king in a corner, queen far away on the file", MakeBoard("K00 Q70"), true),
            ("only a king", MakeBoard("K00"), false),
            ("second piece behind a blocker does not count", MakeBoard("K44 N46 R47"), false),
        };
        int number = 2;
        foreach (var testCase in cases)
        {
            number++;
            bool caseResult = ChessKingInCheck.IsInCheck(testCase.Board);
            bool caseExpected = testCase.Expected;
            Check(number, caseResult == caseExpected,
                testCase.Name + " | Expected: " + Jb(caseExpected) + ", Got: " + Jb(caseResult));
        }

        List<string> notRejected = new List<string>();
        string[] shortBoard = new string[7];
        Array.Fill(shortBoard, "........");
        string[] badNames = { "no king", "two kings", "short board" };
        string[][] badBoards = { MakeBoard("R00"), MakeBoard("K00 K77"), shortBoard };
        for (int i = 0; i < badBoards.Length; i++)
        {
            try
            {
                ChessKingInCheck.IsInCheck(badBoards[i]);
                notRejected.Add(badNames[i]);
            }
            catch (ArgumentException)
            {
                // rejected as required
            }
        }
        number++;
        Check(number, notRejected.Count == 0, "malformed boards raise ArgumentException | Not rejected: " + Fmt(notRejected));

        number++;
        JavaRandom rng = new JavaRandom(95);
        List<string[]> bad = new List<string[]>();
        int checks = 0;
        int safe = 0;
        for (int round = 0; round < 3000; round++)
        {
            char[][] grid = new char[8][];
            for (int r = 0; r < 8; r++)
            {
                grid[r] = new char[8];
                Array.Fill(grid[r], '.');
            }
            List<int> squares = new List<int>();
            for (int s = 0; s < 64; s++)
            {
                squares.Add(s);
            }
            ShuffleList(squares, rng);
            int count = 2 + rng.NextInt(7);                       // 2..8 pieces
            grid[squares[0] / 8][squares[0] % 8] = 'K';
            for (int s = 1; s < count; s++)
            {
                grid[squares[s] / 8][squares[s] % 8] = "PNBRQ"[rng.NextInt(5)];
            }
            string[] board = new string[8];
            for (int r = 0; r < 8; r++)
            {
                board[r] = new string(grid[r]);
            }
            bool result = ChessKingInCheck.IsInCheck(board);
            if (result)
            {
                checks++;
            }
            else
            {
                safe++;
            }
            if (result != ChessKingInCheck.InCheckByProjection(board))
            {
                bad.Add(board);
            }
        }
        bool ok = bad.Count == 0 && checks > 300 && safe > 300;
        string badText = bad.Count == 0 ? "[]" : Fmt(bad[0]);
        Check(number, ok, "3000 seeded random boards: looking out from the king equals projecting every piece's attacks ("
            + checks + " check, " + safe + " not) | Bad: " + badText);

        return failures > 0 ? 1 : 0;
    }
}
