/*
 * This problem was asked by Uber.
 *
 * Given an array of integers, return a new array such that each element at
 * index i of the new array is the product of all the numbers in the original
 * array except the one at i.
 *
 * For example, if our input was [1, 2, 3, 4, 5], the expected output would be
 * [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
 * would be [2, 3, 6].
 *
 * Follow-up: what if you can't use division?
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Stand-in for Java's BigInteger. The products here are exact in a signed __int128; once a product outgrows
 * 127 bits it is tracked only as "huge" (a nonzero value of magnitude >= 2^127). That is all the algorithm needs:
 * multiplying a huge value by 0 gives exactly 0 again, and a huge value times any nonzero integer can never fit in
 * an int64_t, so every answer stays exact (or is reported as overflowing) just like with BigInteger.
 */
struct Wide {
    __int128 value = 1;
    bool huge = false;

    bool isZero() const { return !huge && value == 0; }

    Wide times(int64_t x) const {
        if (x == 0 || isZero()) {
            return Wide{0, false};
        }
        if (huge) {
            return *this;
        }
        Wide out;
        if (__builtin_mul_overflow(value, static_cast<__int128>(x), &out.value)) {
            out.huge = true;
        }
        return out;
    }

    Wide times(const Wide& other) const {
        if (isZero() || other.isZero()) {
            return Wide{0, false};
        }
        if (huge || other.huge) {
            return Wide{0, true};
        }
        Wide out;
        if (__builtin_mul_overflow(value, other.value, &out.value)) {
            out.huge = true;
        }
        return out;
    }

    // BigInteger.longValueExact
    int64_t longValueExact() const {
        if (huge || value > std::numeric_limits<int64_t>::max() || value < std::numeric_limits<int64_t>::min()) {
            throw std::overflow_error("BigInteger out of long range");
        }
        return static_cast<int64_t>(value);
    }
};

}  // namespace

/**
 * No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
 * the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
 *
 * <p>Values are int64_t. Python integers never overflow, so the products are computed exactly (in-file Wide type,
 * a signed __int128 with a "huge" marker standing in for BigInteger) and each answer is converted back with
 * longValueExact: an answer that does not fit in an int64_t throws std::overflow_error (ArithmeticException)
 * instead of silently wrapping (an intermediate product that is too big does not matter when the final answer, for
 * example one multiplied by a zero, fits).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1) extra (output array not counted)
 */
std::vector<int64_t> productExceptSelf(const std::vector<int64_t>& nums) {
    const size_t n = nums.size();
    std::vector<Wide> result(n);

    Wide prefix;
    for (size_t i = 0; i < n; i++) {
        result[i] = prefix;
        prefix = prefix.times(nums[i]);
    }

    Wide suffix;
    for (size_t i = n; i-- > 0;) {
        result[i] = result[i].times(suffix);
        suffix = suffix.times(nums[i]);
    }

    std::vector<int64_t> answer(n);
    for (size_t i = 0; i < n; i++) {
        answer[i] = result[i].longValueExact();
    }
    return answer;
}

// --- Test Suite ---

// Java's Arrays.toString: [1, 2, 3]
static std::string fmt(const std::vector<int64_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += ']';
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int64_t>> inputs = {
        {1, 2, 3, 4, 5},
        {3, 2, 1},
        {1, 1},
        {0, 4, 3},              // single zero
        {0, 4, 0},              // two zeros
        {-1, 2, -3},            // negative numbers
    };
    const std::vector<std::vector<int64_t>> expected = {
        {120, 60, 40, 30, 24},
        {2, 3, 6},
        {1, 1},
        {12, 0, 0},
        {0, 0, 0},
        {-6, 3, -2},
    };

    for (size_t i = 0; i < inputs.size(); i++) {
        const std::vector<int64_t> result = productExceptSelf(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expected[i]), fmt(result)));
    }

    int number = static_cast<int>(inputs.size()) + 1;
    const int64_t big = int64_t{1} << 40;
    bool threw = false;
    try {
        productExceptSelf({big, big, 3});
    } catch (const std::overflow_error&) {
        threw = true;
    }
    check(number++, threw, "an answer beyond the long range throws ArithmeticException instead of wrapping around");

    check(number++, productExceptSelf({big, big, 5, 0, 0}) == std::vector<int64_t>{0, 0, 0, 0, 0},
          "two zeros make every answer 0 even though intermediate products exceed the long range (exact BigInteger arithmetic)");

    const std::vector<int64_t> large = {int64_t{1} << 20, int64_t{1} << 20, int64_t{1} << 20};
    check(number++, productExceptSelf(large) == std::vector<int64_t>{int64_t{1} << 40, int64_t{1} << 40, int64_t{1} << 40},
          "large but representable answers are exact");

    return failures > 0 ? 1 : 0;
}
