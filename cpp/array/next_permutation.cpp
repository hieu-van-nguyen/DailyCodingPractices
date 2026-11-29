/*
 * This problem was asked by Palantir.
 *
 * Given a number represented by a list of digits, find the next greater
 * permutation of a number, in terms of lexicographic ordering. If there is
 * not a greater permutation possible, return the permutation with the
 * lowest value/ordering.
 *
 * For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
 * should return [2,1,3]. The list [3,2,1] should return [1,2,3].
 *
 * Can you perform the operation without allocating extra memory
 * (disregarding the input memory)?
 *
 * This problem was asked by IBM.
 *
 * Given an integer, find the next permutation of it in absolute order. For
 * example, given 48975, the next permutation would be 49578.
 *
 * (Same algorithm on the integer's digits: `nextPermutationOfInteger`.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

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

std::string fmt(const std::optional<int64_t>& value) {
    return value ? std::to_string(*value) : "null";
}

}  // namespace

/**
 * In place, O(1) extra space:
 * 1. Scan from the right to find the first index i where digits[i] < digits[i + 1] (the first place the
 *    sequence stops being non-increasing from the right). Everything right of i is currently the highest possible
 *    arrangement for those digits, so if no such i exists, the whole array is the highest permutation -- reverse it
 *    entirely to wrap around to the lowest.
 * 2. Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
 *    digits[i], swap them in (this is the smallest valid increase at position i).
 * 3. Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest arrangement
 *    (non-decreasing), giving the smallest possible permutation greater than the input.
 *
 * Mutates `digits` in place and also returns a reference to the same vector for convenience.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
std::vector<int32_t>& nextPermutation(std::vector<int32_t>& digits) {
    const int32_t n = static_cast<int32_t>(digits.size());
    int32_t i = n - 2;
    while (i >= 0 && digits[i] >= digits[i + 1]) {
        --i;
    }

    if (i >= 0) {
        int32_t j = n - 1;
        while (digits[j] <= digits[i]) {
            --j;
        }
        std::swap(digits[i], digits[j]);
    }

    for (int32_t lo = i + 1, hi = n - 1; lo < hi; ++lo, --hi) {
        std::swap(digits[lo], digits[hi]);
    }
    return digits;
}

/**
 * The smallest integer greater than n that uses exactly the same digits, or std::nullopt if n is already the
 * largest arrangement (for example 321, or a single digit). Unlike the array version this does not wrap around:
 * the lowest arrangement can start with 0 and so isn't a sensible integer. Negative input throws
 * std::invalid_argument. (Python ints are unbounded; here a result that does not fit in an int64_t throws
 * std::overflow_error, Java's ArithmeticException.)
 *
 * Time Complexity: O(d), d = number of digits
 * Space Complexity: O(d)
 */
std::optional<int64_t> nextPermutationOfInteger(int64_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    const std::string text = std::to_string(n);
    std::vector<int32_t> digits(text.size());
    for (std::size_t k = 0; k < digits.size(); ++k) {
        digits[k] = text[k] - '0';
    }
    int32_t i = static_cast<int32_t>(digits.size()) - 2;
    while (i >= 0 && digits[i] >= digits[i + 1]) {
        --i;
    }
    if (i < 0) {
        return std::nullopt;
    }
    nextPermutation(digits);
    int64_t result = 0;
    for (const int32_t d : digits) {
        int64_t scaled = 0;
        if (__builtin_mul_overflow(result, static_cast<int64_t>(10), &scaled) ||
            __builtin_add_overflow(scaled, static_cast<int64_t>(d), &result)) {
            throw std::overflow_error("long overflow");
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

/** Oracle helper: collects every permutation of the characters that is a valid integer (no leading zero). */
static void permute(std::string& chars, std::size_t k, std::set<int64_t>& out) {
    if (k == chars.size()) {
        if (chars[0] != '0' || chars.size() == 1) {
            out.insert(std::stoll(chars));
        }
        return;
    }
    for (std::size_t i = k; i < chars.size(); ++i) {
        std::swap(chars[k], chars[i]);
        permute(chars, k + 1, out);
        std::swap(chars[k], chars[i]);
    }
}

int main() {
    std::vector<std::vector<int32_t>> inputs = {{1, 2, 3}, {1, 3, 2}, {3, 2, 1}, {1, 1, 5}, {1}, {2, 3, 1}};
    const std::vector<std::vector<int32_t>> expected = {{1, 3, 2}, {2, 1, 3}, {1, 2, 3}, {1, 5, 1}, {1}, {3, 1, 2}};
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        std::vector<int32_t>& original = inputs[i];
        std::vector<int32_t>& result = nextPermutation(original);
        const bool mutatedInPlace = &result == &original;
        check(static_cast<int>(i) + 1, result == expected[i] && mutatedInPlace,
              std::format("Expected: {}, Got: {} | In-place: {}", fmt(expected[i]), fmt(result), mutatedInPlace));
    }

    int number = static_cast<int>(inputs.size());
    const std::vector<int64_t> integerInputs = {48975, 123, 132, 321, 7, 1000, 115, 120, 99};
    const std::vector<std::optional<int64_t>> integerExpected = {
        49578, 132, 213, std::nullopt, std::nullopt, std::nullopt, 151, 201, std::nullopt};
    for (std::size_t i = 0; i < integerInputs.size(); ++i) {
        ++number;
        const std::optional<int64_t> result = nextPermutationOfInteger(integerInputs[i]);
        check(number, result == integerExpected[i],
              std::format("integer {} | Expected: {}, Got: {}", integerInputs[i], fmt(integerExpected[i]), fmt(result)));
    }

    ++number;
    std::vector<int32_t> bad;
    for (int32_t n = 0; n < 2000; ++n) {
        std::set<int64_t> perms;
        std::string chars = std::to_string(n);
        permute(chars, 0, perms);
        std::optional<int64_t> oracle;
        for (const int64_t m : perms) {
            if (m > n && (!oracle || m < *oracle)) {
                oracle = m;
            }
        }
        if (nextPermutationOfInteger(n) != oracle) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(),
          "every integer 0..1999 matches a brute-force permutation oracle | Bad: " +
              fmt(std::vector<int32_t>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(5, bad.size())))));

    ++number;
    bool threw = false;
    try {
        (void)nextPermutationOfInteger(-5);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "negative input raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
