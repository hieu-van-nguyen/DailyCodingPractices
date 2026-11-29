/*
 * This problem was asked by Google.
 *
 * You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
 *
 * Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
 *
 * An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
 *
 * Determine the perimeter of this island.
 *
 * For example, given the following matrix:
 *
 * {{0, 1, 1, 0},
 *  {1, 1, 1, 0},
 *  {0, 1, 1, 0},
 *  {0, 0, 1, 0}}
 *
 * Return 14
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <optional>
#include <random>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

using Grid = std::vector<std::vector<int32_t>>;
// Java's int[][] can hold null rows or be null itself; the nearest C++ shape for those bad inputs.
using NullableRow = std::optional<std::vector<int32_t>>;
using NullableGrid = std::optional<std::vector<NullableRow>>;

// Java's exact java.util.Random 48-bit LCG so the seeded tests reproduce Java's streams.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 (int overflow wraps) means "retry"
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Arrays.deepToString for an int[][]: [[0, 1], [1, 0]]
std::string deepToString(const Grid& grid) {
    std::string out = "[";
    for (size_t r = 0; r < grid.size(); ++r) {
        if (r > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t c = 0; c < grid[r].size(); ++c) {
            if (c > 0) {
                out += ", ";
            }
            out += std::to_string(grid[r][c]);
        }
        out += "]";
    }
    return out + "]";
}

std::string joinNames(const std::vector<std::string>& names) {
    std::string out = "[";
    for (size_t i = 0; i < names.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += names[i];
    }
    return out + "]";
}

void validate(const Grid& grid) {
    for (const std::vector<int32_t>& row : grid) {
        if (row.size() != grid[0].size()) {
            throw std::invalid_argument("grid must be a rectangular array of rows");
        }
    }
    for (const std::vector<int32_t>& row : grid) {
        for (int32_t cell : row) {
            if (cell != 0 && cell != 1) {
                throw std::invalid_argument("grid cells must be 0 or 1");
            }
        }
    }
}

int64_t edge(int32_t kind, int32_t r, int32_t c) {
    return ((kind * int64_t{1'000'003} + r) * int64_t{1'000'003}) + c;
}

}  // namespace

/**
 * Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
 * each cell). So `perimeter = 4 * landCells - 2 * adjacentLandPairs`. Only the right and the lower
 * neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
 * promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
 * since it also borders land).
 *
 * The grid must be a rectangle of 0s and 1s, otherwise std::invalid_argument.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
static int64_t islandPerimeter(const Grid& grid) {
    validate(grid);
    int64_t land = 0;
    int64_t pairs = 0;
    for (size_t r = 0; r < grid.size(); ++r) {
        const std::vector<int32_t>& row = grid[r];
        for (size_t c = 0; c < row.size(); ++c) {
            if (row[c] != 0) {
                ++land;
                if (c + 1 < row.size() && row[c + 1] != 0) {
                    ++pairs;
                }
                if (r + 1 < grid.size() && grid[r + 1][c] != 0) {
                    ++pairs;
                }
            }
        }
    }
    return 4 * land - 2 * pairs;
}

/** Java also accepts a null grid or null rows (rejected with std::invalid_argument); same check, then the plain version. */
static int64_t islandPerimeter(const NullableGrid& nullableGrid) {
    if (!nullableGrid) {
        throw std::invalid_argument("grid must be a rectangular array of rows");
    }
    Grid grid;
    for (const NullableRow& row : *nullableGrid) {
        if (!row) {
            throw std::invalid_argument("grid must be a rectangular array of rows");
        }
        grid.push_back(*row);
    }
    return islandPerimeter(grid);
}

/**
 * Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
 * cells); what remains is the boundary.
 */
static int64_t islandPerimeterByEdges(const Grid& grid) {
    std::set<int64_t> edges;
    for (size_t r = 0; r < grid.size(); ++r) {
        for (size_t c = 0; c < grid[r].size(); ++c) {
            if (grid[r][c] != 0) {
                const auto ri = static_cast<int32_t>(r);
                const auto ci = static_cast<int32_t>(c);
                const int64_t drawn[] = {edge(0, ri, ci), edge(0, ri + 1, ci), edge(1, ri, ci), edge(1, ri, ci + 1)};
                for (int64_t e : drawn) {
                    if (!edges.insert(e).second) {
                        edges.erase(e);  // symmetric difference: drawn twice cancels out
                    }
                }
            }
        }
    }
    return static_cast<int64_t>(edges.size());
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static NullableRow row(std::initializer_list<int32_t> values) {
    return std::vector<int32_t>(values);
}

static NullableGrid nullableGrid(std::initializer_list<NullableRow> rows) {
    return std::vector<NullableRow>(rows);
}

int main() {
    const Grid grid = {{0, 1, 1, 0}, {1, 1, 1, 0}, {0, 1, 1, 0}, {0, 0, 1, 0}};
    int64_t result = islandPerimeter(grid);
    check(1, result == 14, std::format("prompt example | Expected: 14, Got: {}", result));

    const std::vector<Grid> grids = {{{1}},
                                     {{1, 1}},
                                     {{1}, {1}},
                                     {{1, 1}, {1, 1}},
                                     {{0, 1, 0}, {1, 1, 1}, {0, 1, 0}},
                                     {{1, 1, 1}},
                                     {{1, 0, 1}},
                                     {{0}},
                                     Grid{},
                                     {{1, 1, 1}, {1, 0, 1}, {1, 1, 1}}};
    const std::vector<int64_t> expecteds = {4, 6, 6, 8, 12, 8, 8, 0, 0, 16};
    int testNumber = 1;
    for (size_t i = 0; i < grids.size(); ++i) {
        ++testNumber;
        result = islandPerimeter(grids[i]);
        check(testNumber, result == expecteds[i] && expecteds[i] == islandPerimeterByEdges(grids[i]),
              std::format("{} | Expected: {}, Got: {}", deepToString(grids[i]), expecteds[i], result));
    }

    ++testNumber;
    // Python also feeds booleans, strings and non-lists; in C++ the nearest bad inputs are ragged rows,
    // out-of-range cell values, null rows and a null grid.
    std::vector<std::string> accepted;
    const std::vector<NullableGrid> badGrids = {
        nullableGrid({row({1, 0}), row({1})}),
        nullableGrid({row({2})}),
        nullableGrid({row({-1})}),
        nullableGrid({row({1, 0}), std::nullopt}),
        std::nullopt,
        nullableGrid({row({0, 1}), row({1, 0, 1})}),
    };
    const std::vector<std::string> badNames = {"ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row"};
    for (size_t i = 0; i < badGrids.size(); ++i) {
        try {
            islandPerimeter(badGrids[i]);
            accepted.push_back(badNames[i]);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, accepted.empty(),
          "ragged grids, other cell values and null grids/rows raise IllegalArgumentException | Accepted: " +
              joinNames(accepted));

    ++testNumber;
    JavaRandom rng(192);
    int bad = 0;
    for (int round = 0; round < 1000; ++round) {
        const auto rows = static_cast<size_t>(1 + rng.nextInt(8));
        const auto cols = static_cast<size_t>(1 + rng.nextInt(8));
        Grid g(rows, std::vector<int32_t>(cols));
        for (std::vector<int32_t>& gridRow : g) {
            for (size_t c = 0; c < cols; ++c) {
                gridRow[c] = rng.nextInt(2);
            }
        }
        if (islandPerimeter(g) != islandPerimeterByEdges(g)) {
            ++bad;
        }
    }
    check(testNumber, bad == 0,
          std::format("1000 seeded random grids equal the edge-cancelling method (also for several "
                      "islands, where it is the total boundary) | Bad: {}",
                      bad));

    ++testNumber;
    const int32_t n = 1000;
    const Grid block(static_cast<size_t>(n), std::vector<int32_t>(static_cast<size_t>(n), 1));
    check(testNumber, islandPerimeter(block) == 4LL * n,
          std::format("a {} x {} block of land in a single pass: perimeter {}", n, n, 4 * n));

    return failures > 0 ? 1 : 0;
}
