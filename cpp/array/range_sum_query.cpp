/*
 * This problem was asked by Goldman Sachs.
 *
 * Given a list of numbers L, implement a method sum(i, j) which returns
 * the sum from the sublist L[i:j] (including i, excluding j).
 *
 * For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
 * sum([2, 3]), which is 5.
 *
 * You can assume that you can do some pre-processing. sum() should be
 * optimized over the pre-processing step.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Pre-processing builds prefix sums: prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
 * sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long the range is.
 *
 * <p>Bounds follow Python slice semantics (not exceptions): indices are clamped to [0, L.size()] and an
 * empty or reversed range sums to 0. The original array is not kept (the prefix sums are a copy of the
 * information), so later changes to it don't affect results. Sums are int64_t.
 *
 * <p>Time Complexity: O(n) pre-processing, O(1) per sum()
 * <p>Space Complexity: O(n)
 */
class RangeSum {
public:
    explicit RangeSum(const std::vector<int32_t>& values) : prefix_(values.size() + 1, 0) {
        for (size_t k = 0; k < values.size(); k++) {
            prefix_[k + 1] = prefix_[k] + values[k];
        }
    }

    /** Sum of L[i:j] (including i, excluding j), with i and j clamped to [0, L.size()]; empty/reversed gives 0. */
    int64_t sum(int32_t i, int32_t j) const {
        const auto n = static_cast<int32_t>(prefix_.size()) - 1;
        i = std::max(0, std::min(i, n));
        j = std::max(0, std::min(j, n));
        if (i >= j) {
            return 0;
        }
        return prefix_[static_cast<size_t>(j)] - prefix_[static_cast<size_t>(i)];
    }

private:
    std::vector<int64_t> prefix_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<int32_t> values = {1, 2, 3, 4, 5};
    const RangeSum rs(values);

    struct Case {
        int32_t i;
        int32_t j;
        int64_t want;
        std::string label;
    };
    const std::vector<Case> cases = {
        {1, 3, 5, "prompt example sum([2, 3])"},
        {0, 5, 15, "full range"},
        {0, 0, 0, "empty range"},
        {2, 2, 0, "empty range in the middle"},
        {4, 5, 5, "last element"},
        {0, 1, 1, "first element"},
        {3, 1, 0, "reversed range"},
        {-2, 2, 3, "negative start clamps to 0, like a slice"},
        {3, 99, 9, "end beyond the list clamps to len(L)"},
    };
    int number = 0;
    for (const Case& c : cases) {
        number++;
        const int64_t result = rs.sum(c.i, c.j);
        check(number, result == c.want,
              std::format("sum({}, {}) {} | Expected: {}, Got: {}", c.i, c.j, c.label, c.want, result));
    }

    number++;
    const RangeSum empty{std::vector<int32_t>{}};
    check(number, empty.sum(0, 0) == 0 && empty.sum(0, 5) == 0, "empty list");

    number++;
    const RangeSum neg{std::vector<int32_t>{5, -3, 2, -8, 4}};
    const bool ok = neg.sum(0, 5) == 0 && neg.sum(1, 4) == -9 && neg.sum(3, 4) == -8;
    check(number, ok, "negative values");

    number++;
    std::vector<int32_t> source = {1, 2, 3};
    const RangeSum snapshotRs(source);
    source[0] = 100;
    check(number, snapshotRs.sum(0, 3) == 6, "later edits to the source list don't change results");

    return failures > 0 ? 1 : 0;
}
