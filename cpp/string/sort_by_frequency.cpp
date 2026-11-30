/*
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 *
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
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

// Strings are UTF-8 std::string at the API; internally they are decoded to code points (std::u32string)
// so that "characters" are Unicode code points, like the Java version (surrogate pairs stay whole).

static std::u32string decodeUtf8(const std::string& s) {
    std::u32string out;
    std::size_t i = 0;
    while (i < s.size()) {
        const auto b0 = static_cast<uint32_t>(static_cast<unsigned char>(s[i]));
        std::size_t len = 1;
        uint32_t cp = b0;
        if (b0 >= 0xF0) {
            len = 4;
            cp = b0 & 0x07U;
        } else if (b0 >= 0xE0) {
            len = 3;
            cp = b0 & 0x0FU;
        } else if (b0 >= 0xC0) {
            len = 2;
            cp = b0 & 0x1FU;
        }
        if (i + len > s.size()) {  // truncated sequence: keep the raw byte
            len = 1;
            cp = b0;
        } else {
            for (std::size_t k = 1; k < len; ++k) {
                cp = (cp << 6) | (static_cast<uint32_t>(static_cast<unsigned char>(s[i + k])) & 0x3FU);
            }
        }
        out.push_back(static_cast<char32_t>(cp));
        i += len;
    }
    return out;
}

static void appendCodePoint(std::string& out, char32_t ch) {
    const auto c = static_cast<uint32_t>(ch);
    if (c < 0x80) {
        out.push_back(static_cast<char>(c));
    } else if (c < 0x800) {
        out.push_back(static_cast<char>(0xC0 | (c >> 6)));
        out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
    } else if (c < 0x10000) {
        out.push_back(static_cast<char>(0xE0 | (c >> 12)));
        out.push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
        out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
    } else {
        out.push_back(static_cast<char>(0xF0 | (c >> 18)));
        out.push_back(static_cast<char>(0x80 | ((c >> 12) & 0x3F)));
        out.push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
        out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
    }
}

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps); done on uint32_t.
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) +
                                         static_cast<uint32_t>(m)) >= 0) {
                    break;
                }
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Insertion-ordered (LinkedHashMap-like) code point counts: `order` is first-appearance order. */
struct Counts {
    std::vector<char32_t> order;
    std::unordered_map<char32_t, int32_t> counts;
};

static Counts countCodePoints(const std::string& s) {
    Counts result;
    for (const char32_t cp : decodeUtf8(s)) {
        const auto [it, inserted] = result.counts.try_emplace(cp, 0);
        if (inserted) {
            result.order.push_back(cp);
        }
        ++it->second;
    }
    return result;
}

/**
 * Count the characters (Unicode code points), then write each character repeated by its count, most frequent
 * first. Equal counts are ordered by first appearance in the input (the prompt allows any order), which makes
 * the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first). All copies of a
 * character stay together, as in the prompt's examples.
 *
 * Time Complexity: O(n + k log k) for k distinct characters
 * Space Complexity: O(n)
 */
static std::string sortByFrequency(const std::string& s) {
    const Counts c = countCodePoints(s);                       // order = first appearance
    std::vector<char32_t> ordered = c.order;
    // std::stable_sort, like Java's List.sort: ties keep first-appearance order.
    std::stable_sort(ordered.begin(), ordered.end(),
                     [&c](char32_t a, char32_t b) { return c.counts.at(a) > c.counts.at(b); });
    std::string sb;
    sb.reserve(s.size());
    for (const char32_t cp : ordered) {
        for (int32_t i = c.counts.at(cp); i > 0; --i) {
            appendCodePoint(sb, cp);
        }
    }
    return sb;
}

/** True if result is a rearrangement of original with each character's copies together and counts never increasing. */
static bool isValidFrequencySort(const std::string& original, const std::string& result) {
    std::u32string a = decodeUtf8(original);
    std::u32string b = decodeUtf8(result);
    std::sort(a.begin(), a.end());
    std::sort(b.begin(), b.end());
    if (a != b) {
        return false;
    }
    const Counts c = countCodePoints(original);
    std::vector<char32_t> groups;
    for (const char32_t cp : decodeUtf8(result)) {
        if (groups.empty() || groups.back() != cp) {
            groups.push_back(cp);
        }
    }
    if (groups.size() != c.counts.size()) {
        return false;
    }
    for (std::size_t i = 0; i + 1 < groups.size(); ++i) {
        if (c.counts.at(groups[i]) < c.counts.at(groups[i + 1])) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString() of the first `limit` strings: [a, b]. */
static std::string fmtFirst(const std::vector<std::string>& values, std::size_t limit) {
    std::string out = "[";
    const std::size_t shown = std::min(limit, values.size());
    for (std::size_t i = 0; i < shown; ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    std::string result = sortByFrequency("tweet");
    check(1, result == "tteew", "prompt example: tweet -> tteew | Got: " + result);

    check(2,
          isValidFrequencySort("tweet", "tteew") && isValidFrequencySort("tweet", "eettw") &&
              !isValidFrequencySort("tweet", "tewet") && !isValidFrequencySort("tweet", "wtteee"),
          "sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are "
          "not)");

    const std::vector<std::pair<std::string, std::string>> cases = {
        {"", ""}, {"a", "a"}, {"aab", "aab"}, {"baa", "aab"}, {"abc", "abc"}, {"cccaaa", "cccaaa"},
        {"Aabb", "bbAa"}, {"112233", "112233"}, {"mississippi", "iiiissssppm"}};
    int testNumber = 2;
    for (const auto& c : cases) {
        ++testNumber;
        result = sortByFrequency(c.first);
        check(testNumber, result == c.second && isValidFrequencySort(c.first, result),
              std::format("'{}' | Expected: '{}', Got: '{}'", c.first, c.second, result));
    }

    ++testNumber;
    JavaRandom rng(189);
    const std::string alphabet = "abcdeAB 1";
    std::vector<std::string> bad;
    for (int round = 0; round < 2000; ++round) {
        std::string sb;
        const int32_t length = rng.nextInt(31);
        for (int32_t i = 0; i < length; ++i) {
            sb.push_back(alphabet[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
        }
        if (!isValidFrequencySort(sb, sortByFrequency(sb))) {
            bad.push_back(sb);
        }
    }
    check(testNumber, bad.empty(), "2000 seeded random strings give a valid frequency ordering | Bad: " + fmtFirst(bad, 2));

    ++testNumber;
    std::string text;
    for (int rep = 0; rep < 400; ++rep) {
        for (int i = 0; i < 26; ++i) {
            text.append(static_cast<std::size_t>(i + 1), static_cast<char>('a' + i));
        }
    }
    result = sortByFrequency(text);
    check(testNumber, isValidFrequencySort(text, result) && result[0] == 'z',
          std::format("{} characters in O(n + k log k)", text.size()));

    ++testNumber;
    // U+1F600 is outside the BMP (a surrogate pair in Java); here it is one code point in UTF-8.
    const std::string emoji = "a\U0001F600\U0001F600b";
    const std::string sorted = sortByFrequency(emoji);
    check(testNumber, sorted == "\U0001F600\U0001F600ab" && isValidFrequencySort(emoji, sorted),
          "characters outside the BMP (surrogate pairs) are kept whole");

    return failures > 0 ? 1 : 0;
}
