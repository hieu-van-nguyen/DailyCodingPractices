/*
 * This problem was asked by Amazon.
 *
 * Given a string s and an integer k, break up the string into multiple
 * lines such that each line has a length of k or less. You must break it
 * up so that words don't break across lines. Each line has to have the
 * maximum possible amount of words. If there's no way to break the text
 * up, then return std::nullopt.
 *
 * You can assume that there are no spaces at the ends of the string and
 * that there is exactly one space between each word.
 *
 * For example, given the string "the quick brown fox jumps over the lazy
 * dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
 * over", "the lazy", "dog"]. No string in the list has a length of more
 * than 10.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

/** Java's String.split(" ", -1): keeps empty pieces, including trailing ones. */
static std::vector<std::string> splitOnSpace(const std::string& s) {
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
    return pieces;
}

static std::string joinWithSpace(const std::vector<std::string>& words) {
    std::string out;
    for (std::size_t i = 0; i < words.size(); ++i) {
        if (i > 0) {
            out.push_back(' ');
        }
        out += words[i];
    }
    return out;
}

/**
 * Not the same problem as TextJustification -- there is no space padding here, lines are just the
 * greedy maximal run of words that fits within k characters (plus the single separating spaces).
 *
 * Greedy: walk the words left to right, packing as many as possible onto the current line (1 space
 * between consecutive words) before it would exceed k, then start a new line. If any single word is longer
 * than k, it can never fit on a line by itself, so return std::nullopt.
 *
 * Time Complexity: O(n), where n is the length of s
 * Space Complexity: O(n) for the output lines
 */
static std::optional<std::vector<std::string>> wrapLines(const std::string& s, int32_t k) {
    const std::vector<std::string> words = splitOnSpace(s);

    for (const std::string& word : words) {
        if (static_cast<int32_t>(word.size()) > k) {
            return std::nullopt;
        }
    }

    std::vector<std::string> lines;
    std::vector<std::string> currentLine;
    int32_t currentLength = 0;

    for (const std::string& word : words) {
        const auto wordLength = static_cast<int32_t>(word.size());
        const int32_t extra = currentLine.empty() ? wordLength : wordLength + 1;
        if (currentLength + extra > k) {
            lines.push_back(joinWithSpace(currentLine));
            currentLine.clear();
            currentLine.push_back(word);
            currentLength = wordLength;
        } else {
            currentLine.push_back(word);
            currentLength += extra;
        }
    }

    if (!currentLine.empty()) {
        lines.push_back(joinWithSpace(currentLine));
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

/** Java's List.toString(): [a, b, c]. */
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

static std::string fmt(const std::optional<std::vector<std::string>>& list) {
    return list.has_value() ? fmt(*list) : "null";
}

int main() {
    const std::vector<std::string> inputs = {"the quick brown fox jumps over the lazy dog", "a", "a b c", "hello",
                                             "one two three"};
    const std::vector<int32_t> ks = {10, 1, 1, 3, 100};
    const std::vector<std::optional<std::vector<std::string>>> expecteds = {
        std::vector<std::string>{"the quick", "brown fox", "jumps over", "the lazy", "dog"},
        std::vector<std::string>{"a"},
        std::vector<std::string>{"a", "b", "c"},
        std::nullopt,  // word longer than k
        std::vector<std::string>{"one two three"}};

    for (std::size_t i = 0; i < inputs.size(); ++i) {
        const auto result = wrapLines(inputs[i], ks[i]);
        const bool ok = result == expecteds[i];
        check(static_cast<int>(i) + 1, ok,
              std::format("s=\"{}\", k={} | Expected: {}, Got: {}", inputs[i], ks[i], fmt(expecteds[i]), fmt(result)));
    }

    const auto lines = wrapLines("the quick brown fox jumps over the lazy dog", 10);
    bool allWithinLimit = true;
    for (const std::string& line : *lines) {
        allWithinLimit = allWithinLimit && line.size() <= 10;
    }
    check(6, allWithinLimit, std::format("All lines <= k=10 chars | Lines: {}", fmt(lines)));

    return failures > 0 ? 1 : 0;
}
