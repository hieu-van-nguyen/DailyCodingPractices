/*
 * This question was asked by Google.
 *
 * Given an N by M matrix consisting only of 1's and 0's, find the largest
 * rectangle containing only 1's and return its area.
 *
 * For example, given the following matrix:
 *
 * [[1, 0, 0, 0],
 *  [1, 0, 1, 1],
 *  [1, 0, 1, 1],
 *  [0, 1, 0, 0]]
 *
 * Return 4
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/**
 * Monotonic stack of (start index, height) with increasing heights. When a shorter bar arrives, every taller
 * bar on the stack ends here: pop it and measure the rectangle of its height spanning from its start to the
 * current position, then let the shorter bar inherit the popped bar's start (it extends that far left). A
 * sentinel 0 at the end flushes the stack. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static int32_t largestRectangleInHistogram(const std::vector<int32_t>& heights) {
    int32_t best = 0;
    std::vector<std::pair<int32_t, int32_t>> stack;
    auto n = static_cast<int32_t>(heights.size());
    for (int32_t i = 0; i <= n; ++i) {
        int32_t height = i == n ? 0 : heights[i];
        int32_t start = i;
        while (!stack.empty() && stack.back().second >= height) {
            std::pair<int32_t, int32_t> popped = stack.back();
            stack.pop_back();
            start = popped.first;
            best = std::max(best, popped.second * (i - start));
        }
        stack.emplace_back(start, height);
    }
    return best;
}

/**
 * Treat each row as the floor of a histogram: heights[c] is the number of consecutive 1s ending at the current
 * row in column c. The largest all-1s rectangle has its bottom edge on some row, so the answer is the best
 * histogram rectangle over all rows. An empty matrix (or one with empty rows) gives 0.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(cols)
 */
static int32_t largestRectangle(const std::vector<std::vector<int32_t>>& matrix) {
    if (matrix.empty() || matrix[0].empty()) {
        return 0;
    }
    std::vector<int32_t> heights(matrix[0].size());
    int32_t best = 0;
    for (const std::vector<int32_t>& row : matrix) {
        for (size_t c = 0; c < row.size(); ++c) {
            heights[c] = row[c] == 1 ? heights[c] + 1 : 0;
        }
        best = std::max(best, largestRectangleInHistogram(heights));
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString for an int[][]: [[1, 0], [0, 1]]. */
static std::string fmt(const std::vector<std::vector<int32_t>>& matrix) {
    std::string out = "[";
    for (size_t r = 0; r < matrix.size(); ++r) {
        if (r > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t c = 0; c < matrix[r].size(); ++c) {
            if (c > 0) {
                out += ", ";
            }
            out += std::to_string(matrix[r][c]);
        }
        out += "]";
    }
    return out + "]";
}

int main() {
    using Matrix = std::vector<std::vector<int32_t>>;
    const std::vector<Matrix> matrices = {
        {{1, 0, 0, 0},
         {1, 0, 1, 1},
         {1, 0, 1, 1},
         {0, 1, 0, 0}},                       // the 2x2 block beats the 3x1 column
        {{1, 1, 1, 1, 1}},                    // one wide row
        {{1}, {1}, {1}, {1}, {1}, {1}},       // tall thin rectangle
        {{0, 0}, {0, 0}},
        {{1, 1}, {1, 1}},
        {},
        {{1, 0, 1, 0, 0},
         {1, 0, 1, 1, 1},
         {1, 1, 1, 1, 1},
         {1, 0, 0, 1, 0}},                    // the classic: 2x3 block
        {{1, 1, 0}, {1, 1, 1}, {0, 1, 1}},
    };
    const std::vector<int32_t> expecteds = {4, 5, 6, 0, 4, 0, 6, 4};

    int number = 0;
    for (size_t t = 0; t < matrices.size(); ++t) {
        ++number;
        Matrix matrix = matrices[t];
        Matrix snapshot = matrix;
        int32_t result = largestRectangle(matrix);
        bool ok = result == expecteds[t] && matrix == snapshot;
        check(number, ok, std::format("matrix={} | Expected: {}, Got: {}", fmt(matrix), expecteds[t], result));
    }

    ++number;
    int32_t histogram = largestRectangleInHistogram({2, 1, 5, 6, 2, 3});
    check(number, histogram == 10, std::format("histogram [2,1,5,6,2,3] | Expected: 10, Got: {}", histogram));

    return failures > 0 ? 1 : 0;
}
