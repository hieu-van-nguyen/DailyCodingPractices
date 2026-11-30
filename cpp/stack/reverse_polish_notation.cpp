/*
 * This problem was asked by Jane Street.
 *
 * Given an arithmetic expression in Reverse Polish Notation, write a
 * program to evaluate it.
 *
 * The expression is given as a list of numbers and operands. For example:
 * [5, 3, '+'] should return 5 + 3 = 8.
 *
 * For example, [15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-']
 * should return 5, since it is equivalent to
 * ((15 / (7 - (1 + 1))) * 3) - (2 + (1 + 1)) = 5.
 *
 * You can assume the given expression is always valid.
 */

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <variant>
#include <vector>

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * A token is a number (int32_t or double, standing in for Java's Number) or a string (an operator).
 */
using Token = std::variant<int32_t, double, std::string>;

static double apply(const std::string& op, double left, double right) {
    if (op == "+") {
        return left + right;
    }
    if (op == "-") {
        return left - right;
    }
    if (op == "*") {
        return left * right;
    }
    if (right == 0) {
        throw std::domain_error("division by zero");  // Java ArithmeticException
    }
    return left / right;
}

/**
 * Scan left to right with a stack: a number (int32_t or double) is pushed; an operator (one of the strings
 * "+", "-", "*", "/") pops the top two values (the right operand first, then the left), applies itself, and
 * pushes the result. The single value left at the end is the answer. All arithmetic is done in
 * double, and division is true division, so 7 2 / gives 3.5 (Python's ints and floats collapse to
 * one numeric type; 5.0 equals 5).
 *
 * The expression is assumed valid, as in the prompt; malformed input fails with
 * NoSuchElementException (operator without two operands, empty expression) or
 * std::invalid_argument (a token that is neither a number nor an operator). Dividing by zero
 * throws std::domain_error (Java ArithmeticException), like Python's ZeroDivisionError. The token vector is not
 * modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static double evaluateRpn(const std::vector<Token>& tokens) {
    // Front of the deque is the top of the stack (Java's ArrayDeque.push/pop work on the head).
    std::deque<double> stack;
    const auto pop = [&stack]() {
        if (stack.empty()) {
            throw NoSuchElementException("stack is empty");
        }
        const double value = stack.front();
        stack.pop_front();
        return value;
    };
    for (const Token& token : tokens) {
        if (const auto* i = std::get_if<int32_t>(&token)) {
            stack.push_front(static_cast<double>(*i));
        } else if (const auto* d = std::get_if<double>(&token)) {
            stack.push_front(*d);
        } else {
            const std::string& op = std::get<std::string>(token);
            if (op == "+" || op == "-" || op == "*" || op == "/") {
                const double right = pop();
                const double left = pop();
                stack.push_front(apply(op, left, right));
            } else {
                throw std::invalid_argument("unexpected token " + op);
            }
        }
    }
    if (stack.empty()) {
        throw NoSuchElementException("empty expression");
    }
    return stack.back();  // getLast()
}

// --- Test Suite ---

// Java's Double.toString for the values used here: "8.0", "3.5", "-1.0".
static std::string javaDouble(double d) {
    if (std::floor(d) == d && std::fabs(d) < 1e7) {
        return std::format("{:.1f}", d);
    }
    return std::format("{}", d);
}

static std::string fmt(const Token& t) {
    if (const auto* i = std::get_if<int32_t>(&t)) {
        return std::to_string(*i);
    }
    if (const auto* d = std::get_if<double>(&t)) {
        return javaDouble(*d);
    }
    return std::get<std::string>(t);
}

static std::string fmt(const std::vector<Token>& tokens) {
    std::string out = "[";
    for (std::size_t i = 0; i < tokens.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(tokens[i]);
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
    const auto plus = std::string("+");
    const auto minus = std::string("-");
    const auto times = std::string("*");
    const auto divide = std::string("/");
    const std::vector<std::vector<Token>> tokenLists = {
        {5, 3, plus},
        {15, 7, 1, 1, plus, minus, divide, 3, times, 2, 1, 1, plus, plus, minus},
        {42},
        {2, 3, minus},  // operand order matters for '-'
        {8, 2, divide},  // ... and for '/'
        {7, 2, divide},
        {3, 4, times, 5, plus},
        {5, 1, 2, plus, 4, times, plus, 3, minus},
        {-3, 2, times},  // negative numbers
        {1.5, 2, times},  // float operands
    };
    const std::vector<double> expecteds = {8, 5, 42, -1, 4, 3.5, 17, 14, -6, 3.0};

    for (std::size_t i = 0; i < tokenLists.size(); i++) {
        const std::vector<Token>& tokens = tokenLists[i];
        const std::vector<Token> snapshot = tokens;
        const double result = evaluateRpn(tokens);
        const bool ok = result == expecteds[i] && tokens == snapshot;
        check(static_cast<int>(i) + 1, ok,
              std::format("{} | Expected: {}, Got: {}", fmt(tokens), javaDouble(expecteds[i]), javaDouble(result)));
    }

    return failures > 0 ? 1 : 0;
}
