/*
 * This problem was asked by Facebook.
 *
 * Implement regular expression matching with the following special
 * characters:
 *
 * - `.` (period) which matches any single character
 * - `*` (asterisk) which matches zero or more of the preceding element
 *
 * That is, implement a function that takes in a string and a valid regular
 * expression and returns whether or not the string matches the regular
 * expression.
 *
 * For example, given the regular expression "ra." and the string "ray",
 * your function should return true. The same regular expression on the
 * string "raymond" should return false.
 *
 * Given the regular expression ".*at" and the string "chat", your function
 * should return true. The same regular expression on the string "chats"
 * should return false.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <regex>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Memo cell: std::nullopt = not computed yet (Java's null Boolean). */
using Memo = std::vector<std::vector<std::optional<bool>>>;

bool matchesChar(const std::string& text, const std::string& pattern, size_t i, size_t j) {
    return i < text.size() && (pattern[j] == text[i] || pattern[j] == '.');
}

bool match(const std::string& text, const std::string& pattern, size_t i, size_t j, Memo& memo) {
    if (memo[i][j].has_value()) {
        return *memo[i][j];
    }
    bool result = false;
    if (j == pattern.size()) {
        result = i == text.size();
    } else if (j + 1 < pattern.size() && pattern[j + 1] == '*') {
        result = match(text, pattern, i, j + 2, memo)
                 || (matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j, memo));
    } else {
        result = matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j + 1, memo);
    }
    memo[i][j] = result;
    return result;
}

/**
 * Recursive matcher with memoization on (textIndex, patternIndex), matching a regex library's full-match
 * semantics (the whole string must be consumed, for patterns using only literals, '.' and '*') without using
 * the regex library. At each pair of indices: if the next pattern token is followed by '*', we either skip it
 * entirely (zero occurrences) or, if the current text character matches, consume one character of text and
 * stay on the same pattern token (one-or-more occurrences). Otherwise we require a direct match and advance
 * both indices by one.
 *
 * Recursion depth is at most about text.size() + pattern.size().
 *
 * Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
 * Space Complexity: O(len(text) * len(pattern)) for the memo.
 */
bool isMatch(const std::string& text, const std::string& pattern) {
    Memo memo(text.size() + 1, std::vector<std::optional<bool>>(pattern.size() + 1));
    return match(text, pattern, 0, 0, memo);
}

// --- Test Suite ---

/** Java's exact java.util.Random 48-bit LCG. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r; static_cast<int64_t>(u) - (r = u % bound) + m > INT32_MAX; u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::string> texts = {"ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab"};
    const std::vector<std::string> patterns = {"ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*"};
    const std::vector<bool> expected = {true, false, true, false, true, true, true, true, false, true};
    int number = 0;
    for (size_t i = 0; i < texts.size(); i++) {
        number++;
        const bool result = isMatch(texts[i], patterns[i]);
        check(number, result == expected[i],
              std::format("text=\"{}\", pattern=\"{}\" | Expected: {}, Got: {}", texts[i], patterns[i],
                          static_cast<bool>(expected[i]), result));
    }

    // Extra: independent oracle, std::regex full match (the counterpart of java.util.regex's Pattern.matches)
    // on random valid patterns (literals, '.', 'x*').
    number++;
    JavaRandom rng(77);
    const std::string tokens = "abc.";
    int bad = 0;
    int matched = 0;
    std::optional<std::string> firstBad;
    for (int round = 0; round < 3000; round++) {
        std::string pattern;
        const int32_t tokenCount = rng.nextInt(6);
        for (int32_t t = 0; t < tokenCount; t++) {
            pattern += tokens[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(tokens.size())))];
            if (rng.nextInt(3) == 0) {
                pattern += '*';
            }
        }
        std::string text;
        const int32_t length = rng.nextInt(8);
        for (int32_t t = 0; t < length; t++) {
            text += static_cast<char>('a' + rng.nextInt(3));
        }
        const bool mine = isMatch(text, pattern);
        const bool oracle = std::regex_match(text, std::regex(pattern));
        if (oracle) {
            matched++;
        }
        if (mine != oracle) {
            bad++;
            if (!firstBad.has_value()) {
                firstBad = "text=" + text + ", pattern=" + pattern;
            }
        }
    }
    check(number, bad == 0 && matched > 300,
          std::format("3000 seeded random texts/patterns match java.util.regex full matching ({} matches) | Bad: {}{}",
                      matched, bad, firstBad.has_value() ? " e.g. " + *firstBad : std::string()));

    // Extra: the memo keeps pathological patterns polynomial.
    number++;
    const std::string longText(1500, 'a');
    const bool noMatch = isMatch(longText, "a*a*a*a*a*a*a*b");
    const bool yesMatch = isMatch(longText + "b", "a*a*a*a*a*a*a*b");
    check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)");

    return failures > 0 ? 1 : 0;
}
