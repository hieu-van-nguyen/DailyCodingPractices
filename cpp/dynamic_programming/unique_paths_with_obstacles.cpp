/*
 * This problem was asked by Slack.
 *
 * You are given an N by M matrix of 0s and 1s. Starting from the top left
 * corner, how many ways are there to reach the bottom right corner?
 *
 * You can only move right and down. 0 represents an empty space while 1
 * represents a wall you cannot walk through.
 *
 * For example, given the following matrix:
 *
 * [[0, 0, 1],
 *  [0, 0, 1],
 *  [1, 0, 0]]
 *
 * Return two, as there are only two ways to get to the bottom right:
 *
 * - Right, down, down, right
 * - Down, right, down, right
 *
 * The top left corner and bottom right corner will always be 0
 *
 * (See UniquePaths.java for the version with no walls.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach the cell
 * above and the cell to the left. A single rolling row suffices since each row depends only on the previous
 * one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
 * paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts are checked with
 * __builtin_add_overflow, so a result beyond the int64_t range throws std::overflow_error.
 *
 * <p>Time Complexity: O(rows * cols)
 * <p>Space Complexity: O(cols)
 */
int64_t countPaths(const std::vector<std::vector<int32_t>>& grid) {
    if (grid.empty() || grid[0].empty()) {
        return 0;
    }

    const size_t cols = grid[0].size();
    std::vector<int64_t> ways(cols, 0);
    ways[0] = grid[0][0] == 0 ? 1 : 0;

    for (const std::vector<int32_t>& row : grid) {
        for (size_t c = 0; c < cols; c++) {
            if (row[c] == 1) {
                ways[c] = 0;
            } else if (c > 0) {
                int64_t sum = 0;
                if (__builtin_add_overflow(ways[c], ways[c - 1], &sum)) {
                    throw std::overflow_error("long overflow");
                }
                ways[c] = sum;
            }
        }
    }
    return ways[cols - 1];
}

/** Independent oracle (not in the Python): the full 2-D table instead of one rolling row. */
int64_t countPathsTable(const std::vector<std::vector<int32_t>>& grid) {
    if (grid.empty() || grid[0].empty()) {
        return 0;
    }
    const size_t rows = grid.size();
    const size_t cols = grid[0].size();
    std::vector<std::vector<int64_t>> ways(rows, std::vector<int64_t>(cols, 0));
    for (size_t r = 0; r < rows; r++) {
        for (size_t c = 0; c < cols; c++) {
            if (grid[r][c] == 1) {
                continue;
            }
            if (r == 0 && c == 0) {
                ways[r][c] = 1;
            } else {
                ways[r][c] = (r > 0 ? ways[r - 1][c] : 0) + (c > 0 ? ways[r][c - 1] : 0);
            }
        }
    }
    return ways[rows - 1][cols - 1];
}

// --- Test Suite ---

// Java's java.util.Random (48-bit LCG), so the seeded streams match the Java tests exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits - val) + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Arrays.deepToString for an int[][]: [[0, 1], [1, 0]].
static std::string fmt(const std::vector<std::vector<int32_t>>& grid) {
    std::string out = "[";
    for (size_t r = 0; r < grid.size(); r++) {
        if (r > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t c = 0; c < grid[r].size(); c++) {
            if (c > 0) {
                out += ", ";
            }
            out += std::to_string(grid[r][c]);
        }
        out += "]";
    }
    return out + "]";
}

int main() {
    using Grid = std::vector<std::vector<int32_t>>;
    const std::vector<Grid> grids = {
        {{0, 0, 1}, {0, 0, 1}, {1, 0, 0}},
        {{0}},
        {{0, 0}, {0, 0}},
        {{0, 1}, {1, 0}},                           // walled off
        {{0, 0, 0}, {0, 1, 0}, {0, 0, 0}},          // wall in the middle
        {{0, 0, 0, 0}},                             // single row
        {{0}, {0}, {0}},                            // single column
        {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}},          // no walls: C(4, 2)
        // Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
        // so (2,2) = (2,1) + (1,2) = 2.
        {{0, 1, 0}, {0, 0, 0}, {1, 0, 0}},
        {},
    };
    const std::vector<int64_t> expecteds = {2, 1, 2, 0, 2, 1, 1, 6, 2, 0};
    int number = 0;
    for (size_t i = 0; i < grids.size(); i++) {
        number++;
        const Grid snapshot = grids[i];
        const int64_t result = countPaths(grids[i]);
        const bool ok = result == expecteds[i] && grids[i] == snapshot;
        check(number, ok, std::format("grid={} | Expected: {}, Got: {}", fmt(grids[i]), expecteds[i], result));
    }

    // Extra: random grids against the full-table oracle.
    number++;
    JavaRandom rng(808);
    std::vector<std::string> bad;
    int reachable = 0;
    for (int round = 0; round < 1000; round++) {
        const int32_t rows = 1 + rng.nextInt(7);
        const int32_t cols = 1 + rng.nextInt(7);
        Grid grid(static_cast<size_t>(rows), std::vector<int32_t>(static_cast<size_t>(cols), 0));
        for (std::vector<int32_t>& row : grid) {
            for (size_t c = 0; c < row.size(); c++) {
                row[c] = rng.nextInt(5) == 0 ? 1 : 0;
            }
        }
        grid[0][0] = 0;
        grid[grid.size() - 1][grid[0].size() - 1] = 0;
        const int64_t result = countPaths(grid);
        if (result > 0) {
            reachable++;
        }
        if (result != countPathsTable(grid)) {
            bad.push_back(fmt(grid));
        }
    }
    std::string badFirst = "[";
    if (!bad.empty()) {
        badFirst += bad[0];
    }
    badFirst += "]";
    check(number, bad.empty() && reachable > 300,
          std::format("1000 seeded random grids match the full-table oracle ({} reachable) | Bad: {}", reachable,
                      badFirst));

    return failures > 0 ? 1 : 0;
}
