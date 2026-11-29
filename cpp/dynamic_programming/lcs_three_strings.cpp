/*
 * This problem was asked by YouTube.
 *
 * Write a program that computes the length of the longest common
 * subsequence of three given strings. For example, given "epidemiologist",
 * "refrigeration", and "supercalifragilisticexpialodocious", it should
 * return 5, since the longest common subsequence is "eieio"
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * The two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of the prefixes
 * a[:i], b[:j], c[:k]:
 *
 *     if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
 *     else: the best of dropping the last character of one string:
 *           max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
 *
 * Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept.
 * (Strings are ASCII here, so bytes stand in for Java's chars.)
 *
 * Time Complexity: O(n * m * p)
 * Space Complexity: O(m * p)
 */
static int32_t lcs3Length(const std::string& a, const std::string& b, const std::string& c) {
    const size_t m = b.size();
    const size_t p = c.size();
    std::vector<std::vector<int32_t>> previous(m + 1, std::vector<int32_t>(p + 1, 0));
    for (size_t i = 1; i <= a.size(); i++) {
        std::vector<std::vector<int32_t>> current(m + 1, std::vector<int32_t>(p + 1, 0));
        for (size_t j = 1; j <= m; j++) {
            for (size_t k = 1; k <= p; k++) {
                if (a[i - 1] == b[j - 1] && b[j - 1] == c[k - 1]) {
                    current[j][k] = previous[j - 1][k - 1] + 1;
                } else {
                    current[j][k] = std::max(previous[j][k], std::max(current[j - 1][k], current[j][k - 1]));
                }
            }
        }
        previous = std::move(current);
    }
    return previous[m][p];
}

static bool isSubsequence(const std::string& small, const std::string& big) {
    size_t at = 0;
    for (size_t i = 0; i < big.size() && at < small.size(); i++) {
        if (big[i] == small[at]) {
            at++;
        }
    }
    return at == small.size();
}

/**
 * Independent oracle: longest subsequence of the shortest string that is also one of the others (every
 * subset of the shortest string's positions is tried, so the shortest string may have at most 30
 * characters).
 */
static int32_t lcs3BruteForce(const std::string& a, const std::string& b, const std::string& c) {
    std::array<std::string, 3> sorted = {a, b, c};
    // Java's object sort is stable, so use stable_sort.
    std::stable_sort(sorted.begin(), sorted.end(),
                     [](const std::string& x, const std::string& y) { return x.size() < y.size(); });
    const std::string& shortest = sorted[0];
    if (shortest.size() > 30) {
        throw std::invalid_argument("the brute-force oracle supports at most 30 characters");
    }
    int32_t best = 0;
    for (uint32_t mask = 1; mask < (1u << shortest.size()); mask++) {
        const int32_t length = std::popcount(mask);
        if (length <= best) {
            continue;
        }
        std::string candidate;
        for (size_t i = 0; i < shortest.size(); i++) {
            if ((mask >> i & 1u) == 1u) {
                candidate.push_back(shortest[i]);
            }
        }
        if (isSubsequence(candidate, sorted[1]) && isSubsequence(candidate, sorted[2])) {
            best = length;
        }
    }
    return best;
}

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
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
            // Java's "u - r + m < 0" relies on int overflow; do it unsigned.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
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

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

int main() {
    int32_t result = lcs3Length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious");
    check(1, result == 5, std::format("prompt example (eieio) | Expected: 5, Got: {}", result));

    const std::vector<std::array<std::string, 3>> triples = {{
        {"abc", "abc", "abc"},
        {"abc", "def", "ghi"},
        {"", "abc", "abc"},
        {"abcd", "acbd", "abdc"},               // "abd" is in all three
        {"aaaa", "aa", "aaa"},
        {"xyz", "xyz", ""},
        {"axbycz", "abc", "aabbcc"},
    }};
    const std::vector<int32_t> expected = {3, 0, 0, 3, 2, 0, 3};
    int number = 1;
    for (size_t i = 0; i < triples.size(); i++) {
        number++;
        result = lcs3Length(triples[i][0], triples[i][1], triples[i][2]);
        check(number, result == expected[i],
              std::format("'{}', '{}', '{}' | Expected: {}, Got: {}", triples[i][0], triples[i][1], triples[i][2],
                          expected[i], result));
    }

    number++;
    const bool ok = lcs3Length("abcde", "bdxe", "xbde") == 3 && lcs3Length("xbde", "abcde", "bdxe") == 3
                    && lcs3Length("bdxe", "xbde", "abcde") == 3;
    check(number, ok, "argument order does not matter (bde) | Expected: 3");

    number++;
    JavaRandom rng(35);
    std::vector<std::string> bad;
    const std::string alphabet = "abc";
    for (int round = 0; round < 300; round++) {
        std::array<std::string, 3> strings;
        for (size_t s = 0; s < 3; s++) {
            std::string sb;
            const int32_t length = rng.nextInt(8);
            for (int32_t i = 0; i < length; i++) {
                sb.push_back(alphabet[static_cast<size_t>(rng.nextInt(3))]);
            }
            strings[s] = sb;
        }
        if (lcs3Length(strings[0], strings[1], strings[2]) != lcs3BruteForce(strings[0], strings[1], strings[2])) {
            bad.push_back(strings[0] + "/" + strings[1] + "/" + strings[2]);
        }
    }
    check(number, bad.empty(), "300 seeded random triples match the subsequence-enumeration oracle | Bad: "
                                   + fmt(std::vector<std::string>(
                                       bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())))));

    return failures > 0 ? 1 : 0;
}
