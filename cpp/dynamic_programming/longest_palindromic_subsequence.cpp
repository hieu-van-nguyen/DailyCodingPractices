/*
 * This problem was asked by Google.
 *
 * Given a string, return the length of the longest palindromic subsequence in the string.
 *
 * For example, given the following string:
 *
 * MAPTPTMTPA
 * Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
 *
 * Your algorithm should run in O(n^2) time and space.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's java.util.Random 48-bit LCG, so seeded streams match Java exactly. */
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 means the int sum overflowed (rejection).
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (sum < 0x80000000U) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

constexpr size_t ix(int32_t v) {
    return static_cast<size_t>(v);
}

/** Formats a list of strings the way Java prints it: [a, b, c]. */
std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

std::string reversed(const std::string& s) {
    return std::string(s.rbegin(), s.rend());
}

/** Fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..j] (inclusive). */
std::vector<std::vector<int32_t>> buildTable(const std::string& s) {
    const int32_t n = static_cast<int32_t>(s.size());
    std::vector<std::vector<int32_t>> best(ix(n), std::vector<int32_t>(ix(n), 0));
    for (int32_t i = n - 1; i >= 0; i--) {
        best[ix(i)][ix(i)] = 1;
        for (int32_t j = i + 1; j < n; j++) {
            if (s[ix(i)] == s[ix(j)]) {
                best[ix(i)][ix(j)] = 2 + (i + 1 <= j - 1 ? best[ix(i + 1)][ix(j - 1)] : 0);
            } else {
                best[ix(i)][ix(j)] = std::max(best[ix(i + 1)][ix(j)], best[ix(i)][ix(j - 1)]);
            }
        }
    }
    return best;
}

bool isPalindrome(const std::string& text) {
    if (text.empty()) {
        return true;
    }
    for (size_t i = 0, j = text.size() - 1; i < j; i++, j--) {
        if (text[i] != text[j]) {
            return false;
        }
    }
    return true;
}

}  // namespace

/**
 * Interval DP. best[i][j] is the length of the longest palindromic subsequence of s[i..j] (inclusive):
 * - i == j: 1 (a single character);
 * - s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);
 * - otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).
 * An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
 * are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by bytes
 * (the tests are ASCII, so this equals Java's UTF-16 code unit comparison).
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2)
 */
static int32_t longestPalindromicSubsequence(const std::string& s) {
    const int32_t n = static_cast<int32_t>(s.size());
    if (n == 0) {
        return 0;
    }
    return buildTable(s)[0][ix(n - 1)];
}

/** The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself. */
static std::string palindromicSubsequence(const std::string& s) {
    const int32_t n = static_cast<int32_t>(s.size());
    if (n == 0) {
        return "";
    }
    const auto best = buildTable(s);
    std::string left;
    std::string right;
    int32_t i = 0;
    int32_t j = n - 1;
    while (i <= j) {
        if (i == j) {
            left.push_back(s[ix(i)]);
            break;
        }
        if (s[ix(i)] == s[ix(j)]) {
            left.push_back(s[ix(i)]);
            right.push_back(s[ix(j)]);
            i++;
            j--;
        } else if (best[ix(i + 1)][ix(j)] >= best[ix(i)][ix(j - 1)]) {
            i++;
        } else {
            j--;
        }
    }
    return left + reversed(right);
}

/** Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse. */
static int32_t longestPalindromicSubsequenceByLcs(const std::string& s) {
    const std::string reverse = reversed(s);
    std::vector<int32_t> previous(s.size() + 1, 0);
    for (size_t a = 0; a < s.size(); a++) {
        std::vector<int32_t> current(s.size() + 1, 0);
        for (size_t j = 1; j <= reverse.size(); j++) {
            current[j] = s[a] == reverse[j - 1] ? previous[j - 1] + 1 : std::max(previous[j], current[j - 1]);
        }
        previous = std::move(current);
    }
    return previous[s.size()];
}

/** Second oracle for short strings (at most 30 characters): test every subsequence. */
static int32_t longestPalindromicSubsequenceByBruteForce(const std::string& s) {
    if (s.size() > 30) {
        throw std::invalid_argument("brute force is only meant for short strings");
    }
    int32_t best = 0;
    const int32_t limit = 1 << static_cast<int32_t>(s.size());
    for (int32_t mask = 0; mask < limit; mask++) {
        std::string piece;
        for (size_t i = 0; i < s.size(); i++) {
            if ((mask >> i & 1) == 1) {
                piece.push_back(s[i]);
            }
        }
        if (isPalindrome(piece)) {
            best = std::max(best, static_cast<int32_t>(piece.size()));
        }
    }
    return best;
}

static bool isSubsequence(const std::string& candidate, const std::string& s) {
    size_t pos = 0;
    for (size_t i = 0; i < s.size() && pos < candidate.size(); i++) {
        if (s[i] == candidate[pos]) {
            pos++;
        }
    }
    return pos == candidate.size();
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string randomString(JavaRandom& rng, const std::string& alphabet, int32_t length) {
    std::string sb;
    for (int32_t i = 0; i < length; i++) {
        sb.push_back(alphabet[ix(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
    }
    return sb;
}

int main() {
    int32_t result = longestPalindromicSubsequence("MAPTPTMTPA");
    check(1, result == 7, std::format("prompt example | Expected: 7, Got: {}", result));

    const std::string palindrome = palindromicSubsequence("MAPTPTMTPA");
    check(2, palindrome.size() == 7 && isPalindrome(palindrome) && isSubsequence(palindrome, "MAPTPTMTPA"),
          "a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: " + palindrome);

    const std::vector<std::string> texts = {"", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa"};
    const std::vector<int32_t> expecteds = {0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4};
    int testNumber = 2;
    for (size_t i = 0; i < texts.size(); i++) {
        testNumber++;
        result = longestPalindromicSubsequence(texts[i]);
        check(testNumber, result == expecteds[i] && expecteds[i] == longestPalindromicSubsequenceByLcs(texts[i]),
              std::format("\"{}\" | Expected: {}, Got: {}", texts[i], expecteds[i], result));
    }

    testNumber++;
    JavaRandom rng(196);
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; round++) {
        const std::string text = randomString(rng, "abcd", rng.nextInt(13));
        const int32_t length = longestPalindromicSubsequence(text);
        const std::string built = palindromicSubsequence(text);
        if (length != longestPalindromicSubsequenceByBruteForce(text) || length != longestPalindromicSubsequenceByLcs(text)
            || static_cast<int32_t>(built.size()) != length || !isPalindrome(built) || !isSubsequence(built, text)) {
            bad.push_back(text);
        }
    }
    bad.resize(std::min<size_t>(3, bad.size()));
    check(testNumber, bad.empty(),
          "1500 seeded random strings: the length equals brute force and the "
          "LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: "
              + fmt(bad));

    testNumber++;
    const std::string text = randomString(rng, "abc", 1500);
    check(testNumber, longestPalindromicSubsequence(text) == longestPalindromicSubsequenceByLcs(text),
          "a 1500-character string (2.25 million table cells) agrees with the LCS method");

    return failures > 0 ? 1 : 0;
}
