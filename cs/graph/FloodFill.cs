/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a 2-D matrix representing an image, a location of a pixel in the
 * screen and a color C, replace the color of the given pixel and all
 * adjacent same colored pixels with C.
 *
 * For example, given the following matrix, and location pixel of (2, 2),
 * and 'G' for green:
 *
 * B B W
 * W W W
 * W W W
 * B B B
 *
 * Becomes
 *
 * B B G
 * G G G
 * G G G
 * B B B
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_graph_FloodFill;

public static class FloodFill
{
    /// <summary>
    /// Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
    /// pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
    /// why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
    /// "visited" and the fill would never terminate.
    /// <para>Mutates <c>image</c> in place and returns it. A pixel outside the image throws
    /// <see cref="IndexOutOfRangeException"/>.</para>
    /// <para>Time Complexity: O(rows * cols)</para>
    /// <para>Space Complexity: O(rows * cols) for the stack in the worst case</para>
    /// </summary>
    public static char[][] Compute(char[][] image, int[] pixel, char color)
    {
        int row = pixel[0];
        int col = pixel[1];
        if (!(row >= 0 && row < image.Length && col >= 0 && col < image[0].Length))
        {
            throw new IndexOutOfRangeException("pixel [" + string.Join(", ", pixel) + "] is outside the image");
        }

        char original = image[row][col];
        if (original == color)
        {
            return image;
        }

        int[][] directions = { new[] { 1, 0 }, new[] { -1, 0 }, new[] { 0, 1 }, new[] { 0, -1 } };
        Stack<int[]> stack = new Stack<int[]>();
        stack.Push(new int[] { row, col });
        image[row][col] = color;
        while (stack.Count > 0)
        {
            int[] cell = stack.Pop();
            foreach (int[] d in directions)
            {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < image.Length && nc >= 0 && nc < image[0].Length && image[nr][nc] == original)
                {
                    image[nr][nc] = color;
                    stack.Push(new int[] { nr, nc });
                }
            }
        }
        return image;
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

    private static char[][] FreshImage()
    {
        return new char[][] { "BBW".ToCharArray(), "WWW".ToCharArray(), "WWW".ToCharArray(), "BBB".ToCharArray() };
    }

    private static string Show(char[][] image)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < image.Length; i++)
        {
            sb.Append(i > 0 ? ", " : "").Append(new string(image[i]));
        }
        return sb.Append(']').ToString();
    }

    private static bool DeepEq(char[][] x, char[][] y)
    {
        if (x.Length != y.Length)
        {
            return false;
        }
        for (int i = 0; i < x.Length; i++)
        {
            if (!new string(x[i]).Equals(new string(y[i]), StringComparison.Ordinal))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        char[][] expected = { "BBG".ToCharArray(), "GGG".ToCharArray(), "GGG".ToCharArray(), "BBB".ToCharArray() };
        char[][] image = FreshImage();
        char[][] result = FloodFill.Compute(image, new int[] { 2, 2 }, 'G');
        Check(1, DeepEq(result, expected) && ReferenceEquals(result, image), "prompt example | Got: " + Show(result));

        // Same color as the target: must terminate and leave the image alone.
        image = FreshImage();
        result = FloodFill.Compute(image, new int[] { 2, 2 }, 'W');
        Check(2, DeepEq(result, FreshImage()), "new color equals old color (must terminate, no change)");

        // Filling a region that is walled off by a different color.
        image = FreshImage();
        FloodFill.Compute(image, new int[] { 0, 0 }, 'X');
        expected = new char[][] { "XXW".ToCharArray(), "WWW".ToCharArray(), "WWW".ToCharArray(), "BBB".ToCharArray() };
        Check(3, DeepEq(image, expected), "fill stops at differently colored pixels | Got: " + Show(image));

        // Diagonal neighbours are NOT adjacent.
        image = new char[][] { "AB".ToCharArray(), "BA".ToCharArray() };
        FloodFill.Compute(image, new int[] { 0, 0 }, 'Z');
        Check(4, DeepEq(image, new char[][] { "ZB".ToCharArray(), "BA".ToCharArray() }),
                "diagonal pixels are not connected | Got: " + Show(image));

        // Single pixel image.
        image = new char[][] { new char[] { 'A' } };
        FloodFill.Compute(image, new int[] { 0, 0 }, 'B');
        Check(5, DeepEq(image, new char[][] { new char[] { 'B' } }), "1x1 image");

        // Fill the whole image.
        image = new char[][] { "AAA".ToCharArray(), "AAA".ToCharArray() };
        FloodFill.Compute(image, new int[] { 1, 1 }, 'C');
        Check(6, DeepEq(image, new char[][] { "CCC".ToCharArray(), "CCC".ToCharArray() }),
                "uniform image fills completely");

        try
        {
            FloodFill.Compute(FreshImage(), new int[] { 9, 9 }, 'G');
            Check(7, false, "pixel outside image | Expected: IndexOutOfRangeException, Got: no exception");
        }
        catch (IndexOutOfRangeException)
        {
            Check(7, true, "pixel outside image raises IndexOutOfRangeException");
        }

        // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
        char[][] a = FreshImage();
        char[][] b = FreshImage();
        FloodFill.Compute(a, new int[] { 2, 2 }, 'G');
        Check(8, DeepEq(b, FreshImage()), "boards are independent copies");

        return failures > 0 ? 1 : 0;
    }
}
