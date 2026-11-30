/*
 * This problem was asked by Dropbox.
 *
 * Spreadsheets often use this alphabetical encoding for its columns: "A",
 * "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
 *
 * Given a column number, return its alphabetical column id. For example,
 * given 1, return "A". Given 27, return "AA"
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
 * followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
 * (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
 *
 * Throws std::invalid_argument for numbers below 1. Takes an int64_t (any value up to
 * INT64_MAX works).
 *
 * Time Complexity: O(log26 number)
 * Space Complexity: O(log26 number)
 */
static std::string columnId(int64_t number) {
    if (number < 1) {
        throw std::invalid_argument("column numbers start at 1");
    }

    std::string letters;
    while (number > 0) {
        int64_t remainder = (number - 1) % 26;
        number = (number - 1) / 26;
        letters.push_back(static_cast<char>('A' + remainder));
    }
    std::reverse(letters.begin(), letters.end());
    return letters;
}

/**
 * The inverse: "AA" -> 27. Used to verify the round trip. Anything other than a non-empty run of letters
 * A-Z throws std::invalid_argument; a column id too large for an int64_t throws
 * std::overflow_error (Java's ArithmeticException).
 */
static int64_t columnNumber(const std::string& column) {
    if (column.empty()) {
        throw std::invalid_argument("column id must be upper-case letters");
    }
    int64_t number = 0;
    for (char letter : column) {
        if (letter < 'A' || letter > 'Z') {
            throw std::invalid_argument("column id must be upper-case letters");
        }
        int64_t scaled = 0;
        if (__builtin_mul_overflow(number, static_cast<int64_t>(26), &scaled)) {
            throw std::overflow_error("long overflow");
        }
        if (__builtin_add_overflow(scaled, static_cast<int64_t>(letter - 'A' + 1), &number)) {
            throw std::overflow_error("long overflow");
        }
    }
    return number;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [1, 2, 3]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    out += "]";
    return out;
}

int main() {
    const std::vector<int64_t> numbers = {1, 2, 26, 27, 28, 52, 53, 702, 703, 704, 16384};     // 16384: the last column of a modern spreadsheet
    const std::vector<std::string> expecteds = {"A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"};

    int testNumber = 0;
    for (std::size_t i = 0; i < numbers.size(); ++i) {
        ++testNumber;
        std::string result = columnId(numbers[i]);
        check(testNumber, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", numbers[i], expecteds[i], result));
    }

    ++testNumber;
    std::vector<int32_t> bad;
    for (int32_t n = 1; n < 20000; ++n) {
        if (columnNumber(columnId(n)) != n) {
            bad.push_back(n);
        }
    }
    const std::vector<int32_t> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())));
    check(testNumber, bad.empty(), "round trip through columnNumber for 1..19999 | Bad: " + fmt(badHead));

    ++testNumber;
    std::vector<std::string> ids;
    for (int32_t n = 1; n < 1000; ++n) {
        ids.push_back(columnId(n));
    }
    bool ok = std::unordered_set<std::string>(ids.begin(), ids.end()).size() == ids.size();
    for (std::size_t i = 0; i + 1 < ids.size() && ok; ++i) {
        const std::string& a = ids[i];
        const std::string& b = ids[i + 1];
        ok = a.size() < b.size() || (a.size() == b.size() && a < b);   // shorter first, then alphabetical
    }
    check(testNumber, ok, "ids are unique and ordered by (length, alphabetical)");

    for (int64_t number : {int64_t{0}, int64_t{-3}}) {
        ++testNumber;
        bool rejected = false;
        try {
            columnId(number);
        } catch (const std::invalid_argument&) {
            rejected = true;
        }
        check(testNumber, rejected, std::format("{} raises IllegalArgumentException", number));
    }

    ++testNumber;
    std::string huge = columnId(std::numeric_limits<int64_t>::max());
    check(testNumber, columnNumber(huge) == std::numeric_limits<int64_t>::max(),
          std::format("Long.MAX_VALUE round-trips ({})", huge));

    ++testNumber;
    bool rejected = false;
    try {
        columnNumber("aa");
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(testNumber, rejected, "columnNumber rejects lower-case input");

    return failures > 0 ? 1 : 0;
}
