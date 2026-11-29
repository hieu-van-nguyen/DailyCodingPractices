/*
 * This problem was asked by Facebook.
 *
 * Given a list of integers, return the largest product that can be made
 * by multiplying any three integers.
 *
 * For example, if the list is [-10, -10, 5, 2], we should return 500,
 * since that's -10 * -10 * 5.
 *
 * You can assume the list has at least three integers.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

// Java's BigInteger is replaced by signed __int128: the product of three int32 values has magnitude at most
// 2^93, far below the 2^127 limit, and no test needs more.
using Int128 = __int128;

namespace {

std::string toString(Int128 value) {
    if (value == 0) {
        return "0";
    }
    const bool negative = value < 0;
    // Work on the unsigned magnitude so the most negative value cannot overflow.
    unsigned __int128 magnitude = negative ? static_cast<unsigned __int128>(0) - static_cast<unsigned __int128>(value)
                                           : static_cast<unsigned __int128>(value);
    std::string digits;
    while (magnitude != 0) {
        digits.push_back(static_cast<char>('0' + static_cast<int>(magnitude % 10)));
        magnitude /= 10;
    }
    if (negative) {
        digits.push_back('-');
    }
    std::reverse(digits.begin(), digits.end());
    return digits;
}

int bitLength(Int128 value) {
    // Only used for non-negative values (Java's BigInteger.bitLength for a positive number).
    unsigned __int128 magnitude = static_cast<unsigned __int128>(value);
    int bits = 0;
    while (magnitude != 0) {
        ++bits;
        magnitude >>= 1;
    }
    return bits;
}

std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += "]";
    return out;
}

Int128 product(int32_t a, int32_t b, int32_t c) {
    return static_cast<Int128>(a) * static_cast<Int128>(b) * static_cast<Int128>(c);
}

}  // namespace

/**
 * The maximum product of three numbers is either the product of the three largest values, or the product of
 * the two smallest (most negative, so their product is a large positive) values times the single largest
 * value. Sorting makes both candidates O(1) to read off the ends of the array.
 *
 * The input is not modified (a sorted copy is used). The result is an __int128 because the
 * product of three ints can exceed a long (Python's int is arbitrary precision). Fewer than three numbers
 * violates the precondition and throws std::out_of_range (the Python version fails with an
 * IndexError).
 *
 * Time Complexity: O(n log n), dominated by the sort
 * Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
 */
Int128 maxProductOfThree(const std::vector<int32_t>& nums) {
    if (nums.size() < 3) {
        throw std::out_of_range("need at least three numbers, got " + std::to_string(nums.size()));
    }
    std::vector<int32_t> sorted = nums;
    std::sort(sorted.begin(), sorted.end());
    const std::size_t n = sorted.size();
    const Int128 threeLargest = product(sorted[n - 1], sorted[n - 2], sorted[n - 3]);
    const Int128 twoSmallestAndLargest = product(sorted[0], sorted[1], sorted[n - 1]);
    return std::max(threeLargest, twoSmallestAndLargest);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {-10, -10, 5, 2},
        {1, 2, 3},
        {1, 2, 3, 4},
        {-1, -2, -3},         // all negative -- forced to take the least-negative product
        {-5, -6, 1, 2, 3},    // -5 * -6 * 3
        {0, 0, 2, 3},
    };
    const std::vector<int64_t> expected = {500, 6, 24, -6, 90, 0};

    int testNumber = 0;
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        ++testNumber;
        const Int128 result = maxProductOfThree(inputs[i]);
        check(testNumber, result == static_cast<Int128>(expected[i]),
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], toString(result)));
    }

    // Extra Java-specific checks (not in the Python suite): product larger than a long, and the precondition.
    ++testNumber;
    const Int128 huge = maxProductOfThree({INT32_MAX, INT32_MAX, INT32_MAX});
    const Int128 hugeExpected = static_cast<Int128>(INT32_MAX) * INT32_MAX * INT32_MAX;
    check(testNumber, huge == hugeExpected && bitLength(huge) > 63,
          "products beyond the range of a long are computed exactly | Got: " + toString(huge));

    ++testNumber;
    const std::vector<int32_t> original = {3, -1, 2, -4};
    (void)maxProductOfThree(original);
    check(testNumber, original == std::vector<int32_t>({3, -1, 2, -4}), "the input is not reordered");

    ++testNumber;
    try {
        (void)maxProductOfThree({1, 2});
        check(testNumber, false, "fewer than three numbers | Expected: IndexOutOfBoundsException");
    } catch (const std::out_of_range&) {
        check(testNumber, true, "fewer than three numbers raise IndexOutOfBoundsException");
    }

    return failures > 0 ? 1 : 0;
}
