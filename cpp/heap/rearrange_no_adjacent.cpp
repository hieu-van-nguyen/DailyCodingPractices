/*
 * This problem was asked by IBM.
 *
 * Given a string with repeated characters, rearrange the string so that no
 * two adjacent characters are the same. If this is not possible, return
 * std::nullopt.
 *
 * For example, given "aaabbc", you could return "ababac". Given "aaab",
 * return std::nullopt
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
 * Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
 * chosen twice in a row; the character held from the previous step goes back in. Always spending the most
 * frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
 * exactly when one exists. If the heap is empty while a held character still has copies left, only that
 * character remains and it would have to sit next to itself, so the answer is std::nullopt.
 *
 * <p>Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
 * Characters are bytes (ASCII); there is no null input.
 *
 * <p>Time Complexity: O(n log k) for k distinct characters
 * <p>Space Complexity: O(k)
 */
static std::optional<std::string> rearrangeNoAdjacent(const std::string& s) {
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
    std::optional<CountChar> held;           // {count, char} skipped this step
    while (!heap.empty() || held) {
        if (heap.empty()) {
            return std::nullopt;             // only the held character is left
        }
        const CountChar top = heap.top();
        heap.pop();
        result.push_back(static_cast<char>(top.second));
        if (held) {
            heap.push(*held);
        }
        held = top.first - 1 > 0 ? std::optional<CountChar>(CountChar{top.first - 1, top.second}) : std::nullopt;
    }
    return result;
}

/** Independent feasibility rule: the most common character may fill at most every other slot. */
static bool canRearrange(const std::string& s) {
    if (s.empty()) {
        return true;
    }
    std::array<int32_t, 256> counts{};
    int32_t max = 0;
    for (const char c : s) {
        max = std::max(max, ++counts[static_cast<unsigned char>(c)]);
    }
    return max <= (static_cast<int32_t>(s.size()) + 1) / 2;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::optional<std::string>& value) {
    return value ? *value : "null";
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

static bool noEqualNeighbours(const std::string& text) {
    for (size_t i = 1; i < text.size(); i++) {
        if (text[i] == text[i - 1]) {
            return false;
        }
    }
    return true;
}

static std::string sorted(std::string text) {
    std::sort(text.begin(), text.end());
    return text;
}

static bool valid(const std::string& original, const std::string& result) {
    return sorted(result) == sorted(original) && noEqualNeighbours(result);
}

static bool search(std::array<int32_t, 128>& counts, size_t remaining, int32_t last) {
    if (remaining == 0) {
        return true;
    }
    for (int32_t c = 0; c < static_cast<int32_t>(counts.size()); c++) {
        if (counts[static_cast<size_t>(c)] > 0 && c != last) {
            counts[static_cast<size_t>(c)]--;
            const bool found = search(counts, remaining - 1, c);
            counts[static_cast<size_t>(c)]++;
            if (found) {
                return true;
            }
        }
    }
    return false;
}

/** Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built). */
static bool existsByPermutations(const std::string& s) {
    std::array<int32_t, 128> counts{};
    for (const char c : s) {
        counts[static_cast<size_t>(c)]++;
    }
    return search(counts, s.size(), -1);
}

int main() {
    std::optional<std::string> result = rearrangeNoAdjacent("aaabbc");
    check(1, result == std::optional<std::string>("ababac"), "prompt example | Expected: ababac, Got: " + show(result));

    result = rearrangeNoAdjacent("aaab");
    check(2, !result.has_value(), "prompt example, impossible | Expected: null, Got: " + show(result));

    check(3, rearrangeNoAdjacent("") == std::optional<std::string>(""), "empty string");
    check(4, rearrangeNoAdjacent("a") == std::optional<std::string>("a"), "single character");
    check(5, !rearrangeNoAdjacent("aa").has_value(), "two equal characters | Expected: null");

    result = rearrangeNoAdjacent("aab");
    check(6, result == std::optional<std::string>("aba"), "the tightest possible fit | Expected: aba, Got: " + show(result));

    result = rearrangeNoAdjacent("abcabc");
    check(7, result && valid("abcabc", *result), "already balanced | Got: " + show(result));

    std::vector<std::string> bad;
    for (const std::string letters : {"ab", "abc"}) {
        for (int length = 0; length < 8; length++) {
            int total = 1;
            for (int i = 0; i < length; i++) {
                total *= static_cast<int>(letters.size());
            }
            for (int code = 0; code < total; code++) {
                std::string s;
                int rest = code;
                for (int i = 0; i < length; i++) {
                    s.push_back(letters[static_cast<size_t>(rest) % letters.size()]);
                    rest /= static_cast<int>(letters.size());
                }
                const std::optional<std::string> r = rearrangeNoAdjacent(s);
                const bool exists = existsByPermutations(s);
                if (exists != r.has_value() || (r && !valid(s, *r))) {
                    bad.push_back(s);
                }
            }
        }
    }
    check(8, bad.empty(), "every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over "
                          "permutations | Bad: " + firstThree(bad));

    Random rng(51);
    bad.clear();
    int possible = 0;
    for (int round = 0; round < 500; round++) {
        std::string s;
        const int32_t length = rng.nextInt(31);
        for (int32_t i = 0; i < length; i++) {
            s.push_back("abcde"[rng.nextInt(5)]);
        }
        const std::optional<std::string> r = rearrangeNoAdjacent(s);
        if (r) {
            possible++;
        }
        if (r.has_value() != canRearrange(s) || (r && !valid(s, *r))) {
            bad.push_back(s);
        }
    }
    check(9, bad.empty(), std::format("500 seeded random strings agree with the max-count <= ceil(n/2) rule ({} possible) | Bad: {}",
                                      possible, firstThree(bad)));

    // Java-specific extra: a large input on the feasibility boundary.
    std::string big;
    for (int i = 0; i < 100000; i++) {
        big.push_back(i % 2 == 0 ? 'a' : 'b');
    }
    big.append(99999, 'c');
    const std::optional<std::string> bigResult = rearrangeNoAdjacent(big);
    check(10, bigResult && valid(big, *bigResult),
          "199999 characters near the feasibility boundary are rearranged validly");

    return failures > 0 ? 1 : 0;
}
