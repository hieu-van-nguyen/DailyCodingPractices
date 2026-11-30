/*
 * This problem was asked by Facebook.
 *
 * Given a number in Roman numeral format, convert it to decimal.
 *
 * The values of Roman numerals are as follows:
 *
 * {
 *     'M': 1000,
 *     'D': 500,
 *     'C': 100,
 *     'L': 50,
 *     'X': 10,
 *     'V': 5,
 *     'I': 1
 * }
 *
 * In addition, note that the Roman numeral system uses subtractive notation
 * for numbers such as IV and XL.
 *
 * For the input XIV, for instance, you should return 14
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

static const std::unordered_map<char, int32_t> ROMAN_VALUES = {
    {'M', 1000}, {'D', 500}, {'C', 100}, {'L', 50}, {'X', 10}, {'V', 5}, {'I', 1}};

/**
 * Scan from the right, remembering the largest symbol value seen so far. A symbol smaller than that value is
 * subtracted (the subtractive notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going right to
 * left means everything to the right is already known, so a single pass suffices.
 *
 * Only the seven symbols are checked: the result for non-canonical numerals like "IIII" or "VX" is
 * whatever the rule above yields, and the function does not verify that the input is a properly formed
 * numeral. Lower-case or unknown characters, and the empty string (or null), throw
 * std::invalid_argument. The total is an int64_t, so even absurdly long numerals cannot overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t romanToDecimal(const std::string& numeral) {
    if (numeral.empty()) {
        throw std::invalid_argument("numeral must not be empty");
    }

    int64_t total = 0;
    int32_t previous = 0;
    for (std::size_t i = numeral.size(); i-- > 0;) {
        const char symbol = numeral[i];
        const auto it = ROMAN_VALUES.find(symbol);
        if (it == ROMAN_VALUES.end()) {
            throw std::invalid_argument(std::format("invalid Roman numeral symbol '{}'", symbol));
        }
        const int32_t value = it->second;
        total += value >= previous ? value : -value;
        previous = std::max(previous, value);
    }
    return total;
}

/** The Java null argument: always rejected. */
static int64_t romanToDecimal(std::nullptr_t) {
    throw std::invalid_argument("numeral must not be empty");
}

/** Independent encoder (greedy over the standard value table) used by the round-trip test. */
static std::string decimalToRoman(int32_t number) {
    const int32_t values[] = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
    const char* const symbols[] = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
    std::string sb;
    for (std::size_t i = 0; i < std::size(values); ++i) {
        const int32_t count = number / values[i];
        number %= values[i];
        for (int32_t c = 0; c < count; ++c) {
            sb += symbols[i];
        }
    }
    return sb;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
        return false;
    } catch (const E&) {
        return true;
    }
}

template <class T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static bool throwsIllegalArgument(const std::optional<std::string>& text) {
    return throwsAs<std::invalid_argument>([&] {
        if (text.has_value()) {
            (void)romanToDecimal(*text);
        } else {
            (void)romanToDecimal(nullptr);
        }
    });
}

int main() {
    const std::vector<std::string> numerals = {"XIV", "I", "III", "IV", "IX", "LVIII", "XL", "XC", "CD", "CM",
                                               "MCMXCIV", "MMXXVI", "MMMCMXCIX"};
    const std::vector<int64_t> expecteds = {14, 1, 3, 4, 9, 58, 40, 90, 400, 900, 1994, 2026, 3999};

    int testNumber = 0;
    for (std::size_t i = 0; i < numerals.size(); ++i) {
        ++testNumber;
        const int64_t result = romanToDecimal(numerals[i]);
        check(testNumber, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", numerals[i], expecteds[i], result));
    }

    ++testNumber;
    std::vector<int32_t> bad;
    for (int32_t n = 1; n < 4000; ++n) {
        if (romanToDecimal(decimalToRoman(n)) != n) {
            bad.push_back(n);
        }
    }
    const auto shown = static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size()));
    check(testNumber, bad.empty(),
          "round trip for every number 1..3999 | Bad: " + fmt(std::vector<int32_t>(bad.begin(), bad.begin() + shown)));

    const std::vector<std::string> invalid = {"", "ABC", "xiv"};
    for (const std::string& text : invalid) {
        ++testNumber;
        check(testNumber, throwsIllegalArgument(text), "'" + text + "' raises IllegalArgumentException");
    }

    ++testNumber;
    check(testNumber, throwsIllegalArgument(std::nullopt), "null raises IllegalArgumentException");

    ++testNumber;
    check(testNumber, romanToDecimal("IIII") == 4 && romanToDecimal("VX") == 5,
          "non-canonical numerals are not rejected: IIII = 4, VX = 5 (the single right-to-left rule)");

    ++testNumber;
    const int64_t big = romanToDecimal(std::string(3'000'000, 'M'));
    check(testNumber, big == 3'000'000'000LL, "3,000,000 M's = 3000000000 (the total does not overflow an int)");

    return failures > 0 ? 1 : 0;
}
