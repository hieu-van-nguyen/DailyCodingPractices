/*
 * The Tower of Hanoi is a puzzle game with three rods and n disks, each a
 * different size.
 *
 * All the disks start off on the first rod in a stack. They are ordered by
 * size, with the largest disk on the bottom and the smallest one at the
 * top.
 *
 * The goal of this puzzle is to move all the disks from the first rod to
 * the last rod while following these rules:
 *
 * - You can only move one disk at a time.
 * - A move consists of taking the uppermost disk from one of the stacks
 *   and placing it on top of another stack.
 * - You cannot place a larger disk on top of a smaller disk.
 *
 * Write a function that prints out all the steps necessary to complete the
 * Tower of Hanoi. You should assume that the rods are numbered, with the
 * first rod being 1, the second (auxiliary) rod being 2, and the last
 * (goal) rod being 3.
 *
 * For example, with n = 3, we can do this in 7 moves:
 *
 * Move 1 to 3
 * Move 1 to 2
 * Move 3 to 2
 * Move 1 to 3
 * Move 2 to 1
 * Move 2 to 3
 * Move 1 to 3
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

namespace Dcp_divide_and_conquer_TowerOfHanoi;

public static class TowerOfHanoi
{
    /// <summary>Moves n disks from rod 1 to rod 3 using rod 2 as the auxiliary rod; each move is {fromRod, toRod}.</summary>
    public static List<int[]> HanoiMoves(int n)
    {
        return HanoiMoves(n, 1, 2, 3);
    }

    /// <summary>
    /// Divide and conquer: to move n disks from source to target, first move the top n - 1 disks out of the way
    /// onto the auxiliary rod, move the largest disk straight to the target, then move the n - 1 disks from the
    /// auxiliary rod onto the target. Each level makes two recursive calls, so the total is 2^n - 1 moves, which
    /// is the proven minimum.
    /// <para>Returns the moves as {fromRod, toRod} pairs. Throws <see cref="ArgumentException"/> if n is negative.
    /// The move list holds 2^n - 1 entries, so n is limited by memory (n up to about 25 is comfortable).</para>
    /// <para>Time Complexity: O(2^n)</para>
    /// <para>Space Complexity: O(n) recursion depth (plus the output)</para>
    /// </summary>
    public static List<int[]> HanoiMoves(int n, int source, int auxiliary, int target)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        List<int[]> moves = new List<int[]>();
        Collect(n, source, auxiliary, target, moves);
        return moves;
    }

    private static void Collect(int n, int source, int auxiliary, int target, List<int[]> moves)
    {
        if (n == 0)
        {
            return;
        }
        Collect(n - 1, source, target, auxiliary, moves);
        moves.Add(new int[] { source, target });
        Collect(n - 1, auxiliary, source, target, moves);
    }

    /// <summary>Prints one line "Move X to Y" per step to standard output.</summary>
    public static void PrintHanoi(int n)
    {
        foreach (int[] move in HanoiMoves(n))
        {
            Console.WriteLine("Move " + move[0] + " to " + move[1]);
        }
    }

    /// <summary>
    /// Independent check: replay the moves on real stacks (rods 1..3, disks 1..n with the largest at the bottom)
    /// and verify every rule, ending with all disks on rod 3.
    /// </summary>
    public static bool IsValidSolution(int n, List<int[]> moves)
    {
        Stack<int>[] rods = new Stack<int>[4];
        for (int r = 1; r <= 3; r++)
        {
            rods[r] = new Stack<int>();
        }
        for (int initialDisk = n; initialDisk >= 1; initialDisk--)
        {
            rods[1].Push(initialDisk);
        }
        foreach (int[] move in moves)
        {
            Stack<int> fromRod = rods[move[0]];
            Stack<int> toRod = rods[move[1]];
            if (fromRod.Count == 0)
            {
                return false;
            }
            int movedDisk = fromRod.Peek();
            if (toRod.Count > 0 && toRod.Peek() < movedDisk)
            {
                return false;
            }
            toRod.Push(fromRod.Pop());
        }
        if (rods[1].Count != 0 || rods[2].Count != 0 || rods[3].Count != n)
        {
            return false;
        }
        int expectedTop = 1;
        foreach (int finalDisk in rods[3])          // iteration goes from the top of the stack downwards
        {
            if (finalDisk != expectedTop++)
            {
                return false;
            }
        }
        return true;
    }

    internal static string Show(List<int[]> moves)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < moves.Count; i++)
        {
            sb.Append(i > 0 ? ", " : "").Append('(').Append(moves[i][0]).Append(", ").Append(moves[i][1]).Append(')');
        }
        return sb.Append(']').ToString();
    }

    internal static bool SameMoves(List<int[]> actual, int[][] expected)
    {
        if (actual.Count != expected.Length)
        {
            return false;
        }
        for (int i = 0; i < expected.Length; i++)
        {
            if (actual[i][0] != expected[i][0] || actual[i][1] != expected[i][1])
            {
                return false;
            }
        }
        return true;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] expected3 =
        {
            new[] { 1, 3 }, new[] { 1, 2 }, new[] { 3, 2 }, new[] { 1, 3 }, new[] { 2, 1 }, new[] { 2, 3 }, new[] { 1, 3 },
        };
        List<int[]> result = TowerOfHanoi.HanoiMoves(3);
        Check(1, TowerOfHanoi.SameMoves(result, expected3), $"n=3 matches the prompt | Got: {TowerOfHanoi.Show(result)}");

        result = TowerOfHanoi.HanoiMoves(1);
        Check(2, TowerOfHanoi.SameMoves(result, new int[][] { new[] { 1, 3 } }),
            $"n=1 | Expected: [(1, 3)], Got: {TowerOfHanoi.Show(result)}");

        result = TowerOfHanoi.HanoiMoves(0);
        Check(3, result.Count == 0, $"n=0 | Expected: [], Got: {TowerOfHanoi.Show(result)}");

        int count = TowerOfHanoi.HanoiMoves(10).Count;
        Check(4, count == 1023, $"n=10 needs 2^10 - 1 moves | Expected: 1023, Got: {count}");

        TextWriter originalOut = Console.Out;
        StringWriter captured = new StringWriter();
        Console.SetOut(captured);
        try
        {
            TowerOfHanoi.PrintHanoi(3);
        }
        finally
        {
            Console.SetOut(originalOut);
        }
        string printed = captured.ToString().Replace("\r\n", "\n");
        string expectedText = "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n";
        string printedEscaped = printed.Replace("\n", "\\n");
        Check(5, printed == expectedText, $"printed output matches the prompt | Got: {printedEscaped}");

        bool valid = TowerOfHanoi.IsValidSolution(5, TowerOfHanoi.HanoiMoves(5));
        Check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3");

        bool countsOk = true;
        for (int size = 1; size < 9; size++)
        {
            countsOk &= TowerOfHanoi.HanoiMoves(size).Count == (1 << size) - 1;
        }
        Check(7, countsOk, "move count is 2^n - 1 for n = 1..8");

        bool threw = false;
        try
        {
            TowerOfHanoi.HanoiMoves(-1);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(8, threw, "n=-1 raises ArgumentException");

        // The rods can be renamed; the replay oracle also rejects a corrupted solution.
        List<int[]> renamed = TowerOfHanoi.HanoiMoves(2, 3, 2, 1);
        bool renamedOk = TowerOfHanoi.SameMoves(renamed, new int[][] { new[] { 3, 2 }, new[] { 3, 1 }, new[] { 2, 1 } });
        List<int[]> broken = TowerOfHanoi.HanoiMoves(3);
        int[] first = broken[0];
        broken[0] = new int[] { first[1], first[0] };     // moves from the empty rod 3
        Check(9, renamedOk && !TowerOfHanoi.IsValidSolution(3, broken) && !TowerOfHanoi.IsValidSolution(3, TowerOfHanoi.HanoiMoves(2)),
            "custom rod numbering works and the replay check rejects corrupted or incomplete solutions");

        return failures > 0 ? 1 : 0;
    }
}
