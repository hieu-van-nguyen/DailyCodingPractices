/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the length of the smallest window that contains every
 * distinct character. Characters may appear more than once in the window.
 *
 * For example, given "jiujitsu", you should return 5, corresponding to the
 * final five letters.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/** A window's length together with its text (the Python version returns the tuple (length, window)). */
struct Window {
    int32_t length;
    std::string text;

    bool operator==(const Window&) const = default;

    /** Java record toString form: Window[length=5, text=ujits]. */
    std::string toString() const {
        return std::format("Window[length={}, text={}]", length, text);
    }
};

/**
 * Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
 * window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
 * record its size and then shrink it from the left as far as it still holds all D (dropping a character that
 * occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
 * shrinking). Every character is added once and removed at most once.
 *
 * <p>Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
 * "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
 * Characters are bytes (ASCII).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(D)
 */
static Window smallestWindow(const std::string& text) {
    const std::set<char> all(text.begin(), text.end());
    const size_t distinct = all.size();
    std::unordered_map<char, int32_t> counts;
    size_t held = 0;
    size_t bestLength = std::numeric_limits<size_t>::max();
    size_t bestStart = 0;
    size_t left = 0;
    for (size_t right = 0; right < text.size(); ++right) {
        const char c = text[right];
        const int32_t count = ++counts[c];
        if (count == 1) {
            ++held;
        }
        while (held == distinct) {
            if (right - left + 1 < bestLength) {
                bestLength = right - left + 1;
                bestStart = left;
            }
            const char leaving = text[left];
            const int32_t remaining = --counts[leaving];
            if (remaining == 0) {
                --held;
            }
            ++left;
        }
    }
    if (text.empty()) {
        return Window{0, ""};
    }
    return Window{static_cast<int32_t>(bestLength), text.substr(bestStart, bestLength)};
}

/**
 * The number the prompt asks for.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(D)
 */
static int32_t smallestWindowLength(const std::string& text) {
    return smallestWindow(text).length;
}

/**
 * Independent oracle: examine every substring from shortest to longest and take the first that has every
 * distinct character.
 */
static Window smallestWindowByBruteForce(const std::string& text) {
    const std::set<char> distinct(text.begin(), text.end());
    for (size_t length = 1; length <= text.size(); ++length) {
        for (size_t start = 0; start + length <= text.size(); ++start) {
            const std::set<char> inside(text.begin() + static_cast<std::ptrdiff_t>(start),
                                        text.begin() + static_cast<std::ptrdiff_t>(start + length));
            if (inside == distinct) {
                return Window{static_cast<int32_t>(length), text.substr(start, length)};
            }
        }
    }
    return Window{0, ""};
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

/** Java's List<String>.subList(0, min(n, size)).toString(): [abc, bca]. */
static std::string fmtHead(const std::vector<std::string>& v, size_t n) {
    std::string out = "[";
    const size_t count = std::min(n, v.size());
    for (size_t i = 0; i < count; ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

int main() {
    const Window result = smallestWindow("jiujitsu");
    const bool ok = result == Window{5, "ujits"} && std::set<char>{'j', 'i', 't', 's', 'u'}.size() == 5 &&
                    std::string("jitsu").size() == static_cast<size_t>(result.length);
    check(1, ok,
          "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two "
          "shortest; the leftmost, 'ujits', is returned | Got: " + result.toString());

    const std::vector<std::string> texts = {"", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa",
                                            "xyyzyzyx", "aabbaabb"};
    const std::vector<Window> expecteds = {
        {0, ""}, {1, "a"}, {1, "a"}, {3, "abc"}, {3, "abc"}, {4, "dbca"}, {9, "abbbbbbbc"}, {2, "ab"}, {3, "zyx"},
        {2, "ab"},
    };
    int number = 1;
    for (size_t i = 0; i < texts.size(); ++i) {
        ++number;
        const Window got = smallestWindow(texts[i]);
        const Window oracle = smallestWindowByBruteForce(texts[i]);
        check(number, got.length == oracle.length && got == expecteds[i],
              std::format("\"{}\" | Expected: {}, Got: {}, brute force: {}", texts[i], expecteds[i].toString(),
                          got.toString(), oracle.toString()));
    }

    ++number;
    check(number, smallestWindowLength("jiujitsu") == 5, "the length helper returns just the number");

    ++number;
    JavaRandom rng(132);
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; ++round) {
        const int32_t alphabet = 1 + rng.nextInt(5);
        std::string text;
        const int32_t length = rng.nextInt(15);
        for (int32_t i = 0; i < length; ++i) {
            text += static_cast<char>('a' + rng.nextInt(alphabet));
        }
        if (smallestWindow(text) != smallestWindowByBruteForce(text)) {
            bad.push_back(text);
        }
    }
    check(number, bad.empty(),
          "1500 seeded random strings match trying every substring (length and leftmost "
          "window) | Bad: " + fmtHead(bad, 3));

    ++number;
    std::string big;
    for (int i = 0; i < 100'000; ++i) {
        big += "ab";
    }
    big += "c";
    for (int i = 0; i < 100'000; ++i) {
        big += "ba";
    }
    check(number, smallestWindow(big).length == 3, "a 400001-character string is handled in linear time");

    return failures > 0 ? 1 : 0;
}
