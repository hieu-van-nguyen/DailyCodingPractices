/*
 * This problem was asked by Google.
 *
 * Given a string of parentheses, write a function to compute the minimum
 * number of parentheses to be removed to make the string valid (i.e. each
 * open parenthesis is eventually closed).
 *
 * For example, given the string "()())()", you should return 1. Given the
 * string ")(", you should return 2, since we must remove all of them.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * A stack tracks unmatched '(' characters. Every ')' either matches the most recent unmatched '(' (pop it) or
 * is itself unmatched (no '(' to pair with, so it must be removed). Whatever '(' remains on the stack at the
 * end never found a match either and must also be removed. The total removal count is the unmatched ')' seen
 * plus whatever is left on the stack. Characters other than parentheses are ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static int32_t minRemovalsToValid(const std::string& s) {
    std::vector<char> stack;
    int32_t unmatchedClose = 0;

    for (const char c : s) {
        if (c == '(') {
            stack.push_back(c);
        } else if (c == ')') {
            if (!stack.empty()) {
                stack.pop_back();
            } else {
                unmatchedClose++;
            }
        }
    }

    return unmatchedClose + static_cast<int32_t>(stack.size());
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::string> inputs = {"()())()", ")(", "", "()", "(((", ")))", "()()()"};
    const std::vector<int32_t> expecteds = {1, 2, 0, 0, 3, 3, 0};

    int number = 0;
    for (std::size_t i = 0; i < inputs.size(); i++) {
        number++;
        const int32_t result = minRemovalsToValid(inputs[i]);
        check(number, result == expecteds[i],
              std::format("s=\"{}\" | Expected: {}, Got: {}", inputs[i], expecteds[i], result));
    }

    number++;
    const int32_t ignored = minRemovalsToValid("a(b)c)d(");
    check(number, ignored == 2,
          std::format("non-parenthesis characters are ignored | Expected: 2, Got: {}", ignored));

    return failures > 0 ? 1 : 0;
}
