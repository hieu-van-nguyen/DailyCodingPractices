/*
 * This problem was asked by Flexport.
 *
 * Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return std::nullopt.
 *
 * For example, if s = yyz then return yzy. If s = yyy then return std::nullopt
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <queue>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

namespace {

/** {count, char}. */
using CountChar = std::pair<int32_t, int32_t>;

/** priority_queue keeps the "largest" on top: larger count first, then smaller char first. */
struct CountCharLess {
    bool operator()(const CountChar& x, const CountChar& y) const {
        return x.first != y.first ? x.first < y.first : x.second > y.second;
    }
};

}  // namespace

/**
 * Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
 * in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
 * held back with count left, the same character would have to be adjacent to itself: return std::nullopt.
 * A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
 * count <= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
 * result is deterministic (for yyz it is yzy). Characters are bytes (ASCII).
 *
 * <p>Time Complexity: O(n log k) for k distinct characters
 * <p>Space Complexity: O(n)
 */
static std::optional<std::string> reorganize(const std::string& s) {
    std::array<int32_t, 256> counts{};
    for (const char c : s) {
        counts[static_cast<unsigned char>(c)]++;
    }
    std::priority_queue<CountChar, std::vector<CountChar>, CountCharLess> heap;
    for (int32_t c = 0; c < 256; c++) {
        if (counts[static_cast<size_t>(c)] > 0) {
            heap.push({counts[static_cast<size_t>(c)], c});
        }
    }

    std::string result;
    result.reserve(s.size());
    std::optional<CountChar> held;           // {count, char} of the last placed character
    while (!heap.empty()) {
        const CountChar top = heap.top();
        heap.pop();
        result.push_back(static_cast<char>(top.second));
        if (held) {
            heap.push(*held);
        }
        held = top.first - 1 > 0 ? std::optional<CountChar>(CountChar{top.first - 1, top.second}) : std::nullopt;
    }
    if (held) {
        return std::nullopt;
    }
    return result;
}

static bool hasNoEqualNeighbours(const std::string& text) {
    for (size_t i = 1; i < text.size(); i++) {
        if (text[i] == text[i - 1]) {
            return false;
        }
    }
    return true;
}

// Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
// letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
static bool anyPermutationValid(std::array<int32_t, 128>& counts, size_t remaining, int32_t last) {
    if (remaining == 0) {
        return true;
    }
    for (int32_t c = 0; c < static_cast<int32_t>(counts.size()); c++) {
        if (counts[static_cast<size_t>(c)] > 0 && c != last) {
            counts[static_cast<size_t>(c)]--;
            const bool found = anyPermutationValid(counts, remaining - 1, c);
            counts[static_cast<size_t>(c)]++;
            if (found) {
                return true;
            }
        }
    }
    return false;
}

/** Independent oracle: try every distinct permutation. */
static bool canReorganizeByBruteForce(const std::string& s) {
    std::array<int32_t, 128> counts{};
    for (const char c : s) {
        counts[static_cast<size_t>(c)]++;
    }
    return anyPermutationValid(counts, s.size(), -1);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string sorted(std::string text) {
    std::sort(text.begin(), text.end());
    return text;
}

static std::string quote(const std::optional<std::string>& s) {
    return s ? "'" + *s + "'" : "null";
}

/** Java's List.toString of the first (up to) three strings: [a, b, c]. */
static std::string firstThree(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < std::min<size_t>(3, items.size()); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

static std::string repeat(const std::string& unit, size_t times) {
    std::string out;
    for (size_t i = 0; i < times; i++) {
        out += unit;
    }
    return out;
}

int main() {
    std::optional<std::string> result = reorganize("yyz");
    check(1, result == std::optional<std::string>("yzy"), "prompt example: yyz -> yzy | Got: " + (result ? *result : "null"));

    result = reorganize("yyy");
    check(2, !result.has_value(), "prompt example: yyy -> null | Got: " + (result ? *result : "null"));

    struct Case {
        std::string input;
        std::optional<std::string> expected;
    };
    const std::vector<Case> testCases = {{"", ""}, {"a", "a"}, {"ab", "ab"}, {"aab", "aba"}, {"aaab", std::nullopt},
                                         {"aabb", "abab"}, {"aaabb", "ababa"}, {"aaaaabbc", std::nullopt},
                                         {"aaaabbc", "ababaca"}};
    int number = 2;
    for (const Case& testCase : testCases) {
        number++;
        result = reorganize(testCase.input);
        check(number, result == testCase.expected, quote(testCase.input) + " | Expected: " + quote(testCase.expected)
                                                       + ", Got: " + quote(result));
    }

    number++;
    Random rng(171);
    std::vector<std::string> bad;
    int solvable = 0;
    for (int round = 0; round < 1500; round++) {
        const int32_t alphabet = 1 + rng.nextInt(4);
        const int32_t length = rng.nextInt(8);
        std::string text;
        for (int32_t i = 0; i < length; i++) {
            text.push_back("abcd"[rng.nextInt(alphabet)]);
        }
        result = reorganize(text);
        const bool expected = canReorganizeByBruteForce(text);
        if (expected) {
            solvable++;
        }
        if (result.has_value() != expected
            || (result && (sorted(*result) != sorted(text) || !hasNoEqualNeighbours(*result)))) {
            bad.push_back(text);
        }
    }
    check(number, bad.empty() && solvable > 300,
          std::format("1500 seeded random strings: possible/impossible matches brute force ({} possible) and every "
                      "answer is a valid rearrangement | Bad: {}", solvable, firstThree(bad)));

    number++;
    std::string text = repeat("ab", 50000) + repeat("c", 49999);
    result = reorganize(text);
    bool ok = result && sorted(*result) == sorted(text) && hasNoEqualNeighbours(*result);
    check(number, ok, "150000 characters on the feasibility boundary (a character filling every other slot) in "
                      "n log k");

    number++;
    check(number, !reorganize(repeat("c", 50002) + repeat("ab", 25000)).has_value(),
          "one character just over the limit (50002 of 100002) is impossible");

    return failures > 0 ? 1 : 0;
}
