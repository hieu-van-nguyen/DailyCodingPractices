/*
 * This problem was asked by Microsoft.
 *
 * Given a string and a pattern, find the starting indices of all
 * occurrences of the pattern in the string. For example, given the string
 * "abracadabra" and the pattern "abr", you should return [0, 7]
 *
 * This problem was asked by Dropbox.
 *
 * Implement an efficient string matching algorithm.
 *
 * That is, given a string of length N and a pattern of length k, write a
 * program that searches for the pattern in the string with less than
 * O(N * k) worst-case time complexity.
 *
 * If the pattern is found, return the start index of its location. If not,
 * return False.
 *
 * (The second prompt is the same KMP search, stopping at the first match:
 * `findFirstOccurrence`. In C++ "False" is expressed as std::nullopt.)
 */

#include <chrono>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

// Strings are ASCII here, so std::string bytes stand in for Java chars.

/** fail[i] = length of the longest proper prefix of pattern[0..i] that is also its suffix. */
static std::vector<std::size_t> failureTable(const std::string& pattern) {
    std::vector<std::size_t> fail(pattern.size(), 0);
    std::size_t k = 0;
    for (std::size_t i = 1; i < pattern.size(); i++) {
        while (k > 0 && pattern[i] != pattern[k]) {
            k = fail[k - 1];
        }
        if (pattern[i] == pattern[k]) {
            k++;
        }
        fail[i] = k;
    }
    return fail;
}

/**
 * Knuth-Morris-Pratt. First build `fail`, where fail[i] is the length of the longest proper prefix of
 * pattern[0..i] that is also its suffix. While scanning the text, a mismatch falls back to fail[matched - 1]
 * instead of restarting, so no text character is examined twice. After a full match, fall back the same way
 * so overlapping occurrences are found too ("aa" occurs three times in "aaaa").
 *
 * Returns the start indices in increasing order. An empty pattern is rejected with
 * std::invalid_argument because it matches at every position and the intended answer is unclear.
 *
 * Time Complexity: O(n + m)
 * Space Complexity: O(m)
 */
static std::vector<int32_t> findAllOccurrences(const std::string& text, const std::string& pattern) {
    if (pattern.empty()) {
        throw std::invalid_argument("pattern must not be empty");
    }
    const std::vector<std::size_t> fail = failureTable(pattern);
    std::vector<int32_t> matches;
    std::size_t matched = 0;
    for (std::size_t i = 0; i < text.size(); i++) {
        const char c = text[i];
        while (matched > 0 && c != pattern[matched]) {
            matched = fail[matched - 1];
        }
        if (c == pattern[matched]) {
            matched++;
        }
        if (matched == pattern.size()) {
            matches.push_back(static_cast<int32_t>(i + 1 - pattern.size()));
            matched = fail[matched - 1];
        }
    }
    return matches;
}

/**
 * The same Knuth-Morris-Pratt scan, stopping at the first full match, so the worst case stays O(N + k)
 * (never O(N * k)) and a match near the start returns without reading the rest of the text. Returns the
 * start index of the first occurrence, or std::nullopt when there is none (the Python returns False; an
 * empty optional keeps index 0 distinct from "not found"). An empty pattern throws
 * std::invalid_argument, as in findAllOccurrences.
 *
 * Time Complexity: O(N + k)
 * Space Complexity: O(k)
 */
static std::optional<int32_t> findFirstOccurrence(const std::string& text, const std::string& pattern) {
    if (pattern.empty()) {
        throw std::invalid_argument("pattern must not be empty");
    }
    const std::vector<std::size_t> fail = failureTable(pattern);
    std::size_t matched = 0;
    for (std::size_t i = 0; i < text.size(); i++) {
        const char c = text[i];
        while (matched > 0 && c != pattern[matched]) {
            matched = fail[matched - 1];
        }
        if (c == pattern[matched]) {
            matched++;
        }
        if (matched == pattern.size()) {
            return static_cast<int32_t>(i + 1 - pattern.size());
        }
    }
    return std::nullopt;
}

/** Independent oracle: compare the pattern at every start position. */
static std::vector<int32_t> findAllOccurrencesBruteForce(const std::string& text, const std::string& pattern) {
    std::vector<int32_t> result;
    for (std::size_t i = 0; i + pattern.size() <= text.size(); i++) {
        if (text.compare(i, pattern.size(), pattern) == 0) {
            result.push_back(static_cast<int32_t>(i));
        }
    }
    return result;
}

// --- Test Suite ---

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

    bool nextBoolean() {
        return next(1) != 0;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string randomString(JavaRandom& rng, int32_t length) {
    std::string sb;
    for (int32_t i = 0; i < length; i++) {
        sb.push_back(rng.nextBoolean() ? 'a' : 'b');
    }
    return sb;
}

/** Java's List<Integer>.toString(): [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(items[i]);
    }
    return out + "]";
}

/** Java's Integer.toString() / "null" for a nullable Integer. */
static std::string fmt(const std::optional<int32_t>& item) {
    return item.has_value() ? std::to_string(*item) : "null";
}

int main() {
    const std::vector<std::pair<std::string, std::string>> cases = {
        {"abracadabra", "abr"}, {"abracadabra", "a"}, {"aaaa", "aa"},   {"abcdef", "xyz"},
        {"abc", "abc"},         {"abc", "abcd"},      {"", "a"},        {"ababababab", "abab"},
        {"aabaaabaaac", "aabaaac"}, {"mississippi", "issi"},
    };
    const std::vector<std::vector<int32_t>> expecteds = {
        {0, 7}, {0, 3, 5, 7, 10}, {0, 1, 2},   // overlapping matches
        {},     {0},              {},          // pattern longer than text
        {},     {0, 2, 4, 6},     {4},         // forces KMP fallbacks
        {1, 4}};
    int number = 0;
    for (std::size_t i = 0; i < cases.size(); i++) {
        number++;
        const std::vector<int32_t> result = findAllOccurrences(cases[i].first, cases[i].second);
        check(number, result == expecteds[i],
              std::format("text='{}', pattern='{}' | Expected: {}, Got: {}", cases[i].first, cases[i].second,
                          fmt(expecteds[i]), fmt(result)));
    }

    number++;
    bool threw = false;
    try {
        findAllOccurrences("abc", "");
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "empty pattern raises IllegalArgumentException");

    number++;
    JavaRandom rng(36);
    int32_t bad = 0;
    for (int round = 0; round < 600; round++) {
        const std::string text = randomString(rng, rng.nextInt(17));
        const std::string pattern = randomString(rng, 1 + rng.nextInt(5));
        if (findAllOccurrences(text, pattern) != findAllOccurrencesBruteForce(text, pattern)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("600 seeded random cases match the brute-force scan | Bad: {}", bad));

    struct FirstCase {
        std::string text;
        std::string pattern;
        std::optional<int32_t> expected;
    };
    const std::vector<FirstCase> firstCases = {
        {"abracadabra", "cad", 4},   {"abracadabra", "abr", 0}, {"abracadabra", "xyz", std::nullopt},
        {"aaaa", "aa", 0},           {"mississippi", "issip", 4}, {"abc", "abcd", std::nullopt},
        {"", "a", std::nullopt},
    };
    for (const FirstCase& c : firstCases) {
        number++;
        const std::optional<int32_t> result = findFirstOccurrence(c.text, c.pattern);
        const bool ok = c.expected == result;
        check(number, ok,
              std::format("first occurrence of '{}' in '{}' | Expected: {}, Got: {}", c.pattern, c.text,
                          fmt(c.expected), fmt(result)));
    }

    number++;
    bad = 0;
    for (int round = 0; round < 600; round++) {
        const std::string text = randomString(rng, rng.nextInt(17));
        const std::string pattern = randomString(rng, 1 + rng.nextInt(5));
        const std::size_t found = text.find(pattern);
        const std::optional<int32_t> expected =
            found == std::string::npos ? std::nullopt : std::optional<int32_t>(static_cast<int32_t>(found));
        const std::optional<int32_t> result = findFirstOccurrence(text, pattern);
        if (result != expected) {
            bad++;
        }
    }
    check(number, bad == 0,
          std::format("600 seeded random cases match String.indexOf, with null (not 0) for no match | Bad: {}", bad));

    number++;
    // Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
    const std::string text(200000, 'a');
    const std::string pattern = std::string(1000, 'a') + "b";
    const auto started = std::chrono::steady_clock::now();
    const std::optional<int32_t> result = findFirstOccurrence(text, pattern);
    const double elapsed = std::chrono::duration<double>(std::chrono::steady_clock::now() - started).count();
    check(number, !result.has_value() && elapsed < 2,
          std::format("a naive-scan worst case (200000 x 1001) finishes in linear time | {:.3f}s", elapsed));

    number++;
    threw = false;
    try {
        findFirstOccurrence("abc", "");
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "empty pattern raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
