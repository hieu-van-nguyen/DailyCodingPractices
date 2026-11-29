/*
 * This problem was asked by Google.
 *
 * Given a string, split it into as few strings as possible such that each
 * string is a palindrome.
 *
 * For example, given the input string racecarannakayak, return
 * ["racecar", "anna", "kayak"].
 *
 * Given the input string abc, return ["a", "b", "c"]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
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

/** Formats a string list the way Java prints a List<String>: [a, b]. */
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

bool isPalindrome(const std::string& text) {
    return std::string(text.rbegin(), text.rend()) == text;
}

}  // namespace

/**
 * Two-stage DP.
 * 1. isPal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
 *    end characters match and its interior s[j+1..i-1) is one (or has length <= 1).
 * 2. best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
 *    palindrome: best[i] = best[j] + 1. previous[i] remembers the chosen j so the pieces can be rebuilt
 *    by walking back from the end.
 * Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
 * the number of pieces is always minimal. An empty string gives an empty list.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2) for the palindrome table
 */
static std::vector<std::string> minPalindromePartition(const std::string& s) {
    const size_t n = s.size();
    if (n == 0) {
        return {};
    }

    std::vector<std::vector<bool>> isPal(n + 1, std::vector<bool>(n + 1, false));
    for (size_t i = 0; i <= n; i++) {
        isPal[i][i] = true;  // empty slice
    }
    for (size_t length = 1; length <= n; length++) {
        for (size_t j = 0; j + length <= n; j++) {
            const size_t i = j + length;
            if (length == 1) {
                isPal[j][i] = true;
            } else {
                isPal[j][i] = s[j] == s[i - 1] && isPal[j + 1][i - 1];
            }
        }
    }

    // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
    std::vector<size_t> best(n + 1, n + 1);
    best[0] = 0;
    std::vector<size_t> previous(n + 1, 0);
    for (size_t i = 1; i <= n; i++) {
        for (size_t j = 0; j < i; j++) {
            if (isPal[j][i] && best[j] + 1 < best[i]) {
                best[i] = best[j] + 1;
                previous[i] = j;
            }
        }
    }

    std::vector<std::string> pieces;
    size_t i = n;
    while (i > 0) {
        pieces.push_back(s.substr(previous[i], i - previous[i]));
        i = previous[i];
    }
    std::reverse(pieces.begin(), pieces.end());
    return pieces;
}

/** Independent oracle: exhaustively try every first palindrome piece. */
static int32_t minPiecesBruteForce(const std::string& s) {
    if (s.empty()) {
        return 0;
    }
    int32_t best = std::numeric_limits<int32_t>::max();
    for (size_t k = 1; k <= s.size(); k++) {
        if (isPalindrome(s.substr(0, k))) {
            best = std::min(best, 1 + minPiecesBruteForce(s.substr(k)));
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

static bool valid(const std::string& s, const std::vector<std::string>& pieces) {
    std::string joined;
    for (const std::string& piece : pieces) {
        joined += piece;
    }
    if (joined != s) {
        return false;
    }
    for (const std::string& piece : pieces) {
        if (piece.empty() || !isPalindrome(piece)) {
            return false;
        }
    }
    return true;
}

int main() {
    using Pieces = std::vector<std::string>;

    Pieces result = minPalindromePartition("racecarannakayak");
    check(1, result == Pieces{"racecar", "anna", "kayak"},
          "prompt example | Expected: [racecar, anna, kayak], Got: " + fmt(result));

    result = minPalindromePartition("abc");
    check(2, result == Pieces{"a", "b", "c"}, "no palindromes longer than 1 | Expected: [a, b, c], Got: " + fmt(result));

    check(3, minPalindromePartition("").empty(), "empty string");
    check(4, minPalindromePartition("a") == Pieces{"a"}, "single character");

    result = minPalindromePartition("level");
    check(5, result == Pieces{"level"}, "whole string is a palindrome | Got: " + fmt(result));

    result = minPalindromePartition("aab");
    check(6, result == Pieces{"aa", "b"}, "Expected: [aa, b], Got: " + fmt(result));

    std::string s = "abacdc";  // "aba" + "cdc" = 2
    result = minPalindromePartition(s);
    check(7, valid(s, result) && result.size() == 2, "two palindromes | Got: " + fmt(result));

    s = "abbaabc";  // minimality is verified by the oracle
    result = minPalindromePartition(s);
    const bool ok = valid(s, result) && static_cast<int32_t>(result.size()) == minPiecesBruteForce(s);
    check(8, ok, "\"" + s + "\" is minimal and valid | Got: " + fmt(result));

    JavaRandom rng(8);
    const std::string alphabet = "abc";
    Pieces bad;
    for (int round = 0; round < 500; round++) {
        std::string sb;
        for (int32_t i = rng.nextInt(12); i > 0; i--) {
            sb.push_back(alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
        }
        s = sb;
        const Pieces pieces = minPalindromePartition(s);
        if (!valid(s, pieces) || static_cast<int32_t>(pieces.size()) != minPiecesBruteForce(s)) {
            bad.push_back(s + " -> " + fmt(pieces));
        }
    }
    bad.resize(std::min<size_t>(2, bad.size()));
    check(9, bad.empty(),
          "500 seeded random strings: valid pieces and minimal count match the oracle | Bad: " + fmt(bad));

    return failures > 0 ? 1 : 0;
}
