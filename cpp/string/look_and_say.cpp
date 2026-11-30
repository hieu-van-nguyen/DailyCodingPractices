/*
 * This problem was asked by Epic.
 *
 * The "look and say" sequence is defined as follows: beginning with the term
 * 1, each subsequent term visually describes the digits appearing in the
 * previous term. The first few terms are as follows:
 *
 * 1
 * 11
 * 21
 * 1211
 * 111221
 *
 * As an example, the fourth term is 1211, since the third term consists of
 * one 2 and one 1.
 *
 * Given an integer N, print the Nth term of this sequence.
 */

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <ostream>
#include <regex>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

/** Reads a term aloud: each run of equal digits becomes (run length)(digit). */
static std::string nextTerm(const std::string& term) {
    std::string out;
    std::size_t i = 0;
    while (i < term.size()) {
        const char digit = term[i];
        std::size_t j = i;
        while (j < term.size() && term[j] == digit) {
            ++j;
        }
        out += std::to_string(j - i);
        out.push_back(digit);
        i = j;
    }
    return out;
}

/**
 * The 1st term is "1"; each later term is nextTerm of the one before. Returns the Nth term as a
 * string (it grows by about 30% per step, and quickly outgrows any integer type, so a string is the natural
 * type). Throws std::invalid_argument for N < 1.
 *
 * Time Complexity: O(total length of all terms up to N), about O(1.3^N)
 * Space Complexity: O(length of the Nth term)
 */
static std::string lookAndSay(int32_t n) {
    if (n < 1) {
        throw std::invalid_argument("N must be at least 1");
    }
    std::string term = "1";
    for (int32_t i = 0; i < n - 1; ++i) {
        term = nextTerm(term);
    }
    return term;
}

/** Prints the Nth term, as the prompt asks, to the given stream. */
static void printNthTerm(int32_t n, std::ostream& out) {
    out << lookAndSay(n) << '\n';
}

/** Independent oracle: the same rewrite done with a regular expression. */
static std::string lookAndSayByRegex(int32_t n) {
    static const std::regex run(R"(((\d)\2*))");
    std::string term = "1";
    for (int32_t i = 0; i < n - 1; ++i) {
        std::string next;
        for (std::sregex_iterator it(term.begin(), term.end(), run), end; it != end; ++it) {
            next += std::to_string((*it)[1].length());
            next += (*it)[2].str();
        }
        term = next;
    }
    return term;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List<Integer>.toString(): [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(list[i]);
    }
    out += "]";
    return out;
}

int main() {
    const std::vector<std::string> expectedTerms = {"1",      "11",         "21",         "1211",
                                                    "111221", "312211",     "13112221",   "1113213211",
                                                    "31131211131221"};
    for (int32_t number = 1; number <= static_cast<int32_t>(expectedTerms.size()); ++number) {
        const std::string result = lookAndSay(number);
        const std::string& expected = expectedTerms[static_cast<std::size_t>(number - 1)];
        check(number, result == expected, std::format("term {} | Expected: {}, Got: {}", number, expected, result));
    }

    check(10, lookAndSay(4) == "1211", "prompt: the fourth term is 1211 (one 2, one 1 read off '21')");

    check(11, nextTerm("3322") == "2322", "one run of 3s and one run of 2s: 'two 3s, two 2s'");
    check(12, nextTerm(std::string(12, '1')) == "121",
          "a run longer than 9 is written with its full count ('12' then '1')");

    // System.out capture: the ostream overload of printNthTerm writes into a buffer instead.
    std::ostringstream buffer;
    printNthTerm(5, buffer);
    check(13, buffer.str() == "111221\n", "printNthTerm prints the term");

    std::vector<int32_t> bad;
    for (int32_t n = 1; n <= 30; ++n) {
        if (lookAndSay(n) != lookAndSayByRegex(n)) {
            bad.push_back(n);
        }
    }
    check(14, bad.empty(), std::format("terms 1..30 match the regex implementation | Bad: {}", fmt(bad)));

    const std::vector<int32_t> expectedLengths = {1,  2,  2,  4,  6,   6,   8,   10,  14,  20,
                                                  26, 34, 46, 62, 78, 102, 134, 176, 226, 302};
    bool lengthsOk = true;
    std::string lengths;
    for (int32_t n = 1; n <= 20; ++n) {
        const auto length = static_cast<int32_t>(lookAndSay(n).size());
        lengths += std::to_string(length);
        lengths += n < 20 ? ", " : "";
        lengthsOk = lengthsOk && length == expectedLengths[static_cast<std::size_t>(n - 1)];
    }
    check(15, lengthsOk, std::format("the known term lengths (OEIS A005341) for 1..20 | Got: [{}]", lengths));

    std::set<char> digits;
    for (int32_t n = 1; n <= 30; ++n) {
        for (const char c : lookAndSay(n)) {
            digits.insert(c);
        }
    }
    std::string digitText = "[";
    for (const char c : digits) {
        if (digitText.size() > 1) {
            digitText += ", ";
        }
        digitText.push_back(c);
    }
    digitText += "]";
    const double ratio = static_cast<double>(lookAndSay(41).size()) / static_cast<double>(lookAndSay(40).size());
    check(16, digitText == "[1, 2, 3]" && std::abs(ratio - 1.30357726903429) < 0.01,
          std::format("only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | "
                      "Digits: {}, ratio: {:.4f}",
                      digitText, ratio));

    const std::vector<int32_t> invalid = {0, -3};
    for (std::size_t offset = 0; offset < invalid.size(); ++offset) {
        bool threw = false;
        try {
            lookAndSay(invalid[offset]);
        } catch (const std::invalid_argument&) {
            threw = true;
        }
        check(17 + static_cast<int>(offset), threw,
              std::format("N={} raises IllegalArgumentException", invalid[offset]));
    }

    return failures > 0 ? 1 : 0;
}
