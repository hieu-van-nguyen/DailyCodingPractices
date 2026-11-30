/*
 * This problem was asked by Facebook.
 *
 * Given a string and a set of delimiters, reverse the words in the string
 * while maintaining the relative order of the delimiters. For example,
 * given "hello/world:here", return "here/world:hello"
 *
 * Follow-up: Does your solution work for the following cases:
 * "hello/world:here/", "hello//world:here"
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <unordered_set>
#include <vector>

// Strings are UTF-8 std::string at the API; internally they are decoded to code points (std::u32string)
// so that "characters" are Unicode code points, like the Java version.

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

static std::string encodeUtf8(const std::u32string& codePoints) {
    std::string out;
    for (const char32_t ch : codePoints) {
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
    return out;
}

struct Token {
    bool isDelimiter;
    std::u32string text;
};

/**
 * Split the string into alternating tokens: runs of word characters and runs of delimiter characters (a run
 * of several consecutive delimiters is one token, so "//" is kept intact). Then reverse only the
 * word tokens and write them back into the word slots, leaving every delimiter token exactly where
 * it was. Leading and trailing delimiters are just delimiter tokens at the ends, so they survive too.
 *
 * Characters are handled as Unicode code points, like Python's str.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string reverseWordsKeepDelimiters(const std::string& s, const std::string& delimiters) {
    std::unordered_set<char32_t> delimiterSet;
    for (const char32_t cp : decodeUtf8(delimiters)) {
        delimiterSet.insert(cp);
    }

    std::vector<Token> tokens;
    std::u32string run;
    bool runIsDelimiter = false;
    const std::u32string codePoints = decodeUtf8(s);
    for (const char32_t cp : codePoints) {
        const bool isDelimiter = delimiterSet.contains(cp);
        if (!run.empty() && isDelimiter != runIsDelimiter) {
            tokens.push_back(Token{runIsDelimiter, run});
            run.clear();
        }
        runIsDelimiter = isDelimiter;
        run.push_back(cp);
    }
    if (!run.empty()) {
        tokens.push_back(Token{runIsDelimiter, run});
    }

    std::vector<std::u32string> words;
    for (const Token& token : tokens) {
        if (!token.isDelimiter) {
            words.push_back(token.text);
        }
    }

    std::u32string out;
    out.reserve(codePoints.size());
    std::size_t nextWord = words.size();
    for (const Token& token : tokens) {
        out += token.isDelimiter ? token.text : words[--nextWord];
    }
    return encodeUtf8(out);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

struct TestCase {
    std::string s;
    std::string delimiters;
    std::string expected;
};

int main() {
    const std::vector<TestCase> testCases = {
        {"hello/world:here", "/:", "here/world:hello"},
        {"hello/world:here/", "/:", "here/world:hello/"},     // trailing delimiter
        {"hello//world:here", "/:", "here//world:hello"},     // consecutive delimiters
        {"/hello:world", "/:", "/world:hello"},               // leading delimiter
        {"", "/:", ""},
        {"abc", "/:", "abc"},                                 // no delimiters at all
        {"//", "/:", "//"},                                   // only delimiters
        {"a b,c", " ,", "c b,a"},
    };

    for (std::size_t i = 0; i < testCases.size(); ++i) {
        const TestCase& tc = testCases[i];
        const std::string result = reverseWordsKeepDelimiters(tc.s, tc.delimiters);
        check(static_cast<int>(i) + 1, result == tc.expected,
              std::format("s=\"{}\", delimiters=\"{}\" | Expected: \"{}\", Got: \"{}\"", tc.s, tc.delimiters,
                          tc.expected, result));
    }

    return failures > 0 ? 1 : 0;
}
