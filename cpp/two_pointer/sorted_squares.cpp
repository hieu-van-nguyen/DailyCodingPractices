/*
 * This problem was asked by Google.
 *
 * Given a sorted list of integers, square the elements and give the output
 * in sorted order.
 *
 * For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * The largest square is always at one of the two ends of the sorted input (the most negative or the most
 * positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value, and
 * write its square into the output from the back toward the front. The input is not modified. Squares are
 * returned as int64_t (Java long), so no int32_t value overflows.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the output
 */
std::vector<int64_t> sortedSquares(const std::vector<int32_t>& nums) {
    std::vector<int64_t> result(nums.size());
    size_t lo = 0;
    size_t hiEnd = nums.size();  // one past the right pointer

    for (size_t write = nums.size(); write-- > 0;) {
        const int64_t left = nums[lo];
        const int64_t right = nums[hiEnd - 1];
        if ((left < 0 ? -left : left) > (right < 0 ? -right : right)) {
            result[write] = left * left;
            lo++;
        } else {
            result[write] = right * right;
            hiEnd--;
        }
    }

    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int/long array. */
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{-9, -2, 0, 2, 3}, {}, {-5}, {-3, -2, -1}, {1, 2, 3},
                                                      {-2, -2, 2, 2}, {-7, -3, 2, 3, 11}};
    const std::vector<std::vector<int64_t>> expecteds = {{0, 4, 4, 9, 81}, {}, {25}, {1, 4, 9}, {1, 4, 9},
                                                         {4, 4, 4, 4}, {4, 9, 9, 49, 121}};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        std::vector<int64_t> result = sortedSquares(inputs[i]);
        check(testNumber, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    testNumber++;
    const std::vector<int32_t> original = {-4, -1, 0, 3};
    const std::vector<int32_t> snapshot = original;
    sortedSquares(original);
    check(testNumber, original == snapshot,
          std::format("input is not modified | Expected: {}, Got: {}", fmt(snapshot), fmt(original)));

    return failures > 0 ? 1 : 0;
}
