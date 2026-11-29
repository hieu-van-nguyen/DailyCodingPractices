/*
 * This problem was asked by Google.
 *
 * In linear algebra, a Toeplitz matrix is one in which the elements on any
 * given diagonal from top left to bottom right are identical.
 *
 * Here is an example:
 *
 * 1 2 3 4 8
 * 5 1 2 3 4
 * 4 5 1 2 3
 * 7 4 5 1 2
 *
 * Write a program to determine whether a given input is a Toeplitz matrix
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
 * and all of its elements are equal exactly when every cell equals the one diagonally above and to its
 * left. So it is enough to compare each cell (except those in the first row and first column, which have no
 * such neighbour) with matrix[r - 1][c - 1]; equality is transitive along the chain.
 *
 * <p>The function is generic (the Python version accepts any comparable values, e.g. strings); elements are
 * compared with operator==.
 *
 * <p>`matrix` is a vector of equally long rows. Empty matrices (no rows or empty rows) have no
 * diagonals to disagree and count as Toeplitz. Rows of different lengths throw
 * std::invalid_argument (Java: IllegalArgumentException), since it would not be a matrix.
 *
 * <p>Time Complexity: O(rows * cols)
 * <p>Space Complexity: O(1)
 */
template <typename T>
bool isToeplitz(const std::vector<std::vector<T>>& matrix) {
    for (const std::vector<T>& row : matrix) {
        if (row.size() != matrix[0].size()) {
            throw std::invalid_argument("all rows must have the same length");
        }
    }
    for (size_t r = 1; r < matrix.size(); r++) {
        for (size_t c = 1; c < matrix[r].size(); c++) {
            if (!(matrix[r][c] == matrix[r - 1][c - 1])) {
                return false;
            }
        }
    }
    return true;
}

/**
 * Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each
 * diagonal holds one value.
 */
template <typename T>
bool isToeplitzByDiagonals(const std::vector<std::vector<T>>& matrix) {
    std::map<int32_t, std::set<T>> diagonals;
    for (size_t r = 0; r < matrix.size(); r++) {
        for (size_t c = 0; c < matrix[r].size(); c++) {
            diagonals[static_cast<int32_t>(r) - static_cast<int32_t>(c)].insert(matrix[r][c]);
        }
    }
    for (const auto& entry : diagonals) {
        if (entry.second.size() != 1) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams.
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
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
                break;
            }
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

using IntMatrix = std::vector<std::vector<int32_t>>;

static int caseNumber = 2;

template <typename T>
static void checkCase(const std::string& name, const std::vector<std::vector<T>>& matrix, bool expected) {
    caseNumber++;
    const bool result = isToeplitz(matrix);
    check(caseNumber, result == expected && result == isToeplitzByDiagonals(matrix),
          std::format("{} | Expected: {}, Got: {}", name, expected, result));
}

int main() {
    const IntMatrix prompt = {
        {1, 2, 3, 4, 8},
        {5, 1, 2, 3, 4},
        {4, 5, 1, 2, 3},
        {7, 4, 5, 1, 2},
    };
    check(1, isToeplitz(prompt), "prompt example | Expected: true");

    IntMatrix broken = prompt;
    broken[3][4] = 9;
    check(2, !isToeplitz(broken), "one wrong element on the main diagonal run | Expected: false");

    checkCase<int32_t>("no rows", IntMatrix{}, true);
    checkCase<int32_t>("empty rows", IntMatrix{{}, {}}, true);
    checkCase<int32_t>("single cell", IntMatrix{{7}}, true);
    checkCase<int32_t>("single row", IntMatrix{{1, 2, 3}}, true);
    checkCase<int32_t>("single column", IntMatrix{{1}, {2}, {3}}, true);
    checkCase<int32_t>("constant matrix", IntMatrix{{4, 4}, {4, 4}, {4, 4}}, true);
    checkCase<int32_t>("identity-like", IntMatrix{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}, true);
    checkCase<int32_t>("constant along anti-diagonals only", IntMatrix{{1, 2, 3}, {2, 3, 4}}, false);
    checkCase<int32_t>("corner mismatch", IntMatrix{{1, 2}, {3, 4}}, false);
    checkCase<int32_t>("different value only far down",
                       IntMatrix{{1, 2, 3}, {4, 1, 2}, {5, 4, 1}, {6, 5, 9}}, false);
    checkCase<std::string>("strings",
                           std::vector<std::vector<std::string>>{{"a", "b"}, {"c", "a"}}, true);

    int number = caseNumber + 1;
    try {
        isToeplitz(IntMatrix{{1, 2}, {3}});
        check(number, false, "ragged rows | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "rows of different lengths raise IllegalArgumentException");
    }

    number++;
    JavaRandom rng(128);
    int bad = 0;
    int positives = 0;
    int negatives = 0;
    for (int round = 0; round < 2000; round++) {
        const int32_t rows = rng.nextInt(6);
        const int32_t cols = rng.nextInt(6);
        IntMatrix matrix(static_cast<size_t>(rows), std::vector<int32_t>(static_cast<size_t>(cols), 0));
        if (rng.nextDouble() < 0.5) {
            std::vector<int32_t> first(static_cast<size_t>(rows + cols));  // build a genuine Toeplitz matrix from its diagonals
            for (int32_t& value : first) {
                value = rng.nextInt(3);
            }
            for (int32_t r = 0; r < rows; r++) {
                for (int32_t c = 0; c < cols; c++) {
                    matrix[static_cast<size_t>(r)][static_cast<size_t>(c)] = first[static_cast<size_t>(r - c + cols)];
                }
            }
            if (rows > 0 && cols > 0 && rng.nextDouble() < 0.5) {
                // sometimes damage one cell (Java evaluates row index, column index, then the value)
                const int32_t damagedRow = rng.nextInt(rows);
                const int32_t damagedCol = rng.nextInt(cols);
                matrix[static_cast<size_t>(damagedRow)][static_cast<size_t>(damagedCol)] = rng.nextInt(3);
            }
        } else {
            for (int32_t r = 0; r < rows; r++) {
                for (int32_t c = 0; c < cols; c++) {
                    matrix[static_cast<size_t>(r)][static_cast<size_t>(c)] = rng.nextInt(3);
                }
            }
        }
        const bool result = isToeplitz(matrix);
        if (result) {
            positives++;
        } else {
            negatives++;
        }
        if (result != isToeplitzByDiagonals(matrix)) {
            bad++;
        }
    }
    const bool ok = bad == 0 && positives > 200 && negatives > 200;
    check(number, ok,
          std::format("2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle "
                      "({} Toeplitz, {} not) | Bad: {}",
                      positives, negatives, bad));

    return failures > 0 ? 1 : 0;
}
