/*
 * This problem was asked by Google.
 *
 * Given a string, return the first recurring character in it, or null if
 * there is no recurring character.
 *
 * For example, given the string "acbbac", return "b". Given the string
 * "abcdef", return null
 */

#include <cstddef>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_set>
#include <vector>

namespace {

// Decodes one UTF-8 code point starting at s[i] and advances i past it (input is assumed to be valid UTF-8).
char32_t decodeCodePoint(const std::string& s, size_t& i) {
    const auto lead = static_cast<unsigned char>(s[i]);
    size_t length = 1;
    char32_t cp = lead;
    if (lead >= 0xF0) {
        length = 4;
        cp = lead & 0x07U;
    } else if (lead >= 0xE0) {
        length = 3;
        cp = lead & 0x0FU;
    } else if (lead >= 0xC0) {
        length = 2;
        cp = lead & 0x1FU;
    }
    for (size_t k = 1; k < length && i + k < s.size(); ++k) {
        cp = (cp << 6) | (static_cast<unsigned char>(s[i + k]) & 0x3FU);
    }
    i += length;
    return cp;
}

std::string encodeCodePoint(char32_t cp) {
    std::string out;
    if (cp < 0x80) {
        out += static_cast<char>(cp);
    } else if (cp < 0x800) {
        out += static_cast<char>(0xC0U | (cp >> 6));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    } else if (cp < 0x10000) {
        out += static_cast<char>(0xE0U | (cp >> 12));
        out += static_cast<char>(0x80U | ((cp >> 6) & 0x3FU));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    } else {
        out += static_cast<char>(0xF0U | (cp >> 18));
        out += static_cast<char>(0x80U | ((cp >> 12) & 0x3FU));
        out += static_cast<char>(0x80U | ((cp >> 6) & 0x3FU));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    }
    return out;
}

}  // namespace

/**
 * "First recurring" means the character whose <em>second</em> occurrence comes earliest in the string, so
 * "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
 * though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
 * first one already in it.
 *
 * <p>Characters are Unicode code points (the UTF-8 input is decoded to code points), so an emoji counts as
 * one character. The result is a one-character string, or std::nullopt if there is no recurring character.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(k), where k is the number of distinct characters
 */
static std::optional<std::string> firstRecurringChar(const std::string& s) {
    std::unordered_set<char32_t> seen;
    for (size_t i = 0; i < s.size();) {
        const char32_t codePoint = decodeCodePoint(s, i);
        if (!seen.insert(codePoint).second) {
            return encodeCodePoint(codePoint);
        }
    }
    return std::nullopt;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::optional<std::string>& v) {
    return v.has_value() ? *v : "null";
}

struct TestCase {
    std::string s;
    std::optional<std::string> expected;
};

int main() {
    const std::vector<TestCase> testCases = {
        {"acbbac", "b"},
        {"abcdef", std::nullopt},
        {"", std::nullopt},
        {"a", std::nullopt},
        {"aa", "a"},
        {"abcba", "b"},            // 'b' repeats (idx 3) before 'a' does (idx 4)
        {"abab", "a"},             // 'a' repeats at idx 2, 'b' at idx 3
        {"Aa", std::nullopt},      // case-sensitive
        {"1231", "1"},
        {"  ", " "},               // whitespace counts as a character
        {"\U0001F600\U0001F601", std::nullopt},     // two different emoji share a high surrogate in UTF-16: no repeat
        {"\U0001F600x\U0001F600", "\U0001F600"},    // the same emoji twice
    };

    for (size_t i = 0; i < testCases.size(); ++i) {
        const std::string& s = testCases[i].s;
        const std::optional<std::string>& expected = testCases[i].expected;
        const std::optional<std::string> result = firstRecurringChar(s);
        const bool ok = expected == result;
        check(static_cast<int>(i) + 1, ok, "s=\"" + s + "\" | Expected: " + fmt(expected) + ", Got: " + fmt(result));
    }

    return failures > 0 ? 1 : 0;
}
