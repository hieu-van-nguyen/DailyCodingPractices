/*
 * This problem was asked by Google.
 *
 * In linear algebra, a Toeplitz matrix is one in which the elements on any
 * given diagonal from top left to bottom right are identical.
 *
 * Here is an example:
 *
 * 1 2 3 4 8
 * 5 1 2 3 4
 * 4 5 1 2 3
 * 7 4 5 1 2
 *
 * Write a program to determine whether a given input is a Toeplitz matrix
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_ToeplitzMatrix;

public static class ToeplitzMatrix
{
    /// <summary>
    /// A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
    /// and all of its elements are equal exactly when every cell equals the one diagonally above and to its
    /// left. So it is enough to compare each cell (except those in the first row and first column, which have no
    /// such neighbour) with matrix[r - 1][c - 1]; equality is transitive along the chain.
    ///
    /// The method is generic (the Python version accepts any comparable values, e.g. strings); elements are
    /// compared with EqualityComparer.Default (Java: Objects.equals).
    ///
    /// matrix is an array of equally long rows. Empty matrices (no rows or empty rows) have no
    /// diagonals to disagree and count as Toeplitz. Rows of different lengths throw
    /// ArgumentException, since it would not be a matrix.
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsToeplitz<T>(T[][] matrix)
    {
        foreach (T[] row in matrix)
        {
            if (row.Length != matrix[0].Length)
            {
                throw new ArgumentException("all rows must have the same length");
            }
        }
        for (int r = 1; r < matrix.Length; r++)
        {
            for (int c = 1; c < matrix[r].Length; c++)
            {
                if (!EqualityComparer<T>.Default.Equals(matrix[r][c], matrix[r - 1][c - 1]))
                {
                    return false;
                }
            }
        }
        return true;
    }

    /// <summary>
    /// Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each
    /// diagonal holds one value.
    /// </summary>
    public static bool IsToeplitzByDiagonals<T>(T[][] matrix)
    {
        var diagonals = new Dictionary<int, HashSet<T>>();
        for (int r = 0; r < matrix.Length; r++)
        {
            for (int c = 0; c < matrix[r].Length; c++)
            {
                int key = r - c;
                if (!diagonals.TryGetValue(key, out HashSet<T>? set))
                {
                    set = new HashSet<T>();
                    diagonals[key] = set;
                }
                set.Add(matrix[r][c]);
            }
        }
        foreach (HashSet<T> values in diagonals.Values)
        {
            if (values.Count != 1)
            {
                return false;
            }
        }
        return true;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (double)(1L << 53));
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    // Java used Integer[][] (boxed); a plain int[][] deep copy plays that role here.
    private static int[][] Boxed(int[][] matrix)
    {
        int[][] result = new int[matrix.Length][];
        for (int r = 0; r < matrix.Length; r++)
        {
            result[r] = new int[matrix[r].Length];
            for (int c = 0; c < matrix[r].Length; c++)
            {
                result[r][c] = matrix[r][c];
            }
        }
        return result;
    }

    private static int caseNumber = 2;

    private static void CheckCase<T>(string name, T[][] matrix, bool expected)
    {
        caseNumber++;
        bool result = ToeplitzMatrix.IsToeplitz(matrix);
        Check(caseNumber, result == expected && result == ToeplitzMatrix.IsToeplitzByDiagonals(matrix),
                name + " | Expected: " + B(expected) + ", Got: " + B(result));
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] prompt = Boxed(new int[][]
        {
            new int[] {1, 2, 3, 4, 8},
            new int[] {5, 1, 2, 3, 4},
            new int[] {4, 5, 1, 2, 3},
            new int[] {7, 4, 5, 1, 2},
        });
        Check(1, ToeplitzMatrix.IsToeplitz(prompt), "prompt example | Expected: true");

        int[][] broken = new int[prompt.Length][];
        for (int r = 0; r < prompt.Length; r++)
        {
            broken[r] = (int[])prompt[r].Clone();
        }
        broken[3][4] = 9;
        Check(2, !ToeplitzMatrix.IsToeplitz(broken), "one wrong element on the main diagonal run | Expected: false");

        CheckCase("no rows", new int[0][], true);
        CheckCase("empty rows", new int[][] { new int[0], new int[0] }, true);
        CheckCase("single cell", Boxed(new int[][] { new int[] {7} }), true);
        CheckCase("single row", Boxed(new int[][] { new int[] {1, 2, 3} }), true);
        CheckCase("single column", Boxed(new int[][] { new int[] {1}, new int[] {2}, new int[] {3} }), true);
        CheckCase("constant matrix", Boxed(new int[][] { new int[] {4, 4}, new int[] {4, 4}, new int[] {4, 4} }), true);
        CheckCase("identity-like",
                Boxed(new int[][] { new int[] {1, 0, 0}, new int[] {0, 1, 0}, new int[] {0, 0, 1} }), true);
        CheckCase("constant along anti-diagonals only",
                Boxed(new int[][] { new int[] {1, 2, 3}, new int[] {2, 3, 4} }), false);
        CheckCase("corner mismatch", Boxed(new int[][] { new int[] {1, 2}, new int[] {3, 4} }), false);
        CheckCase("different value only far down",
                Boxed(new int[][] { new int[] {1, 2, 3}, new int[] {4, 1, 2}, new int[] {5, 4, 1}, new int[] {6, 5, 9} }),
                false);
        CheckCase("strings", new string[][] { new string[] {"a", "b"}, new string[] {"c", "a"} }, true);

        int number = caseNumber + 1;
        try
        {
            ToeplitzMatrix.IsToeplitz(Boxed(new int[][] { new int[] {1, 2}, new int[] {3} }));
            Check(number, false, "ragged rows | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "rows of different lengths raise IllegalArgumentException");
        }

        number++;
        JavaRandom rng = new JavaRandom(128);
        int bad = 0;
        int positives = 0;
        int negatives = 0;
        for (int round = 0; round < 2000; round++)
        {
            int rows = rng.NextInt(6);
            int cols = rng.NextInt(6);
            int[][] matrix = new int[rows][];
            for (int r = 0; r < rows; r++)
            {
                matrix[r] = new int[cols];
            }
            if (rng.NextDouble() < 0.5)
            {
                int[] first = new int[rows + cols];                        // build a genuine Toeplitz matrix from its diagonals
                for (int i = 0; i < first.Length; i++)
                {
                    first[i] = rng.NextInt(3);
                }
                for (int r = 0; r < rows; r++)
                {
                    for (int c = 0; c < cols; c++)
                    {
                        matrix[r][c] = first[r - c + cols];
                    }
                }
                if (rows > 0 && cols > 0 && rng.NextDouble() < 0.5)
                {
                    matrix[rng.NextInt(rows)][rng.NextInt(cols)] = rng.NextInt(3);   // sometimes damage one cell
                }
            }
            else
            {
                for (int r = 0; r < rows; r++)
                {
                    for (int c = 0; c < cols; c++)
                    {
                        matrix[r][c] = rng.NextInt(3);
                    }
                }
            }
            bool result = ToeplitzMatrix.IsToeplitz(matrix);
            if (result)
            {
                positives++;
            }
            else
            {
                negatives++;
            }
            if (result != ToeplitzMatrix.IsToeplitzByDiagonals(matrix))
            {
                bad++;
            }
        }
        bool ok = bad == 0 && positives > 200 && negatives > 200;
        Check(number, ok, "2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle ("
                + positives + " Toeplitz, " + negatives + " not) | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
