/*
 * This problem was asked by Quora.
 *
 * Given a string, find the palindrome that can be made by inserting the
 * fewest number of characters as possible anywhere in the word. If there is
 * more than one palindrome of minimum length that can be made, return the
 * lexicographically earliest one (the first one alphabetically).
 *
 * For example, given the string "race", you should return "ecarace", since
 * we can add three letters to it (which is the smallest amount to make a
 * palindrome). There are seven other palindromes that can be made from
 * "race" by adding three letters, but "ecarace" comes first alphabetically.
 *
 * As another example, given the string "google", you should return
 * "elgoogle".
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

static std::string build(const std::string& s, int32_t i, int32_t j, std::unordered_map<int64_t, std::string>& memo) {
    if (i > j) {
        return "";
    }
    if (i == j) {
        return std::string(1, s[static_cast<size_t>(i)]);
    }
    const int64_t key = static_cast<int64_t>(i) * static_cast<int64_t>(s.size()) + j;
    const auto cached = memo.find(key);
    if (cached != memo.end()) {
        return cached->second;
    }

    const char ci = s[static_cast<size_t>(i)];
    const char cj = s[static_cast<size_t>(j)];
    std::string result;
    if (ci == cj) {
        result = ci + build(s, i + 1, j - 1, memo) + cj;
    } else {
        const std::string insertAfter = ci + build(s, i + 1, j, memo) + ci;
        const std::string insertBefore = cj + build(s, i, j - 1, memo) + cj;
        if (insertAfter.size() < insertBefore.size()) {
            result = insertAfter;
        } else if (insertBefore.size() < insertAfter.size()) {
            result = insertBefore;
        } else {
            result = insertAfter.compare(insertBefore) <= 0 ? insertAfter : insertBefore;
        }
    }

    memo[key] = result;
    return result;
}

/**
 * Recursive, memoized construction over the range [i, j] of the
 * original string. When s[i] == s[j], they can anchor the outer pair of
 * the palindrome directly, so recurse on the inner range. Otherwise one
 * character must be inserted: either mirror s[i] onto the far end
 * (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
 * mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
 * candidates keep every original character in its original order --
 * only a single new character is added at this level. Whichever
 * candidate is shorter wins; ties are broken lexicographically.
 *
 * Time Complexity: O(n^2) states, each doing O(n) string concatenation
 * -> O(n^3) worst case.
 * Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
 */
std::string shortestPalindrome(const std::string& s) {
    if (s.empty()) {
        return "";
    }
    std::unordered_map<int64_t, std::string> memo;
    return build(s, 0, static_cast<int32_t>(s.size()) - 1, memo);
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
    const std::vector<std::vector<std::string>> testCases = {
        {"race", "ecarace"},
        {"google", "elgoogle"},
        {"", ""},
        {"a", "a"},
        {"aa", "aa"},
        {"ab", "aba"},
    };

    for (size_t i = 0; i < testCases.size(); i++) {
        const std::string result = shortestPalindrome(testCases[i][0]);
        check(static_cast<int>(i) + 1, result == testCases[i][1],
              std::format("Input: '{}' | Expected: '{}', Got: '{}'", testCases[i][0], testCases[i][1], result));
    }

    return failures > 0 ? 1 : 0;
}
