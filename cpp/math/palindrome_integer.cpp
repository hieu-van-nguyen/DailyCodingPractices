/*
 * This problem was asked by Palantir.
 *
 * Write a program that checks whether an integer is a palindrome. For
 * example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
 * not convert the integer into a string.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

/**
 * Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
 * digit of n onto reversedHalf until reversedHalf >= n, which happens after half the digits have
 * moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before comparing.
 * Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
 * int64_t, including INT64_MAX).
 *
 * Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
 * either, unless it is 0 itself.
 *
 * Time Complexity: O(log10 n)
 * Space Complexity: O(1)
 */
static bool isPalindromeNumber(int64_t n) {
    if (n < 0 || (n % 10 == 0 && n != 0)) {
        return false;
    }

    int64_t reversedHalf = 0;
    while (n > reversedHalf) {
        reversedHalf = reversedHalf * 10 + n % 10;
        n /= 10;
    }
    return n == reversedHalf || n == reversedHalf / 10;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** The prompt forbids converting to a string in the solution; a string oracle is fine in a test. */
static bool palindromeByString(int64_t n) {
    const std::string s = std::to_string(n);
    return n >= 0 && s == std::string(s.rbegin(), s.rend());
}

/** Java-style list text: [1, 2, 3]. */
static std::string fmt(const std::vector<int64_t>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(list[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<int64_t> inputs = {121, 888, 678, 0, 7, 10, 100, 11, 12, 1221, 12321, 123321, -121, 1000021,
                                         2147447412LL,                // larger than a 32-bit-safe full reversal
                                         1000000000000000001LL};
    const std::vector<bool> expected = {true, true, false, true, true, false, false, true, false, true, true, true,
                                        false, false, true, true};
    int number = 0;
    for (std::size_t i = 0; i < inputs.size(); i++) {
        number++;
        const bool result = isPalindromeNumber(inputs[i]);
        check(number, result == expected[i],
              std::format("n={} | Expected: {}, Got: {}", inputs[i], static_cast<bool>(expected[i]), result));
    }

    number++;
    std::vector<int64_t> bad;
    for (int64_t n = -50; n < 20000; n++) {
        if (isPalindromeNumber(n) != palindromeByString(n)) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(),
          "every integer from -50 to 19999 matches a string-based oracle | Bad: " +
              fmt(std::vector<int64_t>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(5, bad.size())))));

    // Fixed-width extremes must neither overflow nor misreport.
    number++;
    check(number,
          !isPalindromeNumber(std::numeric_limits<int64_t>::max()) &&
              !isPalindromeNumber(std::numeric_limits<int64_t>::min()) &&
              isPalindromeNumber(9'000'000'000'000'000'009LL) &&
              isPalindromeNumber(9'223'372'036'302'763'229LL) == palindromeByString(9'223'372'036'302'763'229LL),
          "extreme long values (Long.MAX_VALUE, Long.MIN_VALUE, 19-digit palindrome) are handled without overflow");

    return failures > 0 ? 1 : 0;
}
