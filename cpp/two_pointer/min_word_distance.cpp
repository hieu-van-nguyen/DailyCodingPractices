/*
 * Find an efficient algorithm to find the smallest distance (measured in
 * number of words) between any two given words in a string.
 *
 * For example, given words "hello", and "world" and a text content of
 * "dog cat hello cat dog dog hello cat world", return 1 because there's
 * only one word "cat" in between the two words.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

std::optional<int32_t> smaller(const std::optional<int32_t>& best, int32_t gap) {
    return best ? std::min(*best, gap) : gap;
}

/** Java's Character.isWhitespace / isSpaceChar restricted to ASCII bytes (the tests are ASCII). */
bool isSpace(char c) {
    const auto u = static_cast<unsigned char>(c);
    return u == ' ' || (u >= 9 && u <= 13) || (u >= 0x1C && u <= 0x1F);
}

/** Splits on runs of whitespace (like Python's str.split()); no empty words are produced. */
std::vector<std::string> splitWords(const std::string& text) {
    std::vector<std::string> words;
    std::optional<size_t> start;
    for (size_t i = 0; i < text.size(); i++) {
        if (isSpace(text[i])) {
            if (start) {
                words.push_back(text.substr(*start, i - *start));
                start.reset();
            }
        } else if (!start) {
            start = i;
        }
    }
    if (start) {
        words.push_back(text.substr(*start));
    }
    return words;
}

}  // namespace

/**
 * Single pass, remembering only the most recent position of each target word. Whenever one of them appears,
 * compare it with the last position of the *other* word: that's the closest earlier occurrence of the other
 * word, so checking at every occurrence covers every candidate pair. Distance is the number of words strictly
 * between the two, i.e. |position difference| - 1.
 *
 * If word1 and word2 are the same word, the answer is the smallest gap between two different occurrences of
 * it. Returns std::nullopt if either word is absent (or a repeated word occurs only once). Matching is exact and
 * case-sensitive on whitespace-separated words.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) beyond the split words
 */
std::optional<int32_t> minWordDistance(const std::string& text, const std::string& word1,
                                       const std::string& word2) {
    const std::vector<std::string> words = splitWords(text);
    std::optional<int32_t> last1;
    std::optional<int32_t> last2;
    std::optional<int32_t> best;
    const bool same = word1 == word2;

    for (int32_t position = 0; position < static_cast<int32_t>(words.size()); position++) {
        const std::string& word = words[static_cast<size_t>(position)];
        if (same) {
            if (word == word1) {
                if (last1) {
                    best = smaller(best, position - *last1 - 1);
                }
                last1 = position;
            }
            continue;
        }

        if (word == word1) {
            last1 = position;
            if (last2) {
                best = smaller(best, position - *last2 - 1);
            }
        } else if (word == word2) {
            last2 = position;
            if (last1) {
                best = smaller(best, position - *last1 - 1);
            }
        }
    }
    return best;
}

/** Independent oracle: every pair of distinct positions holding the two words. */
std::optional<int32_t> minWordDistanceBruteForce(const std::string& text, const std::string& word1,
                                                 const std::string& word2) {
    const std::vector<std::string> words = splitWords(text);
    std::optional<int32_t> best;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t j = i + 1; j < words.size(); j++) {
            const bool pair = (words[i] == word1 && words[j] == word2) || (words[i] == word2 && words[j] == word1);
            if (pair) {
                best = smaller(best, static_cast<int32_t>(j - i) - 1);
            }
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

/** Java's Integer.toString / "null" for a nullable Integer. */
static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

int main() {
    struct Case {
        std::string text;
        std::string word1;
        std::string word2;
        std::optional<int32_t> expected;
    };

    const std::string text = "dog cat hello cat dog dog hello cat world";
    const std::vector<Case> cases = {
        {text, "hello", "world", 1},
        {text, "world", "hello", 1},  // argument order doesn't matter
        {"a b", "a", "b", 0},         // adjacent words
        {"a x y z b", "a", "b", 3},
        {"a x b y a", "a", "b", 1},  // both 'a's are one word away from 'b'
        {"a b x x x a", "a", "b", 0},
        {text, "hello", "missing", std::nullopt},
        {text, "missing", "hello", std::nullopt},
        {"", "a", "b", std::nullopt},
        {"a x a", "a", "a", 1},  // same word: gap between its two occurrences
        {"a a", "a", "a", 0},
        {"a x y", "a", "a", std::nullopt},            // one occurrence can't pair with itself
        {"hello world", "hell", "world", std::nullopt},  // substring is not a word match
    };

    int number = 0;
    for (const Case& c : cases) {
        number++;
        const std::optional<int32_t> result = minWordDistance(c.text, c.word1, c.word2);
        check(number, result == c.expected,
              std::format("text=\"{}\", \"{}\" vs \"{}\" | Expected: {}, Got: {}", c.text, c.word1, c.word2,
                          fmt(c.expected), fmt(result)));
    }

    // Extra (Java): random texts over a tiny vocabulary against the all-pairs oracle; irregular whitespace.
    number++;
    JavaRandom rng(23);
    const std::vector<std::string> vocabulary = {"a", "b", "c", "d"};
    int bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::string sb;
        const int length = rng.nextInt(12);
        for (int i = 0; i < length; i++) {
            sb += vocabulary[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(vocabulary.size())))];
            sb += i % 3 == 0 ? " \t " : " ";
        }
        const std::string& w1 = vocabulary[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(vocabulary.size())))];
        const std::string& w2 = vocabulary[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(vocabulary.size())))];
        if (minWordDistance(sb, w1, w2) != minWordDistanceBruteForce(sb, w1, w2)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random texts match the all-pairs oracle | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
