/*
 * This problem was asked by Square.
 *
 * Given a string and a set of characters, return the shortest substring
 * containing all the characters in the set.
 *
 * For example, given the string "figehaeci" and the set of characters
 * {a, e, i}, you should return "aeci".
 *
 * If there is no substring containing all the characters in the set,
 * return std::nullopt.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/**
 * Variable-size sliding window. Expand {@code right} one character at a time, tracking how many times each
 * needed character appears in the window and how many <em>distinct</em> needed characters are currently
 * covered ({@code formed}). Whenever every needed character is covered, record the window if it's the
 * shortest so far, then shrink from {@code left} until coverage breaks, and keep expanding.
 *
 * <p>An empty character set is trivially satisfied by the empty string. Ties for shortest return the
 * leftmost window. Returns {@code std::nullopt} when no substring contains every character of the set.
 * Characters are bytes (ASCII).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(k), where k is the size of the character set
 */
static std::optional<std::string> shortestSubstring(const std::string& s, const std::set<char>& chars) {
    const std::set<char>& need = chars;
    if (need.empty()) {
        return std::string();
    }

    std::unordered_map<char, int32_t> counts;
    size_t formed = 0;
    bool found = false;
    size_t bestStart = 0;
    size_t bestEnd = 0;
    size_t left = 0;

    for (size_t right = 0; right < s.size(); ++right) {
        const char ch = s[right];
        if (need.contains(ch)) {
            if (++counts[ch] == 1) {
                ++formed;
            }
        }

        while (formed == need.size()) {
            if (!found || right - left + 1 < bestEnd - bestStart) {
                found = true;
                bestStart = left;
                bestEnd = right + 1;
            }
            const char leftCh = s[left];
            if (need.contains(leftCh)) {
                if (--counts[leftCh] == 0) {
                    --formed;
                }
            }
            ++left;
        }
    }

    if (!found) {
        return std::nullopt;
    }
    return s.substr(bestStart, bestEnd - bestStart);
}

/** Independent oracle: check every substring, shortest first, leftmost first. */
static std::optional<std::string> shortestSubstringBruteForce(const std::string& s, const std::set<char>& chars) {
    if (chars.empty()) {
        return std::string();
    }
    for (size_t length = 1; length <= s.size(); ++length) {
        for (size_t start = 0; start + length <= s.size(); ++start) {
            const std::string candidate = s.substr(start, length);
            bool all = true;
            for (const char c : chars) {
                if (candidate.find(c) == std::string::npos) {
                    all = false;
                    break;
                }
            }
            if (all) {
                return candidate;
            }
        }
    }
    return std::nullopt;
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

/** Java's TreeSet.toString form: [a, e, i] (the std::set is already sorted). */
static std::string fmt(const std::set<char>& values) {
    std::string out = "[";
    bool first = true;
    for (const char c : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += c;
    }
    return out + "]";
}

/** String.valueOf of a possibly-null string: "null" for std::nullopt. */
static std::string show(const std::optional<std::string>& value) {
    return value ? *value : "null";
}

int main() {
    const std::vector<std::string> strings = {"figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"};
    const std::vector<std::set<char>> sets = {
        {'a', 'e', 'i'}, {'z'}, {'a'}, {'a', 'b'}, {'a'}, {}, {'A', 'B', 'C'},
    };
    // "aab" shrinks past the duplicate 'a'
    const std::vector<std::optional<std::string>> expecteds = {
        "aeci", std::nullopt, "a", "ab", std::nullopt, "", "BANC",
    };

    int number = 0;
    for (size_t i = 0; i < strings.size(); ++i) {
        ++number;
        const std::optional<std::string> result = shortestSubstring(strings[i], sets[i]);
        const bool ok = result == expecteds[i];
        check(number, ok,
              std::format("s=\"{}\", chars={} | Expected: {}, Got: {}", strings[i], fmt(sets[i]), show(expecteds[i]),
                          show(result)));
    }

    // Extra (Java): seeded random strings match the exhaustive oracle.
    ++number;
    JavaRandom rng(61);
    int bad = 0;
    for (int round = 0; round < 1000; ++round) {
        std::string s;
        const int32_t length = rng.nextInt(16);
        for (int32_t i = 0; i < length; ++i) {
            s += static_cast<char>('a' + rng.nextInt(5));
        }
        std::set<char> chars;
        const int32_t count = rng.nextInt(4);
        for (int32_t i = 0; i < count; ++i) {
            chars.insert(static_cast<char>('a' + rng.nextInt(5)));
        }
        const std::optional<std::string> got = shortestSubstring(s, chars);
        const std::optional<std::string> want = shortestSubstringBruteForce(s, chars);
        if (got != want) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random strings match the exhaustive oracle | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
