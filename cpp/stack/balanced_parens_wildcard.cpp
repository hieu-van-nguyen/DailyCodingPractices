/*
 * This problem was asked by Microsoft.
 *
 * You're given a string consisting solely of (, ), and *. * can represent
 * either a (, ), or an empty string. Determine whether the parentheses are
 * balanced.
 *
 * For example, (()* and (*) are balanced. )*( is not balanced
 *
 * (See balanced_brackets.cpp for the plain version with no wildcard and
 * several bracket types.)
 */

#include <algorithm>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Track the range of possible open-parenthesis counts after each character, as [low, high]:
 *  - '(' : both bounds +1
 *  - ')' : both bounds -1
 *  - '*' : low -1 (acts as ')'), high +1 (acts as '(')
 * `high` is the most opens we could have; if it ever goes negative, even treating every '*' as '('
 * there are too many ')', so fail. `low` is clamped at 0 since a negative count means "treat that '*'
 * as empty instead". At the end, 0 must be reachable, i.e. low == 0. As in the Python version, any character
 * other than '(' and ')' is treated like '*'.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static bool isBalanced(const std::string& s) {
    int low = 0;
    int high = 0;
    for (char ch : s) {
        if (ch == '(') {
            ++low;
            ++high;
        } else if (ch == ')') {
            --low;
            --high;
        } else {
            --low;
            ++high;
        }
        if (high < 0) {
            return false;
        }
        low = std::max(low, 0);
    }
    return low == 0;
}

static bool tryFrom(const std::string& s, size_t index, int open) {
    if (open < 0) {
        return false;
    }
    if (index == s.size()) {
        return open == 0;
    }
    char ch = s[index];
    if (ch == '(') {
        return tryFrom(s, index + 1, open + 1);
    }
    if (ch == ')') {
        return tryFrom(s, index + 1, open - 1);
    }
    return tryFrom(s, index + 1, open + 1) || tryFrom(s, index + 1, open - 1) || tryFrom(s, index + 1, open);
}

/** Independent oracle (exponential): try every way of turning each '*' into '(', ')' or nothing. */
static bool isBalancedByBruteForce(const std::string& s) {
    return tryFrom(s, 0, 0);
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
    const std::vector<std::string> inputs = {
        "(()*", "(*)", ")*(", "", "*", "***",
        "(((***",      // each of the 3 stars acts as ')'
        "(((**",       // 3 opens but only 2 stars to close them
        "(", ")", "(*", "*)", "(*))", "(()",
        "())*",        // the stars come too late to help the early ')'
        "*(",          // a star before '(' can't close it
    };
    const std::vector<bool> expected = {true, true, false, true, true, true, true, false, false, false, true, true,
                                        true, false, false, false};
    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        bool result = isBalanced(inputs[i]);
        bool want = expected[i];
        check(number, result == want, std::format("s=\"{}\" | Expected: {}, Got: {}", inputs[i], want, result));
    }

    // Extra check: the range algorithm agrees with the exhaustive oracle on every string up to length 8.
    ++number;
    const char alphabet[] = {'(', ')', '*'};
    int mismatches = 0;
    int checked = 0;
    for (int length = 0; length <= 8; ++length) {
        int total = 1;
        for (int i = 0; i < length; ++i) {
            total *= 3;
        }
        for (int code = 0; code < total; ++code) {
            std::string s;
            int rest = code;
            for (int i = 0; i < length; ++i) {
                s += alphabet[rest % 3];
                rest /= 3;
            }
            ++checked;
            if (isBalanced(s) != isBalancedByBruteForce(s)) {
                ++mismatches;
            }
        }
    }
    check(number, mismatches == 0,
          std::format("{} strings of '(', ')' and '*' (every one up to length 8) match the exhaustive oracle | "
                      "Mismatches: {}",
                      checked, mismatches));

    return failures > 0 ? 1 : 0;
}
