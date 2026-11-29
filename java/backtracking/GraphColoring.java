/*
 * This problem was asked by Google.
 *
 * Given an undirected graph represented as an adjacency matrix and an
 * integer k, write a function to determine whether each vertex in the
 * graph can be colored such that no two adjacent vertices share the same
 * color using at most k colors.
 */

public final class GraphColoring {

    private GraphColoring() {
    }

    /** True when no neighbour of {@code vertex} already has {@code color}; color 0 means "not colored yet". */
    public static boolean isSafe(int[][] matrix, int[] colors, int vertex, int color) {
        for (int neighbor = 0; neighbor < matrix.length; neighbor++) {
            if (matrix[vertex][neighbor] != 0 && colors[neighbor] == color) {
                return false;
            }
        }
        return true;
    }

    /**
     * Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
     * already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
     * matter what came before, backtrack and try the previous vertex's next color.
     *
     * <p>The matrix is expected to be square (a non-square matrix fails with an
     * {@link ArrayIndexOutOfBoundsException}); any non-zero entry means "adjacent".
     *
     * <p>Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
     * practice)
     * <p>Space Complexity: O(n) for the color assignment and recursion depth
     */
    public static boolean canColor(int[][] matrix, int k) {
        int[] colors = new int[matrix.length];
        return assign(matrix, k, colors, 0);
    }

    private static boolean assign(int[][] matrix, int k, int[] colors, int vertex) {
        if (vertex == matrix.length) {
            return true;
        }
        for (int color = 1; color <= k; color++) {
            if (isSafe(matrix, colors, vertex, color)) {
                colors[vertex] = color;
                if (assign(matrix, k, colors, vertex + 1)) {
                    return true;
                }
                colors[vertex] = 0;
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        // Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
        int[][] triangle = {
            {0, 1, 1},
            {1, 0, 1},
            {1, 1, 0},
        };
        boolean result1 = canColor(triangle, 3);
        check(1, result1, "Triangle, k=3 | Expected: true, Got: " + result1);

        boolean result2 = canColor(triangle, 2);
        check(2, !result2, "Triangle, k=2 | Expected: false, Got: " + result2);

        // 4-cycle (bipartite) is 2-colorable.
        int[][] square = {
            {0, 1, 0, 1},
            {1, 0, 1, 0},
            {0, 1, 0, 1},
            {1, 0, 1, 0},
        };
        boolean result3 = canColor(square, 2);
        check(3, result3, "4-cycle, k=2 | Expected: true, Got: " + result3);

        boolean result4 = canColor(square, 1);
        check(4, !result4, "4-cycle, k=1 | Expected: false, Got: " + result4);

        // Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
        int[][] singleEdge = {
            {0, 1},
            {1, 0},
        };
        boolean result5 = canColor(singleEdge, 1);
        check(5, !result5, "Single edge, k=1 | Expected: false, Got: " + result5);

        // Edgeless graph, k=1 -> trivially colorable.
        int[][] edgeless = {
            {0, 0, 0},
            {0, 0, 0},
            {0, 0, 0},
        };
        boolean result6 = canColor(edgeless, 1);
        check(6, result6, "Edgeless graph, k=1 | Expected: true, Got: " + result6);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
