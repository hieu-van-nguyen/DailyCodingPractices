/*
 * This problem was asked by Google.
 *
 * Given a string of words delimited by spaces, reverse the words in
 * string. For example, given "hello world here", return "here world hello"
 *
 * Follow-up: given a mutable string representation, can you perform this
 * operation in-place?
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/**
 * Split on single spaces and join the pieces back in reverse order. Splitting on ' ' (rather than any
 * whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string reverseWords(const std::string& s) {
    // Java's s.split(" ", -1): empty pieces are kept, including leading and trailing ones.
    std::vector<std::string> pieces;
    std::string current;
    for (const char c : s) {
        if (c == ' ') {
            pieces.push_back(current);
            current.clear();
        } else {
            current.push_back(c);
        }
    }
    pieces.push_back(current);

    std::string out;
    out.reserve(s.size());
    for (std::size_t i = pieces.size(); i-- > 0;) {
        out += pieces[i];
        if (i > 0) {
            out.push_back(' ');
        }
    }
    return out;
}

static void reverseRange(std::string& chars, int32_t lo, int32_t hi) {
    while (lo < hi) {
        std::swap(chars[static_cast<std::size_t>(lo)], chars[static_cast<std::size_t>(hi)]);
        ++lo;
        --hi;
    }
}

/**
 * Follow-up, for a mutable array of characters: reverse the entire buffer (which reverses word order but
 * also spells every word backwards), then reverse each word on its own to fix its spelling. Only swaps --
 * no extra buffer.
 *
 * Mutates chars and returns it (a reference to the same object).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static std::string& reverseWordsInPlace(std::string& chars) {
    const auto n = static_cast<int32_t>(chars.size());
    reverseRange(chars, 0, n - 1);

    int32_t i = 0;
    while (i < n) {
        if (chars[static_cast<std::size_t>(i)] == ' ') {
            ++i;
            continue;
        }
        int32_t j = i;
        while (j < n && chars[static_cast<std::size_t>(j)] != ' ') {
            ++j;
        }
        reverseRange(chars, i, j - 1);
        i = j;
    }
    return chars;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** java.util.Random's 48-bit LCG, so the seeded stream matches Java exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t nextInt(int32_t bound) {
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits;
        int32_t val;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val) +
                                      static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int main() {
    const std::vector<std::vector<std::string>> testCases = {
        {"hello world here", "here world hello"},
        {"single", "single"},
        {"", ""},
        {"a b", "b a"},
        {"a  b", "b  a"},  // repeated space preserved in mirrored place
    };

    int testNumber = 0;
    for (const auto& testCase : testCases) {
        ++testNumber;
        const std::string result = reverseWords(testCase[0]);
        check(testNumber, result == testCase[1],
              std::format("reverseWords(\"{}\") | Expected: \"{}\", Got: \"{}\"", testCase[0], testCase[1], result));
    }

    for (const auto& testCase : testCases) {
        ++testNumber;
        std::string chars = testCase[0];
        const std::string& result = reverseWordsInPlace(chars);
        const bool sameObject = &result == &chars;
        check(testNumber, sameObject && chars == testCase[1],
              std::format("in place \"{}\" | Expected: \"{}\", Got: \"{}\", same object: {}", testCase[0], testCase[1],
                          chars, sameObject));
    }

    // Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
    ++testNumber;
    JavaRandom rng(77);
    int bad = 0;
    const std::string alphabet = "ab ";
    for (int round = 0; round < 2000; ++round) {
        std::string chars(static_cast<std::size_t>(rng.nextInt(12)), ' ');
        for (char& c : chars) {
            c = alphabet[static_cast<std::size_t>(rng.nextInt(3))];
        }
        const std::string s = chars;
        std::string copy = chars;
        if (reverseWordsInPlace(copy) != reverseWords(s)) {
            ++bad;
        }
    }
    check(testNumber, bad == 0,
          std::format("2000 seeded random strings: in-place version matches reverseWords | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
