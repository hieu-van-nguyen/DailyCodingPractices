/*
 * This problem was asked by LinkedIn.
 *
 * Given a string, return whether it represents a number. Here are the
 * different kinds of numbers:
 *
 * - "10", a positive integer
 * - "-10", a negative integer
 * - "10.1", a positive real number
 * - "-10.1", a negative real number
 * - "1e5", a number in scientific notation
 *
 * And here are examples of non-numbers:
 *
 * - "a"
 * - "x 1"
 * - "a -2"
 * - "-"
 */

#include <cstddef>
#include <format>
#include <iostream>
#include <string>
#include <vector>

static bool isDigit(char c) {
    return c >= '0' && c <= '9';
}

/**
 * Hand-written scanner for: [sign] digits-with-optional-dot [e [sign] digits].
 *
 * Decisions where the prompt is silent: a leading '+' is allowed; "5." and ".5" are numbers but "." alone
 * is not (at least one digit must appear around the dot); 'e' or 'E' must be followed by an optionally signed
 * run of at least one digit; no whitespace is tolerated. Only the ASCII digits 0-9 count (not other Unicode
 * digits; the string is UTF-8 bytes, and every byte of a multi-byte sequence is non-ASCII). The scanner is
 * deliberately not strtod, which would also accept things like "inf", "nan", "0x1p3" and leading whitespace.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static bool isNumber(const std::string& s) {
    std::size_t i = 0;
    const std::size_t n = s.size();

    if (i < n && (s[i] == '+' || s[i] == '-')) {
        ++i;
    }

    int digitsBefore = 0;
    while (i < n && isDigit(s[i])) {
        ++i;
        ++digitsBefore;
    }

    int digitsAfter = 0;
    if (i < n && s[i] == '.') {
        ++i;
        while (i < n && isDigit(s[i])) {
            ++i;
            ++digitsAfter;
        }
    }

    if (digitsBefore + digitsAfter == 0) {
        return false;
    }

    if (i < n && (s[i] == 'e' || s[i] == 'E')) {
        ++i;
        if (i < n && (s[i] == '+' || s[i] == '-')) {
            ++i;
        }
        int exponentDigits = 0;
        while (i < n && isDigit(s[i])) {
            ++i;
            ++exponentDigits;
        }
        if (exponentDigits == 0) {
            return false;
        }
    }

    return i == n;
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
    const std::vector<std::string> valid = {"10", "-10", "10.1", "-10.1", "1e5", "+3", "5.", ".5", "1e+5", "-1.5E-3", "0"};
    const std::vector<std::string> invalid = {"a", "x 1", "a -2", "-", "", ".", " 1", "1 ", "1e", "e5", "1e5.5",
                                              "--1", "1_0", "inf", "nan", "+.", "1.2.3", "-e3", "1e-"};

    int testNumber = 0;
    for (const std::string& s : valid) {
        ++testNumber;
        bool result = isNumber(s);
        check(testNumber, result, std::format("isNumber(\"{}\") | Expected: true, Got: {}", s, result));
    }

    for (const std::string& s : invalid) {
        ++testNumber;
        bool result = isNumber(s);
        check(testNumber, !result, std::format("isNumber(\"{}\") | Expected: false, Got: {}", s, result));
    }

    // Java-specific: Unicode digits and Java's own float syntax are not numbers here.
    ++testNumber;
    check(testNumber,
          !isNumber("\u0661\u0662") && !isNumber("1d") && !isNumber("0x10") && !isNumber("Infinity") &&
              !isNumber("NaN") && !isNumber("1f"),
          "non-ASCII digits and Java literal syntax (1d, 0x10, Infinity, NaN, 1f) are rejected");

    return failures > 0 ? 1 : 0;
}
