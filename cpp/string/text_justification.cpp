/*
 * This problem was asked by Palantir.
 *
 * Write an algorithm to justify text. Given a sequence of words and an
 * integer line length k, return a list of strings which represents each
 * line, fully justified.
 *
 * More specifically, you should have as many words as possible in each
 * line. There should be at least one space between each word. Pad extra
 * spaces when necessary so that each line has exactly length k. Spaces
 * should be distributed as equally as possible, with the extra spaces, if
 * any, distributed starting from the left.
 *
 * If you can only fit one word on a line, then you should pad the
 * right-hand side with spaces.
 *
 * Each word is guaranteed not to be longer than k.
 *
 * For example, given the list of words
 * ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
 * and k = 16, you should return the following:
 *
 * ["the  quick brown",  # 1 extra space on the left
 *  "fox  jumps  over",  # 2 extra spaces distributed evenly
 *  "the   lazy   dog"]  # 4 extra spaces distributed evenly
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

// Math.floorDiv / Math.floorMod for a positive divisor.
static int32_t floorDiv(int32_t a, int32_t b) {
    int32_t q = a / b;
    if ((a % b != 0) && ((a < 0) != (b < 0))) {
        --q;
    }
    return q;
}

static int32_t floorMod(int32_t a, int32_t b) {
    return a - floorDiv(a, b) * b;
}

static std::string spaces(int32_t count) {
    return std::string(static_cast<std::size_t>(std::max<int32_t>(0, count)), ' ');
}

/**
 * Greedily packs as many words as fit on each line (word lengths plus one mandatory space per gap), then
 * distributes k minus the words' total length across the gaps as evenly as possible, giving the left-most
 * gaps the extra space when it doesn't divide evenly. Every line -- including the last -- is justified this
 * way; a single-word line has no gaps to distribute into, so it is simply padded on the right.
 *
 * Time Complexity: O(n * k) where n is the number of words
 * Space Complexity: O(n) for the output lines
 */
static std::vector<std::string> justify(const std::vector<std::string>& words, int32_t k) {
    std::vector<std::string> lines;
    std::size_t i = 0;
    const std::size_t n = words.size();
    auto len = [](const std::string& w) { return static_cast<int32_t>(w.size()); };

    while (i < n) {
        std::vector<std::string> lineWords;
        lineWords.push_back(words[i]);
        int32_t length = len(words[i]);
        ++i;

        while (i < n && length + 1 + len(words[i]) <= k) {
            length += 1 + len(words[i]);
            lineWords.push_back(words[i]);
            ++i;
        }

        int32_t gaps = static_cast<int32_t>(lineWords.size()) - 1;
        if (gaps == 0) {
            lines.push_back(lineWords[0] + spaces(k - len(lineWords[0])));
            continue;
        }

        int32_t totalLetters = 0;
        for (const std::string& w : lineWords) {
            totalLetters += len(w);
        }
        int32_t totalSpaces = k - totalLetters;
        int32_t base = floorDiv(totalSpaces, gaps);
        int32_t extra = floorMod(totalSpaces, gaps);

        std::string sb = lineWords[0];
        for (int32_t gapIndex = 0; gapIndex < gaps; ++gapIndex) {
            int32_t gapSpaces = base + (gapIndex < extra ? 1 : 0);
            sb += spaces(gapSpaces);
            sb += lineWords[static_cast<std::size_t>(gapIndex) + 1];
        }
        lines.push_back(sb);
    }

    return lines;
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

int main() {
    const std::vector<std::vector<std::string>> wordLists = {
        {"the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"},
        {"a"},
        {"hi", "there"},
        {}};
    const std::vector<int32_t> ks = {16, 5, 10, 10};
    const std::vector<std::vector<std::string>> expecteds = {
        {"the  quick brown", "fox  jumps  over", "the   lazy   dog"},
        {"a    "},                      // single word, right-padded
        {"hi   there"},                 // single line, extra space at the (only) gap
        {}};                            // no words at all

    for (std::size_t i = 0; i < wordLists.size(); ++i) {
        std::vector<std::string> result = justify(wordLists[i], ks[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("Input: {}, k={} | Expected: {}, Got: {}", fmt(wordLists[i]), ks[i], fmt(expecteds[i]),
                          fmt(result)));
    }

    return failures > 0 ? 1 : 0;
}
