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

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

using Matrix = std::vector<std::vector<int32_t>>;

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java file exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Element accessor with signed indices (Java style). */
static int32_t cell(const Matrix& matrix, int32_t i, int32_t j) {
    return matrix[static_cast<size_t>(i)][static_cast<size_t>(j)];
}

/** Number of elements strictly less than value, by a staircase walk. */
static int32_t countBelow(const Matrix& matrix, int32_t value) {
    int32_t count = 0;
    int32_t col = static_cast<int32_t>(matrix[0].size()) - 1;
    for (const std::vector<int32_t>& row : matrix) {
        while (col >= 0 && row[static_cast<size_t>(col)] >= value) {
            col--;
        }
        count += col + 1;
    }
    return count;
}

/** Number of elements <= value, by a staircase walk. */
static int32_t countAtMost(const Matrix& matrix, int32_t value) {
    int32_t count = 0;
    int32_t col = static_cast<int32_t>(matrix[0].size()) - 1;
    for (const std::vector<int32_t>& row : matrix) {
        while (col >= 0 && row[static_cast<size_t>(col)] > value) {
            col--;
        }
        count += col + 1;
    }
    return count;
}

/**
 * Counts elements x with x < low or x > high, where low = M[i1][j1] and high = M[i2][j2]. (The prompt says
 * "and", but no element can be both below low and above high unless low > high, so "or" is the only reading
 * that makes the count meaningful.) `includeLow` makes the first test x <= low and `includeHigh`
 * makes the second x >= high. With both flags left false (the defaults) the boundaries are strict:
 * x < low or x > high.
 *
 * If the two conditions overlap they cover every element, and the answer is N * M: that happens when
 * low > high, or when low == high and at least one boundary is included.
 *
 * Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
 * elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
 * makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
 *
 * Time Complexity: O(N + M)
 * Space Complexity: O(1)
 */
static int32_t countOutside(const Matrix& matrix, int32_t i1, int32_t j1, int32_t i2, int32_t j2,
                            bool includeLow = false, bool includeHigh = false) {
    if (matrix.empty() || matrix[0].empty()) {
        return 0;
    }
    int32_t low = cell(matrix, i1, j1);
    int32_t high = cell(matrix, i2, j2);
    int32_t total = static_cast<int32_t>(matrix.size() * matrix[0].size());
    if (low > high || (low == high && (includeLow || includeHigh))) {
        return total;
    }

    int32_t below = includeLow ? countAtMost(matrix, low) : countBelow(matrix, low);
    int32_t above = total - (includeHigh ? countBelow(matrix, high) : countAtMost(matrix, high));
    return below + above;
}

/** Index of the first element >= value (number of elements < value). */
static int32_t bisectLeft(const std::vector<int32_t>& row, int32_t value) {
    int32_t lo = 0;
    int32_t hi = static_cast<int32_t>(row.size());
    while (lo < hi) {
        int32_t mid = lo + (hi - lo) / 2;
        if (row[static_cast<size_t>(mid)] < value) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return lo;
}

/** Index of the first element > value (number of elements <= value). */
static int32_t bisectRight(const std::vector<int32_t>& row, int32_t value) {
    int32_t lo = 0;
    int32_t hi = static_cast<int32_t>(row.size());
    while (lo < hi) {
        int32_t mid = lo + (hi - lo) / 2;
        if (row[static_cast<size_t>(mid)] <= value) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return lo;
}

/**
 * The same count using a binary search in every row, O(N log M): each row is sorted, so a binary search
 * tells how many of its elements fall below `low` and above `high`. Preferable when N is small
 * compared with M.
 */
static int32_t countOutsideBisect(const Matrix& matrix, int32_t i1, int32_t j1, int32_t i2, int32_t j2,
                                  bool includeLow, bool includeHigh) {
    int32_t low = cell(matrix, i1, j1);
    int32_t high = cell(matrix, i2, j2);
    int32_t count = 0;
    for (const std::vector<int32_t>& row : matrix) {
        const int32_t length = static_cast<int32_t>(row.size());
        int32_t below = includeLow ? bisectRight(row, low) : bisectLeft(row, low);
        int32_t above = length - (includeHigh ? bisectLeft(row, high) : bisectRight(row, high));
        int32_t overlap = std::max(0, below + above - length);        // counted by both conditions
        count += below + above - overlap;
    }
    return count;
}

/** Independent oracle: look at every element. */
static int32_t countOutsideBruteForce(const Matrix& matrix, int32_t i1, int32_t j1, int32_t i2, int32_t j2,
                                      bool includeLow, bool includeHigh) {
    int32_t low = cell(matrix, i1, j1);
    int32_t high = cell(matrix, i2, j2);
    int32_t count = 0;
    for (const std::vector<int32_t>& row : matrix) {
        for (int32_t x : row) {
            if ((includeLow ? x <= low : x < low) || (includeHigh ? x >= high : x > high)) {
                count++;
            }
        }
    }
    return count;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString for int[][]. */
static std::string fmt(const Matrix& grid) {
    std::string s = "[";
    for (size_t r = 0; r < grid.size(); r++) {
        if (r > 0) {
            s += ", ";
        }
        s += "[";
        for (size_t c = 0; c < grid[r].size(); c++) {
            if (c > 0) {
                s += ", ";
            }
            s += std::to_string(grid[r][c]);
        }
        s += "]";
    }
    return s + "]";
}

int main() {
    const Matrix matrix = {
        {1, 3, 7, 10, 15, 20},
        {2, 6, 9, 14, 22, 25},
        {3, 8, 10, 15, 25, 30},
        {10, 11, 12, 23, 30, 35},
        {20, 25, 30, 35, 40, 45},
    };

    int32_t result = countOutside(matrix, 1, 1, 3, 3);
    check(1, result == 14,
          std::format("prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: {}", result));

    result = countOutside(matrix, 1, 1, 3, 3, true, false);
    check(2, result == 15, std::format("counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: {}", result));

    result = countOutside(matrix, 1, 1, 3, 3, false, true);
    check(3, result == 15, std::format("counting 23 itself also gives 15 | Expected: 15, Got: {}", result));

    result = countOutside(matrix, 1, 1, 3, 3, true, true);
    check(4, result == 16, std::format("counting both boundaries | Expected: 16, Got: {}", result));

    int32_t below = countBelow(matrix, 6);
    check(5, below == 4, std::format("elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: {}", below));

    result = countOutside(matrix, 3, 3, 1, 1);      // low = 23 is above high = 6: conditions overlap
    check(6, result == 30, std::format("inverted range covers every element | Expected: 30, Got: {}", result));

    const Matrix single = {{7}};
    bool ok = countOutside(single, 0, 0, 0, 0) == 0 && countOutside(single, 0, 0, 0, 0, true, false) == 1;
    check(7, ok, "a single element: 0 strictly, 1 once a boundary is included");

    result = countOutside(Matrix{{1, 2, 3, 4, 5}}, 0, 1, 0, 3);     // below 2: {1}; above 4: {5}
    check(8, result == 2, std::format("single row | Expected: 2, Got: {}", result));

    JavaRandom rng(17);
    std::vector<std::string> bad;
    for (int round = 0; round < 400; round++) {
        int32_t n = 1 + rng.nextInt(5);
        int32_t m = 1 + rng.nextInt(5);
        // Rows and columns both sorted: each cell is at least its upper and left neighbours.
        Matrix grid(static_cast<size_t>(n), std::vector<int32_t>(static_cast<size_t>(m), 0));
        for (int32_t r = 0; r < n; r++) {
            for (int32_t c = 0; c < m; c++) {
                int32_t up = r > 0 ? cell(grid, r - 1, c) : 0;
                int32_t left = c > 0 ? cell(grid, r, c - 1) : 0;
                grid[static_cast<size_t>(r)][static_cast<size_t>(c)] = std::max(up, left) + rng.nextInt(4);
            }
        }
        int32_t i1 = rng.nextInt(n);
        int32_t i2 = rng.nextInt(n);
        int32_t j1 = rng.nextInt(m);
        int32_t j2 = rng.nextInt(m);
        for (bool includeLow : {false, true}) {
            for (bool includeHigh : {false, true}) {
                int32_t expected = countOutsideBruteForce(grid, i1, j1, i2, j2, includeLow, includeHigh);
                if (countOutside(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected
                    || countOutsideBisect(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected) {
                    bad.push_back(std::format("{} {},{},{},{} includeLow={} includeHigh={}", fmt(grid), i1, j1, i2, j2,
                                              includeLow, includeHigh));
                }
            }
        }
    }
    check(9, bad.empty(),
          "1600 seeded random sorted matrices (all boundary modes, staircase and bisect) match the oracle | Bad: "
              + (bad.empty() ? std::string("[]") : bad[0]));

    return failures > 0 ? 1 : 0;
}
