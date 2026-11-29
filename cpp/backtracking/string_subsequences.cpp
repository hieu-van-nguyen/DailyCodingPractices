/*
 * This problem was asked by Microsoft.
 *
 * Given a string, generate all possible subsequences of the string.
 *
 * For example, given the string xyz, return an array or set with the following strings:
 *
 * ```
 * x
 * y
 * z
 * xy
 * xz
 * yz
 * xyz
 * ```
 *
 * Note that zx is not a valid subsequence since it is not in the order of the given string.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java tests exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java's int arithmetic wraps here; do it unsigned to avoid signed-overflow UB.
                const int32_t probe = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                           + static_cast<uint32_t>(m));
                if (probe >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * A subsequence keeps some of the characters in their original order, so it is a choice of positions: for
 * each length 1..n take every combination of that many positions (generated in increasing position order,
 * which preserves the string's order). Results come out by length, then left to right, exactly as listed in
 * the prompt for "xyz".
 *
 * The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
 * sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
 * list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
 * beyond about 20 is impractical.
 *
 * Time Complexity: O(n * 2^n)
 * Space Complexity: O(n * 2^n) for the result
 */
static std::vector<std::string> subsequences(const std::string& s) {
    const int32_t n = static_cast<int32_t>(s.size());
    // insertion-ordered set: order vector + membership set
    std::vector<std::string> ordered;
    std::unordered_set<std::string> seen;
    for (int32_t length = 1; length <= n; length++) {
        std::vector<int32_t> positions(static_cast<std::size_t>(length));
        for (int32_t i = 0; i < length; i++) {
            positions[static_cast<std::size_t>(i)] = i;
        }
        while (true) {
            std::string text;
            text.reserve(static_cast<std::size_t>(length));
            for (const int32_t position : positions) {
                text.push_back(s[static_cast<std::size_t>(position)]);
            }
            if (seen.insert(text).second) {
                ordered.push_back(text);
            }

            // advance to the next combination of positions in lexicographic order
            int32_t i = length - 1;
            while (i >= 0 && positions[static_cast<std::size_t>(i)] == n - length + i) {
                i--;
            }
            if (i < 0) {
                break;
            }
            positions[static_cast<std::size_t>(i)]++;
            for (int32_t j = i + 1; j < length; j++) {
                positions[static_cast<std::size_t>(j)] = positions[static_cast<std::size_t>(j - 1)] + 1;
            }
        }
    }
    return ordered;
}

/**
 * Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct
 * non-empty ones as a set. Requires `s.length() <= 30`.
 */
static std::set<std::string> subsequencesByBitmask(const std::string& s) {
    if (s.size() > 30) {
        throw std::invalid_argument("string too long for the bitmask oracle");
    }
    std::set<std::string> result;
    const uint32_t limit = static_cast<uint32_t>(1) << s.size();
    for (uint32_t mask = 1; mask < limit; mask++) {
        std::string text;
        for (std::size_t i = 0; i < s.size(); i++) {
            if (((mask >> i) & 1U) == 1U) {
                text.push_back(s[i]);
            }
        }
        result.insert(text);
    }
    return result;
}

/** True if candidate's characters appear in s in the same order. */
static bool isSubsequence(const std::string& candidate, const std::string& s) {
    std::size_t next = 0;
    for (std::size_t i = 0; i < s.size() && next < candidate.size(); i++) {
        if (s[i] == candidate[next]) {
            next++;
        }
    }
    return next == candidate.size();
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::size_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> result = subsequences("xyz");
    check(1, result == std::vector<std::string>{"x", "y", "z", "xy", "xz", "yz", "xyz"},
          "prompt example in the prompt's order | Got: " + fmt(result));

    check(2, std::ranges::find(result, "zx") == result.end() && !isSubsequence("zx", "xyz") && isSubsequence("xz", "xyz"),
          "zx is not a subsequence (order matters)");

    const std::vector<std::string> texts = {"", "a", "ab", "aa", "aab"};
    const std::vector<std::vector<std::string>> expected = {
        {}, {"a"}, {"a", "b", "ab"}, {"a", "aa"}, {"a", "b", "aa", "ab", "aab"}};
    int number = 2;
    for (std::size_t i = 0; i < texts.size(); i++) {
        number++;
        const std::vector<std::string> got = subsequences(texts[i]);
        check(number, got == expected[i],
              "'" + texts[i] + "' | Expected: " + fmt(expected[i]) + ", Got: " + fmt(got));
    }

    number++;
    std::vector<std::size_t> sizes;
    bool sizesOk = true;
    for (std::size_t n = 0; n <= 10; n++) {
        const std::size_t size = subsequences(std::string("abcdefghij").substr(0, n)).size();
        sizes.push_back(size);
        sizesOk = sizesOk && size == (static_cast<std::size_t>(1) << n) - 1;
    }
    check(number, sizesOk, "n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: " + fmt(sizes));

    number++;
    JavaRandom rng(185);
    std::vector<std::string> bad;
    for (int round = 0; round < 500; round++) {
        std::string text;
        const int32_t length = rng.nextInt(10);
        for (int32_t i = 0; i < length; i++) {
            text.push_back("abc"[rng.nextInt(3)]);
        }
        const std::vector<std::string> subs = subsequences(text);
        const std::set<std::string> subSet(subs.begin(), subs.end());
        bool ok = subSet == subsequencesByBitmask(text) && subs.size() == subSet.size();
        for (const std::string& sub : subs) {
            ok = ok && isSubsequence(sub, text);
        }
        if (!ok) {
            bad.push_back(text);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())));
    check(number, bad.empty(),
          "500 seeded random strings (many repeated letters): the same set as the "
          "bitmask method, no duplicates, and every item is a real subsequence | Bad: " + fmt(badHead));

    number++;
    const std::vector<std::string> eight = subsequences("abcdefgh");
    bool sorted = true;
    for (std::size_t i = 1; i < eight.size(); i++) {
        sorted = sorted && eight[i - 1].size() <= eight[i].size();
    }
    check(number, sorted, "results are ordered by length");

    return failures > 0 ? 1 : 0;
}
