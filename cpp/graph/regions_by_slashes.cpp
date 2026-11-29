/*
 * This problem was asked by Uber.
 *
 * You are given a 2-d matrix where each cell consists of either /, \, or an
 * empty space. Write an algorithm that determines into how many regions the
 * slashes divide the space.
 *
 * For example, suppose the input for a three-by-six grid is the following:
 *
 * \    /
 *  \  /
 *   \/
 *
 * Considering the edges of the matrix as boundaries, this divides the grid
 * into three triangles, so you should return 3
 *
 * (C++: the grid is a std::vector<std::string>, one string per row.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

static constexpr int32_t TOP = 0;
static constexpr int32_t RIGHT = 1;
static constexpr int32_t BOTTOM = 2;
static constexpr int32_t LEFT = 3;

static int32_t maxWidth(const std::vector<std::string>& grid) {
    size_t cols = 0;
    for (const std::string& row : grid) {
        cols = std::max(cols, row.size());
    }
    return static_cast<int32_t>(cols);
}

static char charAt(const std::string& row, int32_t c) {
    return static_cast<size_t>(c) < row.size() ? row[static_cast<size_t>(c)] : ' ';
}

// Java's find/union; `union` is a C++ keyword, so the second is called unite.
static size_t findRoot(std::vector<size_t>& parent, size_t x) {
    size_t node = x;
    while (parent[node] != node) {
        parent[node] = parent[parent[node]];
        node = parent[node];
    }
    return node;
}

static void unite(std::vector<size_t>& parent, size_t a, size_t b) {
    parent[findRoot(parent, a)] = findRoot(parent, b);
}

/**
 * Cut every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and left (3).
 * Inside a cell the characters decide which triangles are connected:
 * - ' ' : no wall, all four are one piece;
 * - '/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;
 * - '\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.
 * Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
 * and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
 * outer boundary, so nothing outside is counted. The regions are then the connected components of the
 * triangles, counted with union-find.
 *
 * Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
 * the prompt's picture). Any character other than '/', '\' and ' ' throws std::invalid_argument.
 * An empty grid has 0 regions.
 *
 * Time Complexity: O(R * C * alpha(R * C))
 * Space Complexity: O(R * C)
 */
static int32_t countRegions(const std::vector<std::string>& grid) {
    const int32_t rows = static_cast<int32_t>(grid.size());
    const int32_t cols = maxWidth(grid);
    for (const std::string& row : grid) {
        for (const char ch : row) {
            if (ch != ' ' && ch != '/' && ch != '\\') {
                throw std::invalid_argument("cells must be '/', '\\' or ' '");
            }
        }
    }
    if (rows == 0 || cols == 0) {
        return 0;
    }

    const size_t colCount = static_cast<size_t>(cols);
    std::vector<size_t> parent(4 * static_cast<size_t>(rows) * colCount);
    for (size_t i = 0; i < parent.size(); ++i) {
        parent[i] = i;
    }

    for (size_t r = 0; r < static_cast<size_t>(rows); ++r) {
        for (size_t c = 0; c < colCount; ++c) {
            const size_t base = 4 * (r * colCount + c);
            const char ch = charAt(grid[r], static_cast<int32_t>(c));
            if (ch == ' ') {
                unite(parent, base + TOP, base + RIGHT);
                unite(parent, base + TOP, base + BOTTOM);
                unite(parent, base + TOP, base + LEFT);
            } else if (ch == '/') {
                unite(parent, base + TOP, base + LEFT);
                unite(parent, base + BOTTOM, base + RIGHT);
            } else {
                unite(parent, base + TOP, base + RIGHT);
                unite(parent, base + BOTTOM, base + LEFT);
            }
            if (r + 1 < static_cast<size_t>(rows)) {
                unite(parent, base + BOTTOM, 4 * ((r + 1) * colCount + c) + TOP);
            }
            if (c + 1 < colCount) {
                unite(parent, base + RIGHT, 4 * (r * colCount + c + 1) + LEFT);
            }
        }
    }
    int32_t regions = 0;
    for (size_t x = 0; x < parent.size(); ++x) {
        if (findRoot(parent, x) == x) {
            ++regions;
        }
    }
    return regions;
}

/**
 * Independent oracle: draw each cell as a 3 x 3 block of pixels with the slash drawn as three blocked
 * pixels along a diagonal, then count the 4-connected groups of open pixels with an ordinary flood fill.
 */
static int32_t countRegionsByFloodFill(const std::vector<std::string>& grid) {
    const int32_t rows = static_cast<int32_t>(grid.size());
    const int32_t cols = maxWidth(grid);
    if (rows == 0 || cols == 0) {
        return 0;
    }
    const int32_t height = 3 * rows;
    const int32_t width = 3 * cols;
    std::vector<std::vector<bool>> blocked(static_cast<size_t>(height),
                                           std::vector<bool>(static_cast<size_t>(width), false));
    for (int32_t r = 0; r < rows; ++r) {
        for (int32_t c = 0; c < cols; ++c) {
            const char ch = charAt(grid[static_cast<size_t>(r)], c);
            for (int32_t i = 0; i < 3; ++i) {
                if (ch == '/') {
                    blocked[static_cast<size_t>(3 * r + i)][static_cast<size_t>(3 * c + 2 - i)] = true;
                } else if (ch == '\\') {
                    blocked[static_cast<size_t>(3 * r + i)][static_cast<size_t>(3 * c + i)] = true;
                }
            }
        }
    }
    std::vector<std::vector<bool>> seen(static_cast<size_t>(height),
                                        std::vector<bool>(static_cast<size_t>(width), false));
    int32_t regions = 0;
    const int32_t steps[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int32_t r = 0; r < height; ++r) {
        for (int32_t c = 0; c < width; ++c) {
            if (blocked[static_cast<size_t>(r)][static_cast<size_t>(c)] ||
                seen[static_cast<size_t>(r)][static_cast<size_t>(c)]) {
                continue;
            }
            ++regions;
            seen[static_cast<size_t>(r)][static_cast<size_t>(c)] = true;
            std::vector<std::pair<int32_t, int32_t>> stack;
            stack.emplace_back(r, c);
            while (!stack.empty()) {
                const std::pair<int32_t, int32_t> cell = stack.back();
                stack.pop_back();
                for (const auto& step : steps) {
                    const int32_t ny = cell.first + step[0];
                    const int32_t nx = cell.second + step[1];
                    if (0 <= ny && ny < height && 0 <= nx && nx < width &&
                        !blocked[static_cast<size_t>(ny)][static_cast<size_t>(nx)] &&
                        !seen[static_cast<size_t>(ny)][static_cast<size_t>(nx)]) {
                        seen[static_cast<size_t>(ny)][static_cast<size_t>(nx)] = true;
                        stack.emplace_back(ny, nx);
                    }
                }
            }
        }
    }
    return regions;
}

// --- Java's java.util.Random (48-bit LCG), so seeded tests reproduce Java's exact streams ---

class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;;) {
            r = u % bound;
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's TreeSet<Integer>.toString: [1, 2, 3]. */
static std::string fmt(const std::set<int32_t>& values) {
    std::string out = "[";
    bool first = true;
    for (const int32_t v : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(v);
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> promptGrid = {"\\    /", " \\  / ", "  \\/  "};
    int32_t result = countRegions(promptGrid);
    check(1, result == 3, std::format("prompt example (a V of slashes) | Expected: 3, Got: {}", result));

    const std::vector<std::string> trimmed = {"\\    /", " \\  /", "  \\/"};
    check(2, countRegions(trimmed) == 3, "the same picture with trailing blanks stripped is padded back to width 6");

    const std::vector<std::string> names = {"empty grid",
                                            "one blank cell",
                                            "one slash splits its cell",
                                            "one backslash splits its cell",
                                            "all blank 3 x 3",
                                            "a diamond of four slashes",
                                            "four parallel slashes",
                                            "an X: four triangles meeting in the middle",
                                            "a lone row of slashes"};
    const std::vector<std::vector<std::string>> grids = {{}, {" "}, {"/"}, {"\\"}, {"   ", "   ", "   "},
                                                         {"/\\", "\\/"}, {"//", "//"}, {"\\/", "/\\"}, {"/ /"}};
    const std::vector<int32_t> expecteds = {0, 1, 2, 2, 1, 5, 4, 4, 3};
    int number = 2;
    for (size_t i = 0; i < names.size(); ++i) {
        ++number;
        result = countRegions(grids[i]);
        const int32_t oracle = countRegionsByFloodFill(grids[i]);
        check(number, result == expecteds[i] && expecteds[i] == oracle,
              std::format("{} | Expected: {}, Got: {}, flood fill: {}", names[i], expecteds[i], result, oracle));
    }

    ++number;
    int accepted = 0;
    const std::vector<std::vector<std::string>> badGrids = {{"a"}, {"/ x"}};
    for (const auto& badGrid : badGrids) {
        try {
            countRegions(badGrid);
            ++accepted;
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted == 0, std::format("other characters raise IllegalArgumentException | Accepted: {}", accepted));

    ++number;
    JavaRandom rng(119);
    const std::string alphabet = " /\\";
    int bad = 0;
    std::set<int32_t> seen;
    for (int round = 0; round < 1500; ++round) {
        const int32_t rows = 1 + rng.nextInt(5);
        const int32_t cols = 1 + rng.nextInt(6);
        std::vector<std::string> grid(static_cast<size_t>(rows));
        for (std::string& line : grid) {
            std::string row;
            for (int32_t c = 0; c < cols; ++c) {
                row.push_back(alphabet[static_cast<size_t>(rng.nextInt(3))]);
            }
            line = row;
        }
        const int32_t regions = countRegions(grid);
        seen.insert(regions);
        if (regions != countRegionsByFloodFill(grid)) {
            ++bad;
        }
    }
    check(number, bad == 0 && seen.size() >= 6,
          std::format("1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: {}) | Bad: {}",
                      fmt(seen), bad));

    return failures > 0 ? 1 : 0;
}
