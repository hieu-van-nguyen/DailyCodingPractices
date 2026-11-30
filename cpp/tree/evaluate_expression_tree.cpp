/*
 * This problem was asked by Microsoft.
 *
 * Suppose an arithmetic expression is given as a binary tree. Each leaf is
 * an integer and each internal node is one of '+', '-', '*', or '/'.
 *
 * Given the root to such a tree, write a function to evaluate it.
 *
 * For example, given the following tree:
 *
 *     *
 *    / \
 *   +    +
 *  / \  / \
 * 3  2  4  5
 *
 * You should return 45, as it is (3 + 2) * (4 + 5).
 */

#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** A leaf holds a number (int or double, Java's Number); an internal node holds an operator string. */
using Value = std::variant<int32_t, double, std::string>;

/**
 * Tree node. A leaf holds an integer (any number); an internal node holds one of the operator
 * strings "+", "-", "*" or "/" and has both children.
 */
struct Node {
    const Value val;
    const Node* left;
    const Node* right;

    Node(Value v, const Node* l, const Node* r) : val(std::move(v)), left(l), right(r) {}
};

/** Owns every Node created through it; nodes link to each other with raw non-owning pointers. */
class Arena {
public:
    const Node* make(Value val, const Node* left = nullptr, const Node* right = nullptr) {
        nodes_.push_back(std::make_unique<Node>(std::move(val), left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<Node>> nodes_;
};

static std::string describe(const Value& value) {
    if (const auto* i = std::get_if<int32_t>(&value)) {
        return std::to_string(*i);
    }
    if (const auto* d = std::get_if<double>(&value)) {
        return std::format("{}", *d);
    }
    return std::get<std::string>(value);
}

/**
 * Post-order recursion: a leaf (no children) evaluates to its own integer value; an internal node evaluates
 * both subtrees first, then applies its operator to the two results.
 *
 * Arithmetic is done in double (Python's int arithmetic is unbounded and '/' is true division, so
 * 20 / 4 is 5.0); integer results are therefore exact up to 2^53. Division by zero throws
 * std::domain_error (ArithmeticException), an unknown operator throws NoSuchElementException, and a null root,
 * a node with only one child, or a leaf that is not a number throws std::invalid_argument.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), where h is the tree height
 */
static double evaluate(const Node* root) {
    if (root == nullptr) {
        throw std::invalid_argument("missing operand");
    }
    if (root->left == nullptr && root->right == nullptr) {
        if (const auto* i = std::get_if<int32_t>(&root->val)) {
            return static_cast<double>(*i);
        }
        if (const auto* d = std::get_if<double>(&root->val)) {
            return *d;
        }
        throw std::invalid_argument("a leaf must hold a number");
    }

    double leftVal = evaluate(root->left);
    double rightVal = evaluate(root->right);
    const auto* op = std::get_if<std::string>(&root->val);
    if (op == nullptr) {
        throw NoSuchElementException("unknown operator: " + describe(root->val));
    }
    if (*op == "+") {
        return leftVal + rightVal;
    }
    if (*op == "-") {
        return leftVal - rightVal;
    }
    if (*op == "*") {
        return leftVal * rightVal;
    }
    if (*op == "/") {
        if (rightVal == 0) {
            throw std::domain_error("division by zero");
        }
        return leftVal / rightVal;
    }
    throw NoSuchElementException("unknown operator: " + *op);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Double.toString for the magnitudes used here: integral values print with a trailing ".0". */
static std::string javaDouble(double value) {
    if (std::floor(value) == value && std::fabs(value) < 1e7) {
        return std::format("{:.1f}", value);
    }
    return std::format("{}", value);
}

int main() {
    Arena arena;

    /*
     *     *
     *    / \
     *   +    +
     *  / \  / \
     * 3  2  4  5
     */
    const Node* tree = arena.make("*", arena.make("+", arena.make(3), arena.make(2)),
                                  arena.make("+", arena.make(4), arena.make(5)));

    const std::vector<const Node*> roots = {
        tree,
        arena.make(7),                                                       // single leaf
        arena.make("-", arena.make(10), arena.make(3)),
        arena.make("/", arena.make(20), arena.make(4)),
        arena.make("+", arena.make("*", arena.make(2), arena.make(3)), arena.make(4)),   // (2*3)+4
    };
    const std::vector<double> expecteds = {45, 7, 7, 5.0, 10};
    int number = 0;
    for (size_t i = 0; i < roots.size(); i++) {
        number++;
        double result = evaluate(roots[i]);
        check(number, result == expecteds[i],
              "Expected: " + javaDouble(expecteds[i]) + ", Got: " + javaDouble(result));
    }

    number++;
    bool zeroRejected = false;
    try {
        evaluate(arena.make("/", arena.make(1), arena.make(0)));
    } catch (const std::domain_error&) {
        zeroRejected = true;
    }
    check(number, zeroRejected, "division by zero throws ArithmeticException");

    number++;
    bool unknownRejected = false;
    try {
        evaluate(arena.make("%", arena.make(1), arena.make(2)));
    } catch (const NoSuchElementException&) {
        unknownRejected = true;
    }
    check(number, unknownRejected, "an unknown operator throws NoSuchElementException");

    number++;
    bool malformedRejected = false;
    try {
        evaluate(arena.make("+", arena.make(1), nullptr));
    } catch (const std::invalid_argument&) {
        malformedRejected = true;
    }
    check(number, malformedRejected, "an operator with a missing operand throws IllegalArgumentException");

    number++;
    // 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
    double fractional = evaluate(arena.make("*", arena.make("/", arena.make(1), arena.make(2)), arena.make(4)));
    check(number, fractional == 2.0,
          "division is true division: (1 / 2) * 4 | Expected: 2.0, Got: " + javaDouble(fractional));

    return failures > 0 ? 1 : 0;
}
