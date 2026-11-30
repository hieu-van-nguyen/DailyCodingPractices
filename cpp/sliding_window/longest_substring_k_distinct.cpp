/*
 * This problem was asked by Amazon.
 *
 * Given an integer k and a string s, find the length of the longest substring
 * that contains at most k distinct characters.
 *
 * For example, given s = "abcba" and k = 2, the longest substring with k
 * distinct characters is "bcb".
 *
 * This problem was asked by Google.
 *
 * A girl is walking along an apple orchard with a bag in each hand. She
 * likes to pick apples from each tree as she goes along, but is meticulous
 * about not putting different kinds of apples in the same bag.
 *
 * Given an input describing the types of apples she will pass on her path,
 * in order, determine the length of the longest portion of her path that
 * consists of just two types of apple trees.
 *
 * For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
 * portion will involve types 1 and 3, with a length of four.
 *
 * (The orchard is the same problem with k = 2 and a list of tree types
 * instead of a string: the function only indexes and iterates, so any
 * list of items with equality and std::hash works.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/**
 * Classic variable-size sliding window: expand the right edge, and while the window holds more than k
 * distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
 * the input is empty. Works on any list of items (the orchard version); the std::string overload treats each
 * byte (ASCII char) as an item.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(k) for the item-count window
 */
template <typename T>
static int32_t longestSubstringKDistinct(const std::vector<T>& s, int32_t k) {
    if (k <= 0 || s.empty()) {
        return 0;
    }

    std::unordered_map<T, int32_t> counts;
    size_t left = 0;
    int32_t best = 0;

    for (size_t right = 0; right < s.size(); ++right) {
        ++counts[s[right]];

        while (counts.size() > static_cast<size_t>(k)) {
            const T leftItem = s[left];
            if (--counts[leftItem] == 0) {
                counts.erase(leftItem);
            }
            ++left;
        }

        best = std::max(best, static_cast<int32_t>(right - left + 1));
    }

    return best;
}

/** The string version of the problem. */
static int32_t longestSubstringKDistinct(const std::string& s, int32_t k) {
    const std::vector<char> chars(s.begin(), s.end());
    return longestSubstringKDistinct(chars, k);
}

// --- Test Suite ---

/** Java-style uniform LCG (java.util.Random), so seeds reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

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
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString / Arrays.toString form: [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

/** Java's subList(0, min(n, size)). */
static std::vector<std::string> head(const std::vector<std::string>& v, size_t n) {
    return {v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min(n, v.size()))};
}

int main() {
    const std::vector<std::string> strings = {"abcba", "aa", "", "abc", "eceba", "aaaa"};
    const std::vector<int32_t> ks = {2, 1, 2, 0, 2, 5};
    // "bcb", "aa", -, -, "ece", k larger than distinct chars present
    const std::vector<int32_t> expecteds = {3, 2, 0, 0, 3, 4};

    int number = 0;
    for (size_t i = 0; i < strings.size(); ++i) {
        ++number;
        const int32_t result = longestSubstringKDistinct(strings[i], ks[i]);
        check(number, result == expecteds[i],
              std::format("s: \"{}\", k: {} | Expected: {}, Got: {}", strings[i], ks[i], expecteds[i], result));
    }

    const std::vector<std::vector<int32_t>> orchards = {
        {2, 1, 2, 3, 3, 1, 3, 5},      // the prompt: trees 1 and 3
        {1, 2, 1},
        {0, 1, 2, 2},
        {1, 2, 3, 2, 2},
        {7},
        {},
    };
    const std::vector<int32_t> orchardExpected = {4, 3, 3, 4, 1, 0};
    for (size_t i = 0; i < orchards.size(); ++i) {
        ++number;
        const int32_t result = longestSubstringKDistinct(orchards[i], 2);
        check(number, result == orchardExpected[i],
              std::format("orchard {}, k=2 | Expected: {}, Got: {}", fmt(orchards[i]), orchardExpected[i], result));
    }

    JavaRandom rng(81);
    std::vector<std::string> bad;
    for (int round = 0; round < 500; ++round) {
        std::vector<int32_t> trees;
        const int32_t length = rng.nextInt(13);
        for (int32_t i = 0; i < length; ++i) {
            trees.push_back(rng.nextInt(5));
        }
        const int32_t k = 1 + rng.nextInt(3);
        int32_t expected = 0;
        for (size_t i = 0; i < trees.size(); ++i) {
            for (size_t j = i; j <= trees.size(); ++j) {
                const std::set<int32_t> window(trees.begin() + static_cast<std::ptrdiff_t>(i),
                                               trees.begin() + static_cast<std::ptrdiff_t>(j));
                if (window.size() <= static_cast<size_t>(k)) {
                    expected = std::max(expected, static_cast<int32_t>(j - i));
                }
            }
        }
        if (longestSubstringKDistinct(trees, k) != expected) {
            bad.push_back(fmt(trees) + " k=" + std::to_string(k));
        }
    }
    ++number;
    check(number, bad.empty(),
          std::format("500 seeded random orchards match checking every window | Bad: {}", fmt(head(bad, 2))));

    return failures > 0 ? 1 : 0;
}
