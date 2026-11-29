/*
 * This problem was asked by Yelp.
 *
 * Given a mapping of digits to letters (as in a phone number), and a digit
 * string, return all possible letters the number could represent. You can
 * assume each valid number in the mapping is a single digit.
 *
 * For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
 * "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
 *
 * (Normalized the prompt's mapping to all-string keys -- the original text
 * mixed a string key "2" with an int key 3.)
 */

#include <format>
#include <iostream>
#include <map>
#include <string>
#include <vector>

using Mapping = std::map<std::string, std::vector<std::string>>;

static const Mapping DEFAULT_MAPPING = {
    {"2", {"a", "b", "c"}},
    {"3", {"d", "e", "f"}},
    {"4", {"g", "h", "i"}},
    {"5", {"j", "k", "l"}},
    {"6", {"m", "n", "o"}},
    {"7", {"p", "q", "r", "s"}},
    {"8", {"t", "u", "v"}},
    {"9", {"w", "x", "y", "z"}},
};

namespace {

void backtrack(const std::string& digits, size_t index, std::string& current, const Mapping& mapping,
               std::vector<std::string>& result) {
    if (index == digits.size()) {
        result.push_back(current);
        return;
    }
    const auto found = mapping.find(std::string(1, digits[index]));
    if (found == mapping.end()) {
        return;  // getOrDefault(..., List.of()): a digit with no letters
    }
    for (const std::string& letter : found->second) {
        const size_t length = current.size();
        current += letter;
        backtrack(digits, index + 1, current, mapping, result);
        current.resize(length);
    }
}

}  // namespace

/**
 * Backtracking: build up one combination at a time, choosing each possible letter for the current digit
 * before recursing into the rest of the digit string. The order digits/letters are explored in directly
 * produces the combinations in lexicographic order. A nullptr mapping means DEFAULT_MAPPING (Java's null);
 * an empty digit string returns an empty list; a digit missing from the mapping has no letters, so the
 * result is empty.
 *
 * Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
 * Space Complexity: O(n) recursion depth, plus O(4^n) for the output
 */
static std::vector<std::string> letterCombinations(const std::string& digits, const Mapping* mapping) {
    const Mapping& map = mapping == nullptr ? DEFAULT_MAPPING : *mapping;
    std::vector<std::string> result;
    if (digits.empty()) {
        return result;
    }
    std::string current;
    backtrack(digits, 0, current, map, result);
    return result;
}

/** Same as letterCombinations(digits, mapping) using DEFAULT_MAPPING. */
static std::vector<std::string> letterCombinations(const std::string& digits) {
    return letterCombinations(digits, nullptr);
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
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> inputs = {"23", "", "2", "7"};
    const std::vector<std::vector<std::string>> expected = {
        std::vector<std::string>{"ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"},
        std::vector<std::string>{},
        std::vector<std::string>{"a", "b", "c"},
        std::vector<std::string>{"p", "q", "r", "s"}};
    for (size_t i = 0; i < inputs.size(); ++i) {
        const std::vector<std::string> result = letterCombinations(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("digits='{}' | Expected: {}, Got: {}", inputs[i], fmt(expected[i]), fmt(result)));
    }

    return failures > 0 ? 1 : 0;
}
