/*
 * This problem was asked by LinkedIn.
 *
 * You are given a string consisting of the letters x and y, such as
 * xyxxxyxyy. In addition, you have an operation called flip, which changes a
 * single x to y or vice versa.
 *
 * Determine how many times you would need to apply this operation to ensure
 * that all x's come before all y's. In the preceding example, it suffices to
 * flip the second and sixth characters, so you should return 2.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * The finished string must look like x...xy...y: some split point, all x before it and all y after it.
 * Splitting after position i costs (number of y's in the prefix, each flipped to x) + (number of x's in the
 * suffix, each flipped to y). Scan once, tracking the y's seen so far and the x's still ahead, and take the
 * cheapest split (including the two extremes: all x's, and all y's).
 *
 * Characters other than 'x' and 'y' throw std::invalid_argument. The empty string needs no
 * flips.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int32_t minFlips(const std::string& text) {
    int32_t xAhead = 0;
    for (const char c : text) {
        if (c != 'x' && c != 'y') {
            throw std::invalid_argument("the string may contain only 'x' and 'y'");
        }
        if (c == 'x') {
            ++xAhead;
        }
    }
    int32_t yBehind = 0;
    int32_t best = xAhead;  // split before everything: flip every x to y
    for (const char c : text) {
        if (c == 'x') {
            --xAhead;
        } else {
            ++yBehind;
        }
        best = std::min(best, yBehind + xAhead);
    }
    return best;
}

/** Independent oracle: compare against every target string of the form x^i y^(n-i). */
static int32_t minFlipsByBruteForce(const std::string& text) {
    const auto n = static_cast<int32_t>(text.size());
    int32_t best = std::numeric_limits<int32_t>::max();
    for (int32_t i = 0; i <= n; ++i) {
        int32_t differences = 0;
        for (int32_t j = 0; j < n; ++j) {
            const char target = j < i ? 'x' : 'y';
            if (text[static_cast<std::size_t>(j)] != target) {
                ++differences;
            }
        }
        best = std::min(best, differences);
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

/** Java's List<String>.toString(): [a, b, c]. */
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    out += "]";
    return out;
}

int main() {
    const std::vector<std::string> texts = {"xyxxxyxyy", "", "x", "y", "xxyy", "yyxx", "yx", "xxxx", "yyyy", "yxyxyx"};
    const std::vector<int32_t> expecteds = {2, 0, 0, 0, 0, 2, 1, 0, 0, 3};
    int testNumber = 0;
    for (std::size_t i = 0; i < texts.size(); ++i) {
        ++testNumber;
        const int32_t result = minFlips(texts[i]);
        check(testNumber, result == expecteds[i] && result == minFlipsByBruteForce(texts[i]),
              std::format("\"{}\" | Expected: {}, Got: {}", texts[i], expecteds[i], result));
    }

    ++testNumber;
    std::vector<std::string> bad;
    int32_t total = 0;
    for (int32_t n = 0; n <= 10; ++n) {
        for (int32_t mask = 0; mask < (1 << n); ++mask) {
            std::string text;
            for (int32_t bit = 0; bit < n; ++bit) {
                text.push_back(((mask >> bit) & 1) == 0 ? 'x' : 'y');
            }
            ++total;
            if (minFlips(text) != minFlipsByBruteForce(text)) {
                bad.push_back(text);
            }
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())));
    check(testNumber, bad.empty() && total == 2047,
          std::format("all 2047 strings of length 0-10 match the brute force | Bad: {}", fmt(badHead)));

    ++testNumber;
    bool threw = false;
    try {
        minFlips("xyz");
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(testNumber, threw, "other characters throw IllegalArgumentException");

    ++testNumber;
    std::string big;
    big.reserve(200000);
    for (int i = 0; i < 100000; ++i) {
        big += "yx";
    }
    check(testNumber, minFlips(big) == 100000, "200000 characters in linear time");

    return failures > 0 ? 1 : 0;
}
