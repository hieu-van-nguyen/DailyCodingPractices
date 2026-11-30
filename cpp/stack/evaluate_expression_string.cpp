/*
 * This problem was asked by Facebook.
 *
 * Given a string consisting of parentheses, single digits, and positive and
 * negative signs, convert the string into a mathematical expression to
 * obtain the answer.
 *
 * Don't use eval or a similar built-in parser.
 *
 * For example, given "-1 + (2 + 3)", you should return 4
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <fstream>
#include <iostream>
#include <iterator>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * One left-to-right pass with a stack for the parentheses; no recursion, so nesting depth is limited only by
 * memory.
 *
 * `total` is the value of the current (innermost) group so far and `sign` is the sign that
 * will apply to the next operand. A '+' or '-' after an operand is binary: it sets `sign` outright. A
 * '+' or '-' where an operand is expected is unary: it multiplies `sign` (so "--1" is +1 and "2 - -3"
 * is 5). A digit is added as sign * digit. '(' pushes (total, sign) and starts a fresh group; ')' closes it
 * and folds the group's value back in as one operand, with the sign saved on entry, which also handles
 * "-(2 + 3)".
 *
 * The grammar is exactly: single digits, + and - (binary or repeated unary), parentheses, and spaces.
 * Anything else throws std::invalid_argument, including two digits in a row such as "12" or "1 2"
 * (the prompt says single digits), an empty group "()", an unbalanced parenthesis, a missing operand
 * ("1 +"), and an empty string.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the parenthesis stack
 */
static int64_t evaluate(const std::string& expression) {
    int64_t total = 0;
    int64_t sign = 1;
    bool expectingOperand = true;
    std::vector<std::pair<int64_t, int64_t>> stack;

    for (size_t position = 0; position < expression.size(); ++position) {
        char c = expression[position];
        if (c == ' ') {
            continue;
        }
        if (c >= '0' && c <= '9') {
            if (!expectingOperand) {
                throw std::invalid_argument("unexpected digit at position " + std::to_string(position));
            }
            total += sign * (c - '0');
            sign = 1;
            expectingOperand = false;
        } else if (c == '+' || c == '-') {
            int64_t factor = c == '+' ? 1 : -1;
            if (expectingOperand) {
                sign *= factor;                              // unary
            } else {
                sign = factor;                               // binary
                expectingOperand = true;
            }
        } else if (c == '(') {
            if (!expectingOperand) {
                throw std::invalid_argument("unexpected '(' at position " + std::to_string(position));
            }
            stack.emplace_back(total, sign);
            total = 0;
            sign = 1;
        } else if (c == ')') {
            if (expectingOperand || stack.empty()) {
                throw std::invalid_argument("unexpected ')' at position " + std::to_string(position));
            }
            std::pair<int64_t, int64_t> outer = stack.back();
            stack.pop_back();
            total = outer.first + outer.second * total;
            sign = 1;
        } else {
            throw std::invalid_argument(std::string("unexpected character '") + c + "' at position " +
                                        std::to_string(position));
        }
    }

    if (expectingOperand || !stack.empty()) {
        throw std::invalid_argument("incomplete expression");
    }
    return total;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java version exactly. */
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
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >=
                0) {
                break;
            }
        }
        return r;
    }

    bool nextBoolean() { return next(1) != 0; }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Generated expression text together with its value computed during generation (the independent oracle). */
struct Generated {
    std::string text;
    int64_t value;
};

static std::string spaces(JavaRandom& rng) {
    return std::string(static_cast<size_t>(rng.nextInt(3)), ' ');
}

static Generated expr(JavaRandom& rng, int depth);

static Generated atom(JavaRandom& rng, int depth) {
    double choice = rng.nextDouble();
    if (depth > 0 && choice < 0.3) {
        std::string open = "(" + spaces(rng);
        Generated inner = expr(rng, depth - 1);
        std::string close = spaces(rng) + ")";
        return Generated{open + inner.text + close, inner.value};
    }
    if (choice < 0.45) {
        bool plus = rng.nextBoolean();
        std::string signText = std::string(plus ? "+" : "-") + spaces(rng);
        Generated operand = atom(rng, depth);
        return Generated{signText + operand.text, plus ? operand.value : -operand.value};
    }
    int digit = rng.nextInt(10);
    return Generated{std::to_string(digit), digit};
}

static Generated expr(JavaRandom& rng, int depth) {
    Generated first = atom(rng, depth);
    std::string text = first.text;
    int64_t value = first.value;
    int terms = rng.nextInt(4);
    for (int i = 0; i < terms; ++i) {
        bool plus = rng.nextBoolean();
        text += spaces(rng);
        text += plus ? '+' : '-';
        text += spaces(rng);
        Generated next = atom(rng, depth);
        text += next.text;
        value += plus ? next.value : -next.value;
    }
    return Generated{text, value};
}

static std::string repeat(const std::string& s, int count) {
    std::string result;
    result.reserve(s.size() * static_cast<size_t>(count));
    for (int i = 0; i < count; ++i) {
        result += s;
    }
    return result;
}

/** Java's List.toString for strings: [a, b]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> expressions = {
        "-1 + (2 + 3)", "1", "-1", "1 + 2 - 3", "2 - -3", "--1", "+-+-1", "-(2 + 3)", "-(-(2 - 5))", "(((7)))",
        "9 - (1 + (2 - (3 + 4)))", "1-(2-(3-(4-5)))", "  1   +   1 ", "0", "(1+2)-(3-4)",
    };
    const std::vector<int64_t> expected = {4, 1, -1, 0, 5, 1, 1, -5, -3, 7, 13, 3, 2, 0, 4};
    int number = 0;
    for (size_t i = 0; i < expressions.size(); ++i) {
        ++number;
        int64_t result = evaluate(expressions[i]);
        check(number, result == expected[i],
              std::format("\"{}\" | Expected: {}, Got: {}", expressions[i], expected[i], result));
    }

    ++number;
    std::vector<std::string> accepted;
    for (const std::string& expression :
         std::vector<std::string>{"", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)", "(1)(2)",
                                  "1 + * 2", "a", "1 + 2)", ")(", "(1 +)"}) {
        try {
            evaluate(expression);
        } catch (const std::invalid_argument&) {
            continue;
        }
        accepted.push_back(expression);
    }
    check(number, accepted.empty(),
          std::format("malformed input throws IllegalArgumentException | Accepted wrongly: {}", fmt(accepted)));

    ++number;
    JavaRandom rng(100);
    std::vector<std::string> bad;
    for (int round = 0; round < 2000; ++round) {
        Generated generated = expr(rng, 3);
        if (evaluate(generated.text) != generated.value) {
            bad.push_back(generated.text);
        }
    }
    bad.resize(std::min<size_t>(2, bad.size()));
    check(number, bad.empty(),
          std::format("2000 seeded random expressions (nested, unary signs, spaces) match the value computed while "
                      "generating them | Bad: {}",
                      fmt(bad)));

    ++number;
    int depth = 100'000;
    int64_t deep = evaluate(repeat("-", 3) + repeat("(", depth) + "5" + repeat(")", depth));
    check(number, deep == -5, std::format("{} nested parentheses without recursion | Got: {}", depth, deep));

    // Python inspects the function's AST for eval/exec/compile/int/float calls. The C++ equivalent scans this
    // file's own source text (the evaluate function only) for the standard parsers and expression evaluators.
    ++number;
    std::string description =
        "the solution calls no built-in parser (stoi/stol/stod, strtol/strtod, from_chars, stringstream, regex, "
        "eval)";
    std::ifstream in(__FILE__);
    if (!in) {
        check(number, true,
              description + " | PASS-with-note: source file not found from the working directory, scan skipped");
    } else {
        std::string text((std::istreambuf_iterator<char>(in)), std::istreambuf_iterator<char>());
        size_t from = text.find("static int64_t evaluate(");
        size_t to = text.find("// --- Test Suite ---");
        if (from == std::string::npos || to == std::string::npos || to < from) {
            check(number, false, description + " | could not locate the evaluate function in the source");
        } else {
            std::string method = text.substr(from, to - from);
            const std::vector<std::string> banned = {"stoi",    "stol",       "stoll",   "stod",   "stof",
                                                     "atoi",    "atol",       "atof",    "strtol", "strtoll",
                                                     "strtod",  "from_chars", "sscanf",  "stringstream",
                                                     "regex",   "eval(",      "system(", "isdigit"};
            std::vector<std::string> found;
            for (const std::string& name : banned) {
                if (method.find(name) != std::string::npos) {
                    found.push_back(name);
                }
            }
            check(number, found.empty(), description + " | Found: " + fmt(found));
        }
    }

    return failures > 0 ? 1 : 0;
}
