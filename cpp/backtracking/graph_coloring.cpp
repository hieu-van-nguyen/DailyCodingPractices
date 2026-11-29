/*
 * This problem was asked by Google.
 *
 * Given an undirected graph represented as an adjacency matrix and an
 * integer k, write a function to determine whether each vertex in the
 * graph can be colored such that no two adjacent vertices share the same
 * color using at most k colors.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/** True when no neighbour of `vertex` already has `color`; color 0 means "not colored yet". */
bool isSafe(const std::vector<std::vector<int32_t>>& matrix, const std::vector<int32_t>& colors, size_t vertex,
            int32_t color) {
    for (size_t neighbor = 0; neighbor < matrix.size(); neighbor++) {
        if (matrix[vertex].at(neighbor) != 0 && colors[neighbor] == color) {
            return false;
        }
    }
    return true;
}

static bool assign(const std::vector<std::vector<int32_t>>& matrix, int32_t k, std::vector<int32_t>& colors,
                   size_t vertex) {
    if (vertex == matrix.size()) {
        return true;
    }
    for (int32_t color = 1; color <= k; color++) {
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

/**
 * Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
 * already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
 * matter what came before, backtrack and try the previous vertex's next color.
 *
 * <p>The matrix is expected to be square (a non-square matrix fails with a std::out_of_range, Java's
 * ArrayIndexOutOfBoundsException); any non-zero entry means "adjacent".
 *
 * <p>Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
 * practice)
 * <p>Space Complexity: O(n) for the color assignment and recursion depth
 */
bool canColor(const std::vector<std::vector<int32_t>>& matrix, int32_t k) {
    std::vector<int32_t> colors(matrix.size(), 0);
    return assign(matrix, k, colors, 0);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    // Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
    const std::vector<std::vector<int32_t>> triangle = {
        {0, 1, 1},
        {1, 0, 1},
        {1, 1, 0},
    };
    const bool result1 = canColor(triangle, 3);
    check(1, result1, std::format("Triangle, k=3 | Expected: true, Got: {}", result1));

    const bool result2 = canColor(triangle, 2);
    check(2, !result2, std::format("Triangle, k=2 | Expected: false, Got: {}", result2));

    // 4-cycle (bipartite) is 2-colorable.
    const std::vector<std::vector<int32_t>> square = {
        {0, 1, 0, 1},
        {1, 0, 1, 0},
        {0, 1, 0, 1},
        {1, 0, 1, 0},
    };
    const bool result3 = canColor(square, 2);
    check(3, result3, std::format("4-cycle, k=2 | Expected: true, Got: {}", result3));

    const bool result4 = canColor(square, 1);
    check(4, !result4, std::format("4-cycle, k=1 | Expected: false, Got: {}", result4));

    // Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
    const std::vector<std::vector<int32_t>> singleEdge = {
        {0, 1},
        {1, 0},
    };
    const bool result5 = canColor(singleEdge, 1);
    check(5, !result5, std::format("Single edge, k=1 | Expected: false, Got: {}", result5));

    // Edgeless graph, k=1 -> trivially colorable.
    const std::vector<std::vector<int32_t>> edgeless = {
        {0, 0, 0},
        {0, 0, 0},
        {0, 0, 0},
    };
    const bool result6 = canColor(edgeless, 1);
    check(6, result6, std::format("Edgeless graph, k=1 | Expected: true, Got: {}", result6));

    return failures > 0 ? 1 : 0;
}
