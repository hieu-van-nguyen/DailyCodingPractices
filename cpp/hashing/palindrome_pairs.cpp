/*
 * This problem was asked by Airbnb.
 *
 * Given a list of words, find all pairs of unique indices such that the
 * concatenation of the two words is a palindrome.
 *
 * For example, given the list ["code", "edoc", "da", "d"], return
 * [(0, 1), (1, 0), (2, 3)]
 *
 * (Each pair is returned as a std::array{i, j}; the result list is sorted.)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; --i) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rnd.nextInt(i))]);
    }
}

using IndexPair = std::array<int32_t, 2>;

// Words are compared as ASCII/bytes (the tests only use ASCII).
bool isPalindrome(const std::string& s) {
    if (s.empty()) {
        return true;
    }
    for (size_t i = 0, j = s.size() - 1; i < j; ++i, --j) {
        if (s[i] != s[j]) {
            return false;
        }
    }
    return true;
}

std::string reverse(const std::string& s) {
    return {s.rbegin(), s.rend()};
}

int64_t encode(int32_t i, int32_t j) {
    return static_cast<int64_t>((static_cast<uint64_t>(static_cast<uint32_t>(i)) << 32) | static_cast<uint32_t>(j));
}

std::vector<IndexPair> decode(const std::set<int64_t>& sortedPairs) {
    std::vector<IndexPair> result;
    for (const int64_t pair : sortedPairs) {
        result.push_back({static_cast<int32_t>(pair >> 32), static_cast<int32_t>(static_cast<uint32_t>(pair))});
    }
    return result;
}

/**
 * Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
 * reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
 * lookup table).
 *
 * For each word, try every split into (left, right). If `left` is itself a palindrome, then any
 * other word equal to reverse(right), placed *before* this word, completes a palindrome:
 * reverse(right) + left + right. Symmetrically, if `right` is a palindrome, a word equal to
 * reverse(left) placed *after* works: left + right + reverse(left). The lookup is a hash map from
 * word to index, so each candidate is O(1). Results are collected in a sorted set (some pairs are
 * discovered from both sides) and returned in order.
 *
 * Time Complexity: O(n * k^2), where k is the maximum word length
 * Space Complexity: O(n * k)
 */
std::vector<IndexPair> palindromePairs(const std::vector<std::string>& words) {
    std::unordered_map<std::string, int32_t> indexOf;
    for (size_t i = 0; i < words.size(); ++i) {
        indexOf[words[i]] = static_cast<int32_t>(i);
    }
    std::set<int64_t> pairs;

    for (size_t w = 0; w < words.size(); ++w) {
        const auto i = static_cast<int32_t>(w);
        const std::string& word = words[w];
        for (size_t cut = 0; cut <= word.size(); ++cut) {
            const std::string left = word.substr(0, cut);
            const std::string right = word.substr(cut);
            if (isPalindrome(left)) {
                const auto it = indexOf.find(reverse(right));
                if (it != indexOf.end() && it->second != i) {
                    pairs.insert(encode(it->second, i));
                }
            }
            if (isPalindrome(right)) {
                const auto it = indexOf.find(reverse(left));
                if (it != indexOf.end() && it->second != i) {
                    pairs.insert(encode(i, it->second));
                }
            }
        }
    }
    return decode(pairs);
}

/** Independent O(n^2 * k) oracle used only to cross-check small inputs. */
std::vector<IndexPair> palindromePairsBruteForce(const std::vector<std::string>& words) {
    std::set<int64_t> pairs;
    for (size_t i = 0; i < words.size(); ++i) {
        for (size_t j = 0; j < words.size(); ++j) {
            if (i != j && isPalindrome(words[i] + words[j])) {
                pairs.insert(encode(static_cast<int32_t>(i), static_cast<int32_t>(j)));
            }
        }
    }
    return decode(pairs);
}

}  // namespace

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List<String>.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

static std::string show(const std::vector<IndexPair>& pairs) {
    std::string out = "[";
    for (size_t i = 0; i < pairs.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("({}, {})", pairs[i][0], pairs[i][1]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<std::string>> inputs = {
        {"code", "edoc", "da", "d"},
        {},
        {"a"},
        {"abc"},
        {"bat", "tab", "cat"},
        {"abcd", "dcba", "lls", "s", "sssll"},
        {"a", ""},               // the empty word pairs with any palindrome, both orders
        {"race", "car"}};        // only one direction works: racecar, not carrace
    const std::vector<std::string> expecteds = {"[(0, 1), (1, 0), (2, 3)]", "[]", "[]", "[]", "[(0, 1), (1, 0)]",
        "[(0, 1), (1, 0), (2, 4), (3, 2)]", "[(0, 1), (1, 0)]", "[(0, 1)]"};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        const std::string result = show(palindromePairs(inputs[i]));
        check(number, result == expecteds[i], std::format("words={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    ++number;
    JavaRandom rng(8);
    int mismatches = 0;
    const std::string alphabet = "ab";
    for (int round = 0; round < 300; ++round) {
        std::set<std::string> pool;
        const int32_t draws = rng.nextInt(9);
        for (int32_t d = 0; d < draws; ++d) {
            std::string sb;
            const int32_t length = rng.nextInt(5);
            for (int32_t c = 0; c < length; ++c) {
                sb += alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))];
            }
            pool.insert(sb);
        }
        std::vector<std::string> words(pool.begin(), pool.end());
        shuffle(words, rng);
        if (show(palindromePairs(words)) != show(palindromePairsBruteForce(words))) {
            ++mismatches;
        }
    }
    check(number, mismatches == 0,
          std::format("300 seeded random distinct-word lists match the brute-force oracle | Mismatches: {}", mismatches));

    return failures > 0 ? 1 : 0;
}
