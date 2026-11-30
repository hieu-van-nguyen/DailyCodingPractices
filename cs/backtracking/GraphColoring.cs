/*
 * This problem was asked by Google.
 *
 * Given an undirected graph represented as an adjacency matrix and an
 * integer k, write a function to determine whether each vertex in the
 * graph can be colored such that no two adjacent vertices share the same
 * color using at most k colors.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_backtracking_GraphColoring;

public static class GraphColoring
{
    /// <summary>True when no neighbour of vertex already has color; color 0 means "not colored yet".</summary>
    public static bool IsSafe(int[][] matrix, int[] colors, int vertex, int color)
    {
        for (int neighbor = 0; neighbor < matrix.Length; neighbor++)
        {
            if (matrix[vertex][neighbor] != 0 && colors[neighbor] == color)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>
    /// Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
    /// already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
    /// matter what came before, backtrack and try the previous vertex's next color.
    ///
    /// The matrix is expected to be square (a non-square matrix fails with an
    /// IndexOutOfRangeException); any non-zero entry means "adjacent".
    ///
    /// Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
    /// practice)
    /// Space Complexity: O(n) for the color assignment and recursion depth
    /// </summary>
    public static bool CanColor(int[][] matrix, int k)
    {
        int[] colors = new int[matrix.Length];
        return Assign(matrix, k, colors, 0);
    }

    private static bool Assign(int[][] matrix, int k, int[] colors, int vertex)
    {
        if (vertex == matrix.Length)
        {
            return true;
        }
        for (int color = 1; color <= k; color++)
        {
            if (IsSafe(matrix, colors, vertex, color))
            {
                colors[vertex] = color;
                if (Assign(matrix, k, colors, vertex + 1))
                {
                    return true;
                }
                colors[vertex] = 0;
            }
        }
        return false;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
        int[][] triangle =
        {
            new int[] {0, 1, 1},
            new int[] {1, 0, 1},
            new int[] {1, 1, 0},
        };
        bool result1 = GraphColoring.CanColor(triangle, 3);
        Check(1, result1, "Triangle, k=3 | Expected: true, Got: " + B(result1));

        bool result2 = GraphColoring.CanColor(triangle, 2);
        Check(2, !result2, "Triangle, k=2 | Expected: false, Got: " + B(result2));

        // 4-cycle (bipartite) is 2-colorable.
        int[][] square =
        {
            new int[] {0, 1, 0, 1},
            new int[] {1, 0, 1, 0},
            new int[] {0, 1, 0, 1},
            new int[] {1, 0, 1, 0},
        };
        bool result3 = GraphColoring.CanColor(square, 2);
        Check(3, result3, "4-cycle, k=2 | Expected: true, Got: " + B(result3));

        bool result4 = GraphColoring.CanColor(square, 1);
        Check(4, !result4, "4-cycle, k=1 | Expected: false, Got: " + B(result4));

        // Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
        int[][] singleEdge =
        {
            new int[] {0, 1},
            new int[] {1, 0},
        };
        bool result5 = GraphColoring.CanColor(singleEdge, 1);
        Check(5, !result5, "Single edge, k=1 | Expected: false, Got: " + B(result5));

        // Edgeless graph, k=1 -> trivially colorable.
        int[][] edgeless =
        {
            new int[] {0, 0, 0},
            new int[] {0, 0, 0},
            new int[] {0, 0, 0},
        };
        bool result6 = GraphColoring.CanColor(edgeless, 1);
        Check(6, result6, "Edgeless graph, k=1 | Expected: true, Got: " + B(result6));

        return failures > 0 ? 1 : 0;
    }
}
