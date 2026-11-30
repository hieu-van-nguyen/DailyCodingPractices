/*
 * This problem was asked by Google.
 *
 * Let A be an N by M matrix in which every row and every column is sorted.
 *
 * Given i1, j1, i2, and j2, compute the number of elements of M smaller
 * than M[i1, j1] and larger than M[i2, j2].
 *
 * For example, given the following matrix:
 *
 * [[1, 3, 7, 10, 15, 20],
 *  [2, 6, 9, 14, 22, 25],
 *  [3, 8, 10, 15, 25, 30],
 *  [10, 11, 12, 23, 30, 35],
 *  [20, 25, 30, 35, 40, 45]]
 *
 * And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
 * the matrix smaller than 6 or greater than 23.
 *
 * Erratum: counted literally, the example has 14 such numbers -- 4 below 6
 * (1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
 * The prompt's 15 appears if exactly one boundary value is also counted
 * (6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
 * the wording ("smaller than", "larger than"); `includeLow = true`
 * reproduces the prompt's 15.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_SortedMatrixCount;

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

public static class SortedMatrixCount
{
    /// <summary>Strict boundaries: counts x &lt; low or x &gt; high. See the 7-argument CountOutside overload.</summary>
    public static int CountOutside(int[][] matrix, int i1, int j1, int i2, int j2)
    {
        return CountOutside(matrix, i1, j1, i2, j2, false, false);
    }

    /// <summary>
    /// Counts elements x with x &lt; low or x &gt; high, where low = M[i1][j1] and high = M[i2][j2]. (The prompt says
    /// "and", but no element can be both below low and above high unless low &gt; high, so "or" is the only reading
    /// that makes the count meaningful.) includeLow makes the first test x &lt;= low and includeHigh
    /// makes the second x &gt;= high.
    ///
    /// If the two conditions overlap they cover every element, and the answer is N * M: that happens when
    /// low &gt; high, or when low == high and at least one boundary is included.
    ///
    /// Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
    /// elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
    /// makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
    ///
    /// Time Complexity: O(N + M)
    /// Space Complexity: O(1)
    /// </summary>
    public static int CountOutside(int[][] matrix, int i1, int j1, int i2, int j2,
                                   bool includeLow, bool includeHigh)
    {
        if (matrix.Length == 0 || matrix[0].Length == 0)
        {
            return 0;
        }
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int total = matrix.Length * matrix[0].Length;
        if (low > high || (low == high && (includeLow || includeHigh)))
        {
            return total;
        }

        int below = includeLow ? CountAtMost(matrix, low) : CountBelow(matrix, low);
        int above = total - (includeHigh ? CountBelow(matrix, high) : CountAtMost(matrix, high));
        return below + above;
    }

    /// <summary>Number of elements strictly less than value, by a staircase walk.</summary>
    internal static int CountBelow(int[][] matrix, int value)
    {
        int count = 0;
        int col = matrix[0].Length - 1;
        foreach (int[] row in matrix)
        {
            while (col >= 0 && row[col] >= value)
            {
                col--;
            }
            count += col + 1;
        }
        return count;
    }

    /// <summary>Number of elements &lt;= value, by a staircase walk.</summary>
    private static int CountAtMost(int[][] matrix, int value)
    {
        int count = 0;
        int col = matrix[0].Length - 1;
        foreach (int[] row in matrix)
        {
            while (col >= 0 && row[col] > value)
            {
                col--;
            }
            count += col + 1;
        }
        return count;
    }

    /// <summary>
    /// The same count using a binary search in every row, O(N log M): each row is sorted, so a binary search
    /// tells how many of its elements fall below low and above high. Preferable when N is small
    /// compared with M.
    /// </summary>
    public static int CountOutsideBisect(int[][] matrix, int i1, int j1, int i2, int j2,
                                         bool includeLow, bool includeHigh)
    {
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int count = 0;
        foreach (int[] row in matrix)
        {
            int below = includeLow ? BisectRight(row, low) : BisectLeft(row, low);
            int above = row.Length - (includeHigh ? BisectLeft(row, high) : BisectRight(row, high));
            int overlap = Math.Max(0, below + above - row.Length);        // counted by both conditions
            count += below + above - overlap;
        }
        return count;
    }

    /// <summary>Index of the first element &gt;= value (number of elements &lt; value).</summary>
    private static int BisectLeft(int[] row, int value)
    {
        int lo = 0;
        int hi = row.Length;
        while (lo < hi)
        {
            int mid = lo + (hi - lo) / 2;
            if (row[mid] < value)
            {
                lo = mid + 1;
            }
            else
            {
                hi = mid;
            }
        }
        return lo;
    }

    /// <summary>Index of the first element &gt; value (number of elements &lt;= value).</summary>
    private static int BisectRight(int[] row, int value)
    {
        int lo = 0;
        int hi = row.Length;
        while (lo < hi)
        {
            int mid = lo + (hi - lo) / 2;
            if (row[mid] <= value)
            {
                lo = mid + 1;
            }
            else
            {
                hi = mid;
            }
        }
        return lo;
    }

    /// <summary>Independent oracle: look at every element.</summary>
    public static int CountOutsideBruteForce(int[][] matrix, int i1, int j1, int i2, int j2,
                                             bool includeLow, bool includeHigh)
    {
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int count = 0;
        foreach (int[] row in matrix)
        {
            foreach (int x in row)
            {
                if ((includeLow ? x <= low : x < low) || (includeHigh ? x >= high : x > high))
                {
                    count++;
                }
            }
        }
        return count;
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

    /// <summary>Arrays.deepToString(int[][]) e.g. [[1, 2], [3, 4]].</summary>
    private static string FmtDeep(int[][] grid)
    {
        List<string> rows = new List<string>();
        foreach (int[] row in grid)
        {
            List<string> parts = new List<string>();
            foreach (int x in row)
            {
                parts.Add(x.ToString(CultureInfo.InvariantCulture));
            }
            rows.Add("[" + string.Join(", ", parts) + "]");
        }
        return "[" + string.Join(", ", rows) + "]";
    }

    private static string Lower(bool b)
    {
        return b ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] matrix =
        {
            new int[] { 1, 3, 7, 10, 15, 20 },
            new int[] { 2, 6, 9, 14, 22, 25 },
            new int[] { 3, 8, 10, 15, 25, 30 },
            new int[] { 10, 11, 12, 23, 30, 35 },
            new int[] { 20, 25, 30, 35, 40, 45 },
        };

        int result = SortedMatrixCount.CountOutside(matrix, 1, 1, 3, 3);
        Check(1, result == 14, "prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: " + result);

        result = SortedMatrixCount.CountOutside(matrix, 1, 1, 3, 3, true, false);
        Check(2, result == 15, "counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: " + result);

        result = SortedMatrixCount.CountOutside(matrix, 1, 1, 3, 3, false, true);
        Check(3, result == 15, "counting 23 itself also gives 15 | Expected: 15, Got: " + result);

        result = SortedMatrixCount.CountOutside(matrix, 1, 1, 3, 3, true, true);
        Check(4, result == 16, "counting both boundaries | Expected: 16, Got: " + result);

        int belowSix = SortedMatrixCount.CountBelow(matrix, 6);
        Check(5, belowSix == 4, "elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: " + belowSix);

        result = SortedMatrixCount.CountOutside(matrix, 3, 3, 1, 1);      // low = 23 is above high = 6: conditions overlap
        Check(6, result == 30, "inverted range covers every element | Expected: 30, Got: " + result);

        int[][] single = { new int[] { 7 } };
        bool ok = SortedMatrixCount.CountOutside(single, 0, 0, 0, 0) == 0 && SortedMatrixCount.CountOutside(single, 0, 0, 0, 0, true, false) == 1;
        Check(7, ok, "a single element: 0 strictly, 1 once a boundary is included");

        result = SortedMatrixCount.CountOutside(new int[][] { new int[] { 1, 2, 3, 4, 5 } }, 0, 1, 0, 3);     // below 2: {1}; above 4: {5}
        Check(8, result == 2, "single row | Expected: 2, Got: " + result);

        JavaRandom rng = new JavaRandom(17);
        List<string> bad = new List<string>();
        for (int round = 0; round < 400; round++)
        {
            int n = 1 + rng.NextInt(5);
            int m = 1 + rng.NextInt(5);
            // Rows and columns both sorted: each cell is at least its upper and left neighbours.
            int[][] grid = new int[n][];
            for (int r = 0; r < n; r++)
            {
                grid[r] = new int[m];
            }
            for (int r = 0; r < n; r++)
            {
                for (int c = 0; c < m; c++)
                {
                    int up = r > 0 ? grid[r - 1][c] : 0;
                    int left = c > 0 ? grid[r][c - 1] : 0;
                    grid[r][c] = Math.Max(up, left) + rng.NextInt(4);
                }
            }
            int i1 = rng.NextInt(n);
            int i2 = rng.NextInt(n);
            int j1 = rng.NextInt(m);
            int j2 = rng.NextInt(m);
            foreach (bool includeLow in new bool[] { false, true })
            {
                foreach (bool includeHigh in new bool[] { false, true })
                {
                    int expected = SortedMatrixCount.CountOutsideBruteForce(grid, i1, j1, i2, j2, includeLow, includeHigh);
                    if (SortedMatrixCount.CountOutside(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected
                            || SortedMatrixCount.CountOutsideBisect(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected)
                    {
                        bad.Add(FmtDeep(grid) + " " + i1 + "," + j1 + "," + i2 + "," + j2
                                + " includeLow=" + Lower(includeLow) + " includeHigh=" + Lower(includeHigh));
                    }
                }
            }
        }
        Check(9, bad.Count == 0, "1600 seeded random sorted matrices (all boundary modes, staircase and bisect) "
                + "match the oracle | Bad: " + (bad.Count == 0 ? "[]" : bad[0]));

        return failures > 0 ? 1 : 0;
    }
}
