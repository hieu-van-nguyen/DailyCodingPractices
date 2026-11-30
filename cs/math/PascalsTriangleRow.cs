/*
 * This problem was asked by Stitch Fix.
 *
 * Pascal's triangle is a triangular array of integers constructed with the
 * following formula:
 *
 * - The first row consists of the number 1.
 * - For each subsequent row, each element is the sum of the numbers directly
 *   above it, on either side.
 *
 * For example, here are the first few rows:
 *
 *     1
 *    1 1
 *   1 2 1
 *  1 3 3 1
 * 1 4 6 4 1
 *
 * Given an input k, return the kth row of Pascal's triangle.
 *
 * Bonus: Can you do this using only O(k) space?
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_PascalsTriangleRow;

public static class PascalsTriangleRow
{
    /// <summary>
    /// Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The
    /// common 0-indexed convention would call that row 4.) Entries are BigInteger because they grow like 2^k
    /// (Python's unbounded ints; the tests go to row 1001).
    ///
    /// O(k) space, no stored triangle: keep one array and turn row r into row r + 1 in place. Extend the row
    /// by a 0, then walk from the right, adding each element's left neighbour into it (row[j] += row[j - 1]).
    /// Going right to left means row[j - 1] is still last row's value when it is used.
    ///
    /// Throws ArgumentException for k &lt; 1.
    ///
    /// Time Complexity: O(k^2)
    /// Space Complexity: O(k)
    /// </summary>
    public static BigInteger[] PascalRow(int k)
    {
        if (k < 1)
        {
            throw new ArgumentException("k must be at least 1");
        }
        BigInteger[] row = new BigInteger[k];
        Array.Fill(row, BigInteger.Zero);
        row[0] = BigInteger.One;
        for (int length = 1; length < k; length++)
        {
            // row currently holds `length` entries; the new entry at index `length` starts as 0
            for (int j = length; j > 0; j--)
            {
                row[j] = row[j] + row[j - 1];
            }
        }
        return row;
    }

    /// <summary>
    /// The same row in O(k) time and space from the binomial coefficients: entry j of row k is C(k - 1, j), and
    /// each coefficient follows from the previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact
    /// integer division at every step.
    /// </summary>
    public static BigInteger[] PascalRowByFormula(int k)
    {
        if (k < 1)
        {
            throw new ArgumentException("k must be at least 1");
        }
        int n = k - 1;
        BigInteger[] row = new BigInteger[k];
        row[0] = BigInteger.One;
        for (int j = 0; j < n; j++)
        {
            row[j + 1] = BigInteger.Divide(BigInteger.Multiply(row[j], new BigInteger(n - j)), new BigInteger(j + 1));
        }
        return row;
    }

    /// <summary>Independent oracle: the whole triangle built row by row from the prompt's rule.</summary>
    public static BigInteger[][] PascalTriangle(int rows)
    {
        BigInteger[][] triangle = new BigInteger[rows][];
        triangle[0] = new BigInteger[] { BigInteger.One };
        for (int r = 1; r < rows; r++)
        {
            BigInteger[] previous = triangle[r - 1];
            BigInteger[] next = new BigInteger[previous.Length + 1];
            next[0] = BigInteger.One;
            for (int i = 0; i < previous.Length - 1; i++)
            {
                next[i + 1] = previous[i] + previous[i + 1];
            }
            next[previous.Length] = BigInteger.One;
            triangle[r] = next;
        }
        return triangle;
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

    private static BigInteger[] Big(params long[] values)
    {
        BigInteger[] result = new BigInteger[values.Length];
        for (int i = 0; i < values.Length; i++)
        {
            result[i] = new BigInteger(values[i]);
        }
        return result;
    }

    private static BigInteger[] Reversed(BigInteger[] row)
    {
        BigInteger[] result = new BigInteger[row.Length];
        for (int i = 0; i < row.Length; i++)
        {
            result[i] = row[row.Length - 1 - i];
        }
        return result;
    }

    private static bool ArraysEqual(BigInteger[] a, BigInteger[] b)
    {
        return a.SequenceEqual(b);
    }

    /// <summary>Java's Arrays.toString for a BigInteger array: [1, 2, 3].</summary>
    private static string Fmt(BigInteger[] values)
    {
        return "[" + string.Join(", ", values.Select(v => v.ToString(CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        BigInteger[][] expectedRows = { Big(1), Big(1, 1), Big(1, 2, 1), Big(1, 3, 3, 1), Big(1, 4, 6, 4, 1) };
        for (int k = 1; k <= expectedRows.Length; k++)
        {
            BigInteger[] firstResult = PascalsTriangleRow.PascalRow(k);
            Check(k, ArraysEqual(firstResult, expectedRows[k - 1]), "row " + k + " (the prompt's triangle) | Expected: "
                    + Fmt(expectedRows[k - 1]) + ", Got: " + Fmt(firstResult));
        }

        BigInteger[] sixth = PascalsTriangleRow.PascalRow(6);
        Check(6, ArraysEqual(sixth, Big(1, 5, 10, 10, 5, 1)), "row 6 | Got: " + Fmt(sixth));

        BigInteger[][] triangle = PascalsTriangleRow.PascalTriangle(40);
        bool ok = true;
        for (int k = 1; k <= 40; k++)
        {
            ok &= ArraysEqual(PascalsTriangleRow.PascalRow(k), triangle[k - 1])
                && ArraysEqual(triangle[k - 1], PascalsTriangleRow.PascalRowByFormula(k));
        }
        Check(7, ok, "rows 1-40 equal the full triangle and the binomial formula");

        ok = true;
        for (int k = 1; k < 30; k++)
        {
            BigInteger[] smallRow = PascalsTriangleRow.PascalRow(k);
            BigInteger smallSum = BigInteger.Zero;
            foreach (BigInteger v in smallRow)
            {
                smallSum = smallSum + v;
            }
            ok &= smallSum.Equals(BigInteger.Pow(new BigInteger(2), k - 1)) && ArraysEqual(smallRow, Reversed(smallRow));
        }
        Check(8, ok, "each row sums to 2^(k-1) and is symmetric");

        BigInteger[] row = PascalsTriangleRow.PascalRowByFormula(1001);
        BigInteger sum = BigInteger.Zero;
        foreach (BigInteger v in row)
        {
            sum = sum + v;
        }
        BigInteger central = BigInteger.One;                       // C(1000, 500) = (501 * ... * 1000) / 500!
        BigInteger factorial500 = BigInteger.One;
        for (int i = 1; i <= 500; i++)
        {
            central = central * new BigInteger(500 + i);
            factorial500 = factorial500 * new BigInteger(i);
        }
        central = BigInteger.Divide(central, factorial500);
        ok = sum.Equals(BigInteger.Pow(new BigInteger(2), 1000)) && ArraysEqual(row, PascalsTriangleRow.PascalRow(1001))
            && row[500].Equals(central);
        Check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)");

        List<string> errors = new List<string>();
        foreach (int bad in new int[] { 0, -3 })
        {
            try
            {
                PascalsTriangleRow.PascalRow(bad);
                errors.Add("pascalRow(" + bad + ")");
            }
            catch (ArgumentException)
            {
                // expected
            }
            try
            {
                PascalsTriangleRow.PascalRowByFormula(bad);
                errors.Add("pascalRowByFormula(" + bad + ")");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(10, errors.Count == 0, "k < 1 raises ArgumentException in both versions | Accepted: [" + string.Join(", ", errors) + "]");

        return failures > 0 ? 1 : 0;
    }
}
