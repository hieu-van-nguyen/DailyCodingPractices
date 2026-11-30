/*
 * This problem was asked by Dropbox.
 *
 * Given a string s and a list of words words, where each word is the same
 * length, find all starting indices of substrings in s that is a
 * concatenation of every word in words exactly once.
 *
 * For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
 * return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
 * index 13.
 *
 * Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
 * there are no substrings composed of "dog" and "cat" in s.
 *
 * The order of the indices does not matter.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

static std::unordered_map<std::string, int32_t> countWords(const std::vector<std::string>& words) {
    std::unordered_map<std::string, int32_t> counts;
    for (const std::string& word : words) {
        ++counts[word];
    }
    return counts;
}

/**
 * Let L be the common word length and m the number of words. A match is a window of length L * m that splits
 * into m consecutive L-sized chunks whose multiset equals {@code words}. Any start index falls into one of L
 * residue classes mod L, so slide a word-sized window separately within each class: add the word entering on
 * the right, and whenever a word is over-represented drop words from the left until it is fine again. When
 * the window holds exactly m valid words, record the start. Repeated words in {@code words} are handled by
 * counting multiplicities, and a word must be used exactly as many times as it appears.
 *
 * <p>Returns the matching start indices in increasing order. An empty {@code words} list (or an empty
 * string) returns an empty vector.
 *
 * <p>Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
 * <p>Space Complexity: O(m)
 */
static std::vector<int32_t> findConcatenations(const std::string& s, const std::vector<std::string>& words) {
    std::vector<int32_t> results;
    if (words.empty() || s.empty()) {
        return results;
    }

    const auto wordLen = static_cast<int32_t>(words[0].size());
    const auto totalWords = static_cast<int32_t>(words.size());
    const auto length = static_cast<int32_t>(s.size());
    const std::unordered_map<std::string, int32_t> need = countWords(words);

    const auto wordAt = [&s, wordLen](int32_t start) {
        return s.substr(static_cast<size_t>(start), static_cast<size_t>(wordLen));
    };

    for (int32_t offset = 0; offset < wordLen; ++offset) {
        int32_t left = offset;
        std::unordered_map<std::string, int32_t> window;
        int32_t matched = 0;
        for (int32_t right = offset; right < length - wordLen + 1; right += wordLen) {
            const std::string word = wordAt(right);
            const auto needed = need.find(word);
            if (needed != need.end()) {
                ++window[word];
                ++matched;
                while (window[word] > needed->second) {
                    --window[wordAt(left)];
                    --matched;
                    left += wordLen;
                }
                if (matched == totalWords) {
                    results.push_back(left);
                    --window[wordAt(left)];
                    --matched;
                    left += wordLen;
                }
            } else {
                window.clear();
                matched = 0;
                left = right + wordLen;
            }
        }
    }

    std::sort(results.begin(), results.end());
    return results;
}

/** Independent oracle: test every start by chunking and comparing multisets. */
static std::vector<int32_t> findConcatenationsBruteForce(const std::string& s, const std::vector<std::string>& words) {
    std::vector<int32_t> results;
    if (words.empty() || s.empty()) {
        return results;
    }
    const auto wordLen = static_cast<int32_t>(words[0].size());
    const auto total = static_cast<int32_t>(words.size());
    const std::unordered_map<std::string, int32_t> need = countWords(words);
    for (int32_t i = 0; i <= static_cast<int32_t>(s.size()) - wordLen * total; ++i) {
        std::vector<std::string> chunks;
        for (int32_t k = 0; k < total; ++k) {
            chunks.push_back(s.substr(static_cast<size_t>(i + k * wordLen), static_cast<size_t>(wordLen)));
        }
        if (countWords(chunks) == need) {
            results.push_back(i);
        }
    }
    return results;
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

    bool nextBoolean() {
        return next(1) != 0;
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

/** Java's List.toString form: [a, b, c]. */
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

struct Case {
    std::string s;
    std::vector<std::string> words;
    std::vector<int32_t> expected;
};

int main() {
    const std::vector<Case> cases = {
        {"dogcatcatcodecatdog", {"cat", "dog"}, {0, 13}},
        {"barfoobazbitbyte", {"dog", "cat"}, {}},
        {"barfoothefoobarman", {"foo", "bar"}, {0, 9}},
        {"wordgoodgoodgoodbestword", {"word", "good", "best", "word"}, {}},
        {"wordgoodgoodgoodbestword", {"word", "good", "best", "good"}, {8}},
        {"aaaa", {"aa", "aa"}, {0}},                    // non-overlapping chunks only
        {"aaa", {"a", "a"}, {0, 1}},                    // overlapping windows both count
        {"", {"a"}, {}},
        {"abc", {}, {}},
        {"lingmindraboofooowingdingbarrwingmonkeypoundcake", {"fooo", "barr", "wing", "ding", "wing"}, {13}},
        {"catcat", {"cat", "dog"}, {}},                 // each word must be used exactly once
    };
    int number = 0;
    for (const Case& c : cases) {
        ++number;
        const std::vector<int32_t> result = findConcatenations(c.s, c.words);
        check(number, result == c.expected,
              std::format("s=\"{}\", words={} | Expected: {}, Got: {}", c.s, fmt(c.words), fmt(c.expected), fmt(result)));
    }

    ++number;
    JavaRandom rng(4);
    std::vector<std::string> mismatches;
    for (int round = 0; round < 400; ++round) {
        std::string s;
        const int32_t length = rng.nextInt(15);
        for (int32_t i = 0; i < length; ++i) {
            s += rng.nextBoolean() ? 'a' : 'b';
        }
        const int32_t wordLen = 1 + rng.nextInt(2);
        std::vector<std::string> words;
        const int32_t count = 1 + rng.nextInt(3);
        for (int32_t w = 0; w < count; ++w) {
            std::string word;
            for (int32_t i = 0; i < wordLen; ++i) {
                word += rng.nextBoolean() ? 'a' : 'b';
            }
            words.push_back(word);
        }
        if (findConcatenations(s, words) != findConcatenationsBruteForce(s, words)) {
            mismatches.push_back(s + " " + fmt(words));
        }
    }
    const std::vector<std::string> shown(mismatches.begin(),
                                         mismatches.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, mismatches.size())));
    check(number, mismatches.empty(),
          "400 seeded random cases (repeated words included) match the oracle | "
          "Mismatches: " + fmt(shown));

    return failures > 0 ? 1 : 0;
}
