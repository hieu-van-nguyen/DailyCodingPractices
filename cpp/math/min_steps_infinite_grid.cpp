/*
 * This problem was asked by Google.
 *
 * You are in an infinite 2D grid where you can move in any of the 8
 * directions:
 *
 * (x,y) to
 *    (x+1, y),
 *    (x - 1, y),
 *    (x, y+1),
 *    (x, y-1),
 *    (x-1, y-1),
 *    (x+1,y+1),
 *    (x-1,y+1),
 *    (x+1,y-1)
 *
 * You are given a sequence of points and the order in which you need to
 * cover the points. Give the minimum number of steps in which you can
 * achieve it. You start from the first point.
 *
 * Example:
 *
 * Input: [(0, 0), (1, 1), (1, 2)]
 * Output: 2
 *
 * It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
 * move from (1, 1) to (1, 2).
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
 * With diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
 * max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
 * then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
 * obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
 * no steps. Each point is an {x, y} pair (otherwise std::invalid_argument); coordinate
 * differences are computed in int64_t, and the total uses an overflow-checked add (std::overflow_error,
 * like Math.addExact) so it cannot silently overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t minSteps(const std::vector<std::vector<int32_t>>& points) {
    int64_t total = 0;
    for (const auto& point : points) {
        if (point.size() != 2) {
            throw std::invalid_argument("each point must be an {x, y} pair");
        }
    }
    for (std::size_t i = 1; i < points.size(); i++) {
        const int64_t dx = std::abs(static_cast<int64_t>(points[i][0]) - points[i - 1][0]);
        const int64_t dy = std::abs(static_cast<int64_t>(points[i][1]) - points[i - 1][1]);
        if (__builtin_add_overflow(total, std::max(dx, dy), &total)) {
            throw std::overflow_error("long overflow");
        }
    }
    return total;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java Arrays.deepToString text for an int[][]: [[0, 0], [1, 1]]. */
static std::string fmt(const std::vector<std::vector<int32_t>>& points) {
    std::string out = "[";
    for (std::size_t i = 0; i < points.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += "[";
        for (std::size_t j = 0; j < points[i].size(); j++) {
            if (j > 0) {
                out += ", ";
            }
            out += std::to_string(points[i][j]);
        }
        out += "]";
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<std::vector<int32_t>>> inputs = {
        {{0, 0}, {1, 1}, {1, 2}},
        {},
        {{3, 4}},
        {{0, 0}, {0, 0}},                       // repeated point costs nothing
        {{0, 0}, {3, 3}},                       // pure diagonal
        {{0, 0}, {5, 2}},                       // diagonal then straight
        {{0, 0}, {-4, 7}},                      // negative coordinates
        {{0, 0}, {2, 1}, {-1, -3}, {0, 0}},     // revisiting the start
    };
    const std::vector<int64_t> expecteds = {2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3};

    for (std::size_t i = 0; i < inputs.size(); i++) {
        const int64_t result = minSteps(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("points={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    return failures > 0 ? 1 : 0;
}
