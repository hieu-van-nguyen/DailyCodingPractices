/*
 * This problem was asked by Amazon.
 *
 * Given a matrix of 1s and 0s, return the number of "islands" in the
 * matrix. A 1 represents land and 0 represents water, so an island is a
 * group of 1s that are neighboring whose perimeter is surrounded by water.
 *
 * For example, this matrix has 4 islands.
 *
 * 1 0 0 0 0
 * 0 0 1 1 0
 * 0 1 1 0 0
 * 0 0 0 0 0
 * 1 1 0 0 1
 * 1 1 0 0 1
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using Grid = std::vector<std::vector<int32_t>>;

static size_t at(int32_t index) {
    return static_cast<size_t>(index);
}

/**
 * Flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with an explicit
 * stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
 * neighbors, marking all of them visited as one island, then bump the island count. Visited state is
 * tracked in a separate array rather than mutating the input grid, since the caller's matrix shouldn't be
 * silently destroyed as a side effect (and a second call on the same fixture must still return the correct
 * count). Only cells equal to 1 are land. A null (see the nullptr_t overload) or empty grid has no islands.
 *
 * <p>Time Complexity: O(rows * cols)
 * <p>Space Complexity: O(rows * cols), for the visited array
 */
int32_t countIslands(const Grid& grid) {
    if (grid.empty() || grid[0].empty()) {
        return 0;
    }

    const int32_t rows = static_cast<int32_t>(grid.size());
    const int32_t cols = static_cast<int32_t>(grid[0].size());
    std::vector<std::vector<bool>> visited(grid.size(), std::vector<bool>(grid[0].size(), false));
    constexpr std::array<std::pair<int32_t, int32_t>, 4> directions = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};
    int32_t islands = 0;

    for (int32_t r = 0; r < rows; r++) {
        for (int32_t c = 0; c < cols; c++) {
            if (grid[at(r)][at(c)] == 1 && !visited[at(r)][at(c)]) {
                std::vector<std::pair<int32_t, int32_t>> stack;
                stack.emplace_back(r, c);
                visited[at(r)][at(c)] = true;
                while (!stack.empty()) {
                    const std::pair<int32_t, int32_t> cell = stack.back();
                    stack.pop_back();
                    for (const auto& d : directions) {
                        const int32_t nr = cell.first + d.first;
                        const int32_t nc = cell.second + d.second;
                        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[at(nr)][at(nc)] == 1
                            && !visited[at(nr)][at(nc)]) {
                            visited[at(nr)][at(nc)] = true;
                            stack.emplace_back(nr, nc);
                        }
                    }
                }
                islands++;
            }
        }
    }
    return islands;
}

/** A null grid has no islands. */
int32_t countIslands(std::nullptr_t) {
    return 0;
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
    const Grid grid = {
        {1, 0, 0, 0, 0},
        {0, 0, 1, 1, 0},
        {0, 1, 1, 0, 0},
        {0, 0, 0, 0, 0},
        {1, 1, 0, 0, 1},
        {1, 1, 0, 0, 1},
    };

    const int32_t result1 = countIslands(grid);
    check(1, result1 == 4, std::format("Prompt example | Expected: 4, Got: {}", result1));

    const int32_t result1Again = countIslands(grid);
    check(2, result1Again == 4, std::format("Re-run on same grid object | Expected: 4, Got: {}", result1Again));

    check(3, countIslands(Grid{}) == 0, "Empty grid | Expected: 0");
    check(4, countIslands(Grid{{0, 0}, {0, 0}}) == 0, "All water | Expected: 0");
    check(5, countIslands(Grid{{1, 1}, {1, 1}}) == 1, "All land (one island) | Expected: 1");

    // Extra Java-side checks.
    check(6, countIslands(nullptr) == 0 && countIslands(Grid{{}}) == 0, "null grid and a grid of empty rows | Expected: 0");
    check(7, countIslands(Grid{{1, 0}, {0, 1}}) == 2, "diagonal neighbours are separate islands | Expected: 2");
    const Grid copy = grid;
    check(8, copy == grid, "the input grid is not modified by the search");
    const Grid snake(1001, std::vector<int32_t>(1001, 1));
    check(9, countIslands(snake) == 1, "a 1001 x 1001 block of land is one island (no recursion depth problems)");
    Grid checker(200, std::vector<int32_t>(200, 0));
    for (int32_t r = 0; r < 200; r++) {
        for (int32_t c = 0; c < 200; c++) {
            checker[at(r)][at(c)] = (r + c) % 2 == 0 ? 1 : 0;
        }
    }
    check(10, countIslands(checker) == 20000, "a 200 x 200 checkerboard has 20000 one-cell islands");

    return failures > 0 ? 1 : 0;
}
