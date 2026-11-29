/*
 * This problem was asked by Google.
 *
 * Given a string which we can delete at most k, return whether you can
 * make a palindrome.
 *
 * For example, given 'waterrfetawx' and a k of 2, you could delete f and x
 * to get 'waterretaw'
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * The fewest deletions that turn s into a palindrome is
 * len(s) - LPS(s), where LPS is the length of the longest palindromic
 * SUBSEQUENCE (keep that subsequence, delete everything else). LPS(s)
 * equals the longest common subsequence of s and its reverse, computed
 * here with a single rolling DP row. Characters are compared as bytes (all
 * test inputs are ASCII, so this matches Java's UTF-16 unit comparison).
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
bool canMakePalindrome(const std::string& s, int32_t k) {
    const size_t n = s.size();
    const std::string reversed(s.rbegin(), s.rend());

    std::vector<int32_t> previous(n + 1, 0);
    for (size_t i = 1; i <= n; i++) {
        std::vector<int32_t> current(n + 1, 0);
        for (size_t j = 1; j <= n; j++) {
            if (s[i - 1] == reversed[j - 1]) {
                current[j] = previous[j - 1] + 1;
            } else {
                current[j] = std::max(previous[j], current[j - 1]);
            }
        }
        previous = std::move(current);
    }

    const int32_t lps = previous[n];
    return static_cast<int32_t>(n) - lps <= k;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

struct TestCase {
    std::string s;
    int32_t k;
    bool expected;
};

int main() {
    const std::vector<TestCase> testCases = {
        {"waterrfetawx", 2, true},
        {"waterrfetawx", 1, false},   // needs both the f and the x removed
        {"abc", 2, true},
        {"abc", 1, false},
        {"", 0, true},
        {"racecar", 0, true},         // already a palindrome
        {"ab", 0, false},
        {"abcdeca", 2, true},         // keep "acdca"
        {"abcdeca", 1, false},
    };

    for (size_t i = 0; i < testCases.size(); i++) {
        const std::string& s = testCases[i].s;
        const int32_t k = testCases[i].k;
        const bool expected = testCases[i].expected;
        const bool result = canMakePalindrome(s, k);
        check(static_cast<int>(i) + 1, result == expected,
              std::format("s='{}', k={} | Expected: {}, Got: {}", s, k, expected, result));
    }

    return failures > 0 ? 1 : 0;
}
