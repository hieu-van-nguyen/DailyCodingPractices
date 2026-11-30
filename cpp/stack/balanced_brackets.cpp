/*
 * This problem was asked by Facebook.
 *
 * Given a string of round, curly, and square open and closing brackets,
 * return whether the brackets are balanced (well-formed).
 *
 * For example, given the string "([])[]({})", you should return true.
 *
 * Given the string "([)]" or "((()", you should return false.
 */

#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Push every opening bracket. On a closing bracket, it must match the bracket on top of the stack (LIFO
 * order); any mismatch, or a closing bracket with nothing left to match, means the string is invalid.
 * Leftover openers at the end also mean the string is invalid. Any other character is ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static bool isBalanced(const std::string& s) {
    std::vector<char> stack;
    for (char c : s) {
        char opener = 0;
        switch (c) {
            case ')':
                opener = '(';
                break;
            case ']':
                opener = '[';
                break;
            case '}':
                opener = '{';
                break;
            default:
                break;
        }
        if (c == '(' || c == '[' || c == '{') {
            stack.push_back(c);
        } else if (opener != 0) {
            if (stack.empty()) {
                return false;
            }
            char top = stack.back();
            stack.pop_back();
            if (top != opener) {
                return false;
            }
        }
    }
    return stack.empty();
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string repeat(const std::string& s, int count) {
    std::string result;
    result.reserve(s.size() * static_cast<size_t>(count));
    for (int i = 0; i < count; ++i) {
        result += s;
    }
    return result;
}

int main() {
    const std::vector<std::string> inputs = {"([])[]({})", "([)]", "((()", "", "()", "(]", "([{}])", ")(", "(((())))"};
    const std::vector<bool> expected = {true, false, false, true, true, false, true, false, true};
    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        bool result = isBalanced(inputs[i]);
        bool want = expected[i];
        check(number, result == want, std::format("Input: \"{}\" | Expected: {}, Got: {}", inputs[i], want, result));
    }

    // Extra checks: other characters are ignored, and very deep nesting works (the stack is iterative).
    ++number;
    check(number, isBalanced("a(b[c]{d}e)f") && !isBalanced("a(b]c") && isBalanced("no brackets at all"),
          "characters other than brackets are ignored");

    ++number;
    int depth = 500'000;
    std::string deep = repeat("([{", depth) + repeat("}])", depth);
    check(number, isBalanced(deep) && !isBalanced(deep + ")"),
          std::format("{} nested brackets without recursion", 3 * depth));

    return failures > 0 ? 1 : 0;
}
