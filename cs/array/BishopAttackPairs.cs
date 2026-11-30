/*
 * This problem was asked by Google.
 *
 * On our special chessboard, two bishops attack each other if they share
 * the same diagonal. This includes bishops that have another bishop
 * located between them, i.e. bishops can attack through pieces.
 *
 * You are given N bishops, represented as (row, column) tuples on a M by
 * M chessboard. Write a function to count the number of pairs of bishops
 * that attack each other. The ordering of the pair doesn't matter: (1, 2)
 * is considered the same as (2, 1).
 *
 * For example, given M = 5 and the list of bishops:
 *
 * (0, 0)
 * (1, 2)
 * (2, 2)
 * (4, 0)
 *
 * The board would look like this:
 *
 * [b 0 0 0 0]
 * [0 0 b 0 0]
 * [0 0 b 0 0]
 * [0 0 0 0 0]
 * [b 0 0 0 0]
 *
 * You should return 2, since bishops 1 and 3 attack each other, as well as
 * bishops 3 and 4.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_BishopAttackPairs;

public static class BishopAttackPairs
{
    /// <summary>
    /// Counts the pairs of bishops that share a diagonal. Each bishop is a {row, col} array.
    ///
    /// Every square on one diagonal (top-left to bottom-right direction) shares the same value of
    /// (row - col); every square on the other diagonal direction shares the same value of (row + col).
    /// Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
    /// group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
    ///
    /// Time Complexity: O(n), where n is the number of bishops
    /// Space Complexity: O(n), for the diagonal group counts
    /// </summary>
    public static long CountAttackingPairs(int[][] bishops)
    {
        Dictionary<int, int> diag1Counts = new Dictionary<int, int>();   // row - col
        Dictionary<int, int> diag2Counts = new Dictionary<int, int>();   // row + col

        foreach (int[] bishop in bishops)
        {
            int key1 = bishop[0] - bishop[1];
            diag1Counts[key1] = diag1Counts.GetValueOrDefault(key1) + 1;
            int key2 = bishop[0] + bishop[1];
            diag2Counts[key2] = diag2Counts.GetValueOrDefault(key2) + 1;
        }

        long total = 0;
        foreach (int count in diag1Counts.Values)
        {
            total += Pairs(count);
        }
        foreach (int count in diag2Counts.Values)
        {
            total += Pairs(count);
        }
        return total;
    }

    private static long Pairs(long count)
    {
        return count * (count - 1) / 2;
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

        int[][] bishops = { new int[] { 0, 0 }, new int[] { 1, 2 }, new int[] { 2, 2 }, new int[] { 4, 0 } };
        long result1 = BishopAttackPairs.CountAttackingPairs(bishops);
        Check(1, result1 == 2, $"Prompt example | Expected: 2, Got: {result1}");

        int[][] noPairs = { new int[] { 0, 0 }, new int[] { 0, 3 }, new int[] { 3, 1 } };
        long result2 = BishopAttackPairs.CountAttackingPairs(noPairs);
        Check(2, result2 == 0, $"No shared diagonals | Expected: 0, Got: {result2}");

        int[][] sameDiag = { new int[] { 0, 0 }, new int[] { 1, 1 }, new int[] { 2, 2 }, new int[] { 3, 3 } };
        long result3 = BishopAttackPairs.CountAttackingPairs(sameDiag);
        Check(3, result3 == 6, $"4 bishops on one diagonal | Expected: 6, Got: {result3}");

        Check(4, BishopAttackPairs.CountAttackingPairs(new int[][] { new int[] { 0, 0 } }) == 0, "Single bishop | Expected: 0");
        Check(5, BishopAttackPairs.CountAttackingPairs(new int[0][]) == 0, "No bishops | Expected: 0");

        return failures > 0 ? 1 : 0;
    }
}
