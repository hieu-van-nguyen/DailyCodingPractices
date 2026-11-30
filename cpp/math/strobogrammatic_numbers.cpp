/*
 * This problem was asked by Twitter.
 *
 * A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
 *
 * Create a program that finds all strobogrammatic numbers with N digits.
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

static const std::array<std::array<std::string, 2>, 5> PAIRS = {{{"0", "0"}, {"1", "1"}, {"8", "8"}, {"6", "9"}, {"9", "6"}}};
static const std::array<std::string, 3> CENTERS = {"0", "1", "8"};   // digits that look the same upside down

/**
 * Rotating by 180 degrees reverses the digit order and turns each digit upside down: 0, 1, 8 stay, 6 and 9
 * swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when digit i and digit
 * N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has a
 * self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
 * ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
 * number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
 *
 * <p>Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
 * otherwise std::invalid_argument (Java: IllegalArgumentException). The count is 4 * 5^(N/2 - 1) for even N,
 * and 3 * 4 * 5^((N-3)/2) for odd N >= 3.
 *
 * <p>Time Complexity: O(N * count)
 * <p>Space Complexity: O(N * count)
 */
static std::vector<std::string> strobogrammaticNumbers(int32_t n) {
    if (n < 1) {
        throw std::invalid_argument("n must be a positive integer");
    }
    std::vector<std::string> layer;
    if (n % 2 == 0) {
        layer.emplace_back("");
    } else {
        layer.assign(CENTERS.begin(), CENTERS.end());
    }
    int32_t width = static_cast<int32_t>(layer[0].size());
    while (width < n) {
        bool outermost = width + 2 == n;
        std::vector<std::string> next;
        for (const std::string& middle : layer) {
            for (const auto& pair : PAIRS) {
                if (outermost && pair[0] == "0") {
                    continue;
                }
                next.push_back(pair[0] + middle + pair[1]);
            }
        }
        layer = std::move(next);
        width += 2;
    }
    if (n == 1) {
        std::erase_if(layer, [](const std::string& d) { return d == "0"; });
    }
    std::sort(layer.begin(), layer.end());
    return layer;
}

/** Rotate the digits explicitly and compare. */
static bool isStrobogrammatic(const std::string& text) {
    std::string rotated;
    for (size_t i = text.size(); i-- > 0;) {
        char c = text[i];
        switch (c) {
            case '0':
            case '1':
            case '8':
                rotated += c;
                break;
            case '6':
                rotated += '9';
                break;
            case '9':
                rotated += '6';
                break;
            default:
                return false;
        }
    }
    return rotated == text;
}

/** Independent oracle: check every N-digit number (N between 1 and 18 so the range fits in a long). */
static std::vector<std::string> strobogrammaticByBruteForce(int32_t n) {
    if (n < 1 || n > 18) {
        throw std::invalid_argument("n must be between 1 and 18");
    }
    int64_t low = 1;
    for (int32_t i = 1; i < n; i++) {
        low *= 10;
    }
    int64_t high = low * 10;   // exclusive
    std::vector<std::string> result;
    for (int64_t v = low; v < high; v++) {
        std::string s = std::to_string(v);
        if (isStrobogrammatic(s)) {
            result.push_back(s);
        }
    }
    return result;
}

// --- Test Suite ---

/** Java-style list text: [a, b, c]. */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    check(1, isStrobogrammatic("16891") && !isStrobogrammatic("1689") && !isStrobogrammatic("12"),
          "prompt example: 16891 is strobogrammatic (sanity check of the rotation test)");

    const std::vector<int32_t> ns = {1, 2, 3};
    const std::vector<std::vector<std::string>> expecteds = {
        {"1", "8"},
        {"11", "69", "88", "96"},
        {"101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986"}};
    int number = 1;
    for (size_t i = 0; i < ns.size(); i++) {
        number++;
        std::vector<std::string> result = strobogrammaticNumbers(ns[i]);
        check(number, result == expecteds[i],
              std::format("N={} | Expected: {}, Got: {}", ns[i], fmt(expecteds[i]), fmt(result)));
    }

    number++;
    std::vector<int32_t> bad;
    for (int32_t n = 1; n < 8; n++) {
        if (strobogrammaticNumbers(n) != strobogrammaticByBruteForce(n)) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(),
          std::format("N = 1..7 equals the brute-force check of every N-digit number | Bad N: {}", fmt(bad)));

    number++;
    std::vector<std::string> five = strobogrammaticNumbers(5);
    check(number, std::find(five.begin(), five.end(), "16891") != five.end() && five.size() == 60,
          std::format("N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got {}", five.size()));

    number++;
    std::vector<int64_t> counts;
    std::vector<int64_t> formula;
    for (int32_t n = 2; n <= 12; n++) {
        counts.push_back(static_cast<int64_t>(strobogrammaticNumbers(n).size()));
        int64_t pow = 1;
        if (n % 2 == 0) {
            for (int32_t i = 0; i < n / 2 - 1; i++) {
                pow *= 5;
            }
            formula.push_back(4 * pow);
        } else {
            for (int32_t i = 0; i < (n - 3) / 2; i++) {
                pow *= 5;
            }
            formula.push_back(12 * pow);
        }
    }
    check(number, counts == formula, std::format("counts for N = 2..12 follow the closed form | Got: {}", fmt(counts)));

    number++;
    std::vector<std::string> ten = strobogrammaticNumbers(10);
    std::set<std::string> distinct(ten.begin(), ten.end());
    bool ok = distinct.size() == ten.size();
    for (const std::string& x : ten) {
        ok = ok && isStrobogrammatic(x) && x[0] != '0' && x.size() == 10;
    }
    check(number, ok, std::format("N=10: {} distinct valid numbers, none starting with 0", ten.size()));

    // Python also rejects 2.5, "3", None and True here (type errors); in Java the parameter is an int, so
    // the nearest meaningful check is the extreme and non-positive values.
    number++;
    std::vector<int32_t> errors;
    for (int32_t badInput : {0, -3, std::numeric_limits<int32_t>::min(), -1}) {
        try {
            strobogrammaticNumbers(badInput);
            errors.push_back(badInput);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(),
          std::format("N below 1 raises IllegalArgumentException | Accepted: {}", fmt(errors)));

    return failures > 0 ? 1 : 0;
}
