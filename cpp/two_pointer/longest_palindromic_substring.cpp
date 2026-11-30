/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the longest palindromic contiguous substring. If
 * there are more than one with the maximum length, return any one.
 *
 * For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
 * The longest palindromic substring of "bananas" is "anana".
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Grows outward from (left, right) while the characters match; returns the last valid bounds. */
std::pair<int32_t, int32_t> expand(const std::string& s, int32_t left, int32_t right) {
    const auto n = static_cast<int32_t>(s.size());
    while (left >= 0 && right < n && s[static_cast<size_t>(left)] == s[static_cast<size_t>(right)]) {
        left--;
        right++;
    }
    return {left + 1, right - 1};
}

bool isPalindrome(const std::string& s) {
    return std::equal(s.begin(), s.end(), s.rbegin());
}

}  // namespace

/**
 * Expand around center: every palindrome has either a single character center (odd length) or a gap between
 * two characters as its center (even length). Trying both kinds of center for every position and growing
 * outward with two pointers while characters match finds the longest palindrome without the O(n^2) space a
 * full DP table would need. An empty string gives "". Characters are compared as bytes (the Java version
 * compares UTF-16 chars; the tests are ASCII).
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(1) (excluding the returned substring)
 */
std::string longestPalindromicSubstring(const std::string& s) {
    if (s.empty()) {
        return "";
    }

    int32_t start = 0;
    int32_t end = 0;

    for (int32_t i = 0; i < static_cast<int32_t>(s.size()); i++) {
        const auto odd = expand(s, i, i);
        if (odd.second - odd.first > end - start) {
            start = odd.first;
            end = odd.second;
        }

        const auto even = expand(s, i, i + 1);
        if (even.second - even.first > end - start) {
            start = even.first;
            end = even.second;
        }
    }

    return s.substr(static_cast<size_t>(start), static_cast<size_t>(end - start + 1));
}

/** Java's null argument: a null string gives "". */
std::string longestPalindromicSubstring(std::nullptr_t) {
    return "";
}

/** Independent oracle: length of the longest palindromic substring by checking every substring. */
int32_t longestPalindromeLengthBruteForce(const std::string& s) {
    int32_t best = 0;
    for (size_t i = 0; i < s.size(); i++) {
        for (size_t j = i; j < s.size(); j++) {
            const auto length = static_cast<int32_t>(j - i + 1);
            if (length > best && isPalindrome(s.substr(i, j - i + 1))) {
                best = length;
            }
        }
    }
    return best;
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
    const std::vector<std::array<std::string, 2>> cases = {{
        {"aabcdcb", "bcdcb"},
        {"bananas", "anana"},
        {"", ""},
        {"a", "a"},
        {"aa", "aa"},
        {"ab", "a"},  // any single character is a valid longest palindrome
        {"racecar", "racecar"},
    }};

    int number = 0;
    for (const auto& c : cases) {
        number++;
        const std::string& s = c[0];
        const std::string& expectedOneOption = c[1];
        const std::string result = longestPalindromicSubstring(s);
        const bool ok = isPalindrome(result) && result.size() == expectedOneOption.size() &&
                        s.find(result) != std::string::npos;
        check(number, ok,
              std::format("Input: \"{}\" | Got: \"{}\" (len {}, expected len {})", s, result, result.size(),
                          expectedOneOption.size()));
    }

    // Extra (Java): random strings over a tiny alphabet against the every-substring oracle; null gives "".
    number++;
    JavaRandom rng(5);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        std::string s;
        const int length = rng.nextInt(20);
        for (int i = 0; i < length; i++) {
            s += "abc"[rng.nextInt(3)];
        }
        const std::string result = longestPalindromicSubstring(s);
        if (!isPalindrome(result) || s.find(result) == std::string::npos ||
            static_cast<int32_t>(result.size()) != longestPalindromeLengthBruteForce(s)) {
            bad++;
        }
    }
    check(number, bad == 0 && longestPalindromicSubstring(nullptr).empty(),
          std::format("500 seeded random strings match the every-substring oracle; null gives \"\" | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
