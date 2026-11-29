/*
 * This problem was asked by Google.
 *
 * The edit distance between two strings refers to the minimum number of
 * character insertions, deletions, and substitutions required to change one
 * string to the other. For example, the edit distance between "kitten" and
 * "sitting" is three: substitute the "k" for "s", substitute the "e" for
 * "i", and append a "g".
 *
 * Given two strings, compute the edit distance between them.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/**
 * Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
 * (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
 * at a time since each row only depends on the row above it. Strings are compared byte by byte (the Java
 * version compares UTF-16 code units; all test inputs are ASCII, where the two coincide).
 *
 * Time Complexity: O(len(a) * len(b))
 * Space Complexity: O(len(b))
 */
static int32_t editDistance(const std::string& a, const std::string& b) {
    if (a == b) {
        return 0;
    }

    std::vector<int32_t> prev(b.size() + 1);
    for (size_t j = 0; j <= b.size(); j++) {
        prev[j] = static_cast<int32_t>(j);
    }

    for (size_t i = 1; i <= a.size(); i++) {
        std::vector<int32_t> curr(b.size() + 1);
        curr[0] = static_cast<int32_t>(i);
        for (size_t j = 1; j <= b.size(); j++) {
            if (a[i - 1] == b[j - 1]) {
                curr[j] = prev[j - 1];
            } else {
                curr[j] = 1 + std::min(prev[j - 1], std::min(prev[j], curr[j - 1]));
            }
        }
        prev = std::move(curr);
    }

    return prev[b.size()];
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
    const std::vector<std::pair<std::string, std::string>> pairs = {
        {"kitten", "sitting"},
        {"", ""},
        {"", "abc"},
        {"abc", ""},
        {"abc", "abc"},
        {"horse", "ros"},
        {"intention", "execution"},
    };
    const std::vector<int32_t> expected = {3, 0, 3, 3, 0, 3, 5};
    for (size_t i = 0; i < pairs.size(); i++) {
        int32_t result = editDistance(pairs[i].first, pairs[i].second);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("a='{}', b='{}' | Expected: {}, Got: {}", pairs[i].first, pairs[i].second, expected[i],
                          result));
    }

    int number = static_cast<int>(pairs.size()) + 1;
    check(number,
          editDistance("sunday", "saturday") == editDistance("saturday", "sunday") &&
              editDistance("sunday", "saturday") == 3,
          "the distance is symmetric (sunday <-> saturday = 3)");

    return failures > 0 ? 1 : 0;
}
