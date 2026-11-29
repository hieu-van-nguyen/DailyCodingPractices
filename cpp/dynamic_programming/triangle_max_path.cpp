/*
 * This problem was asked by Google.
 *
 * You are given an array of arrays of integers, where each array
 * corresponds to a row in a triangle of numbers. For example,
 * [[1], [2, 3], [1, 5, 1]] represents the triangle:
 *
 *   1
 *  2 3
 * 1 5 1
 *
 * We define a path in the triangle to start at the top and go down one row
 * at a time to an adjacent value, eventually ending with an entry on the
 * bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
 * of the entries.
 *
 * Write a program that returns the weight of the maximum weight path
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

using Triangle = std::vector<std::vector<int32_t>>;

/**
 * Bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so the best weight
 * starting at (row, j) is its value plus the larger of the two best weights below. Fold the triangle upward
 * one row at a time, keeping only one row of running bests; the single value left at the top is the answer.
 * Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is expected to
 * hold r + 1 entries (a shorter row raises std::out_of_range, Java's ArrayIndexOutOfBoundsException). Sums use
 * int64_t (an overflow beyond the 64-bit range is not detected).
 *
 * Time Complexity: O(n) for n total entries
 * Space Complexity: O(r) for r rows
 */
int64_t maxPathWeight(const Triangle& triangle) {
    if (triangle.empty()) {
        return 0;
    }
    const std::vector<int32_t>& last = triangle.back();
    std::vector<int64_t> best(last.begin(), last.end());
    for (size_t r = triangle.size() - 1; r-- > 0;) {
        const std::vector<int32_t>& row = triangle[r];
        std::vector<int64_t> next(row.size(), 0);
        for (size_t j = 0; j < row.size(); j++) {
            next[j] = row[j] + std::max(best.at(j), best.at(j + 1));
        }
        best = std::move(next);
    }
    return best.at(0);
}

int64_t walk(const Triangle& triangle, size_t row, size_t col) {
    const int64_t value = triangle[row][col];
    if (row == triangle.size() - 1) {
        return value;
    }
    return value + std::max(walk(triangle, row + 1, col), walk(triangle, row + 1, col + 1));
}

/** Independent oracle: enumerate every top-to-bottom path. */
int64_t maxPathWeightBruteForce(const Triangle& triangle) {
    if (triangle.empty()) {
        return 0;
    }
    return walk(triangle, 0, 0);
}

// --- Test Suite ---

/** Java's exact java.util.Random 48-bit LCG. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r; static_cast<int64_t>(u) - (r = u % bound) + m > INT32_MAX; u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Java's Arrays.deepToString form: [[1], [2, 3], [1, 5, 1]]. */
std::string deepToString(const Triangle& triangle) {
    std::string out = "[";
    for (size_t r = 0; r < triangle.size(); r++) {
        if (r > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t c = 0; c < triangle[r].size(); c++) {
            if (c > 0) {
                out += ", ";
            }
            out += std::to_string(triangle[r][c]);
        }
        out += "]";
    }
    return out + "]";
}

/** list.subList(0, min(k, size)) printed Java-style: [a, b]. */
std::string fmtHead(const std::vector<std::string>& values, size_t k) {
    std::string out = "[";
    for (size_t i = 0; i < std::min(k, values.size()); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<Triangle> triangles = {
        {{1}, {2, 3}, {1, 5, 1}},                                  // 1 -> 3 -> 5
        {},
        {{7}},
        {{-1}, {-2, -3}},                                          // all negative: least bad path
        {{3}, {7, 4}, {2, 4, 6}, {8, 5, 9, 3}},                    // 3 + 7 + 4 + 9
        {{1}, {1, 1}, {1, 1, 1}},
        {{5}, {-10, 1}, {-10, -10, 2}},                            // 5 + 1 + 2, greedy right works here
        {{1}, {10, 2}, {1, 1, 100}},                               // greedy would take 10; the right branch wins via 100
    };
    const std::vector<int64_t> expecteds = {9, 0, 7, -3, 23, 3, 8, 103};
    int number = 0;
    for (size_t i = 0; i < triangles.size(); i++) {
        number++;
        const Triangle snapshot = triangles[i];
        const int64_t result = maxPathWeight(triangles[i]);
        const bool ok = result == expecteds[i] && triangles[i] == snapshot;
        check(number, ok, std::format("{} | Expected: {}, Got: {}", deepToString(triangles[i]), expecteds[i], result));
    }

    number++;
    JavaRandom rng(31);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        Triangle triangle(static_cast<size_t>(rng.nextInt(8)));
        for (size_t r = 0; r < triangle.size(); r++) {
            triangle[r].assign(r + 1, 0);
            for (size_t c = 0; c <= r; c++) {
                triangle[r][c] = rng.nextInt(19) - 9;
            }
        }
        if (maxPathWeight(triangle) != maxPathWeightBruteForce(triangle)) {
            bad.push_back(deepToString(triangle));
        }
    }
    check(number, bad.empty(),
          "300 seeded random triangles match the path-enumeration oracle | Bad: " + fmtHead(bad, 1));

    return failures > 0 ? 1 : 0;
}
