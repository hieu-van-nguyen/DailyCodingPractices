/*
 * This problem was asked by PayPal.
 *
 * Given a string and a number of lines k, print the string in zigzag form.
 * In zigzag, characters are printed out diagonally from top left to bottom
 * right until reaching the kth line, then back up to top right, and so on.
 *
 * For example, given the sentence "thisisazigzag" and k = 4, you should
 * print:
 *
 * t     a     g
 *  h   s z   a
 *   i i   i z
 *    s     g
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

// Text is ASCII: one byte per character (Java used UTF-16 chars; the tests are ASCII only).

static bool isWhitespace(char c) {
    // Java's Character.isWhitespace for ASCII: space, \t \n \u000B \f \r and the separators 0x1C-0x1F.
    return c == ' ' || (c >= '\t' && c <= '\r') || (c >= 0x1C && c <= 0x1F);
}

static std::string rstrip(const std::string& s) {
    std::size_t end = s.size();
    while (end > 0 && isWhitespace(s[end - 1])) {
        --end;
    }
    return s.substr(0, end);
}

/**
 * Character i of the text is printed in column i. Its line follows a bouncing counter: it moves down one
 * line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is written
 * into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines are
 * returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters are
 * bytes (ASCII).
 *
 * Throws std::invalid_argument for k < 1.
 *
 * Time Complexity: O(n * k) to build k rows of n cells
 * Space Complexity: O(n * k)
 */
std::vector<std::string> zigzagLines(const std::string& text, int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }

    std::vector<std::string> rows(static_cast<std::size_t>(k), std::string(text.size(), ' '));
    int32_t line = 0;
    int32_t step = 1;
    for (std::size_t column = 0; column < text.size(); ++column) {
        rows[static_cast<std::size_t>(line)][column] = text[column];
        if (k > 1) {
            if (line == 0) {
                step = 1;
            } else if (line == k - 1) {
                step = -1;
            }
            line += step;
        }
    }
    std::vector<std::string> result;
    for (const std::string& row : rows) {
        result.push_back(rstrip(row));
    }
    return result;
}

/** Prints the zigzag to the given stream (injectable so the output can be captured). */
void printZigzag(std::ostream& out, const std::string& text, int32_t k) {
    for (const std::string& line : zigzagLines(text, k)) {
        out << line << '\n';
    }
}

void printZigzag(const std::string& text, int32_t k) {
    printZigzag(std::cout, text, k);
}

/** Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded. */
std::vector<std::string> zigzagLinesByFormula(const std::string& text, int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }
    if (k == 1) {
        return {text};
    }
    const int32_t period = 2 * (k - 1);
    std::vector<std::string> rows(static_cast<std::size_t>(k), std::string(text.size(), ' '));
    for (std::size_t i = 0; i < text.size(); ++i) {
        int32_t position = static_cast<int32_t>(i % static_cast<std::size_t>(period));
        rows[static_cast<std::size_t>(position < k ? position : period - position)][i] = text[i];
    }
    std::vector<std::string> result;
    for (const std::string& row : rows) {
        result.push_back(rstrip(row));
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += "]";
    return out;
}

// Java's JDK Random (the exact 48-bit LCG), only what this file needs.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        r = u % bound;
        // Java: u - r + m < 0 detects int overflow; do the arithmetic unsigned.
        while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
            u = next(31);
            r = u % bound;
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

static std::string ljust(const std::string& s, std::size_t width) {
    return s + std::string(width > s.size() ? width - s.size() : 0, ' ');
}

int main() {
    std::vector<std::string> expected = {"t     a     g",
                                         " h   s z   a",
                                         "  i i   i z",
                                         "   s     g"};
    std::vector<std::string> result = zigzagLines("thisisazigzag", 4);
    check(1, result == expected, "prompt example (k = 4) | Got: " + fmt(result));

    result = zigzagLines("abcdef", 1);
    check(2, result == std::vector<std::string>{"abcdef"}, "one line is the plain string | Got: " + fmt(result));

    result = zigzagLines("abcde", 2);
    check(3, result == std::vector<std::string>{"a c e", " b d"}, "two lines alternate | Got: " + fmt(result));

    result = zigzagLines("abc", 5);
    check(4, result == std::vector<std::string>{"a", " b", "  c", "", ""},
          "k larger than the text: only the descending diagonal, empty lines after | Got: " + fmt(result));

    result = zigzagLines("", 3);
    check(5, result == std::vector<std::string>{"", "", ""}, "empty text gives k empty lines | Got: " + fmt(result));

    result = zigzagLines("abcdefg", 3);
    expected = {"a   e", " b d f", "  c   g"};
    check(6, result == expected, std::format("k = 3 | Expected: {}, Got: {}", fmt(expected), fmt(result)));

    bool threw = false;
    try {
        zigzagLines("abc", 0);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(7, threw, "k = 0 raises IllegalArgumentException");

    // System.out capture: the stream-injected overload (and the std::cout overload through rdbuf redirection).
    std::ostringstream injected;
    printZigzag(injected, "thisisazigzag", 4);
    std::ostringstream buffer;
    std::streambuf* originalOut = std::cout.rdbuf(buffer.rdbuf());
    try {
        printZigzag("thisisazigzag", 4);
    } catch (...) {
        std::cout.rdbuf(originalOut);
        throw;
    }
    std::cout.flush();
    std::cout.rdbuf(originalOut);
    const std::string picture = "t     a     g\n h   s z   a\n  i i   i z\n   s     g\n";
    check(8, injected.str() == picture && buffer.str() == picture, "printZigzag writes the prompt's picture");

    JavaRandom rng(72);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; ++round) {
        std::string text;
        int32_t len = rng.nextInt(26);
        for (int32_t i = 0; i < len; ++i) {
            text.push_back("abcdefgh"[rng.nextInt(8)]);
        }
        int32_t k = 1 + rng.nextInt(8);
        std::vector<std::string> lines = zigzagLines(text, k);
        if (lines != zigzagLinesByFormula(text, k) || lines.size() != static_cast<std::size_t>(k)) {
            bad.push_back(std::format("{}/{}", text, k));
        }
        // Reading the picture column by column must give the text back.
        const std::size_t width = text.size();
        std::vector<std::string> padded;
        for (const std::string& line : lines) {
            padded.push_back(ljust(line, width));
        }
        std::string reread;
        for (std::size_t c = 0; c < width; ++c) {
            for (const std::string& row : padded) {
                if (row[c] != ' ') {
                    reread.push_back(row[c]);
                    break;
                }
            }
        }
        if (reread != text) {
            bad.push_back(std::format("reread {}/{}", text, k));
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(9, bad.empty(),
          "300 seeded random cases match the formula-based layout and re-reading the columns "
          "gives the text back | Bad: " + fmt(badHead));

    return failures > 0 ? 1 : 0;
}
