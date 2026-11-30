/*
 * This problem was asked by LinkedIn.
 *
 * You are given a binary tree in a peculiar string representation. Each node is
 * written in the form (lr), where l corresponds to the left child and r
 * corresponds to the right child.
 *
 * If either l or r is null, it will be represented as a zero. Otherwise, it will
 * be represented by a new (lr) pair.
 *
 * Here are a few examples:
 *
 * A root node with no children: (00)
 * A root node with two children: ((00)(00))
 * An unbalanced tree with three consecutive left children: ((((00)0)0)0)
 * Given this representation, determine the depth of the tree.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Depth is the number of nodes on the longest root-to-leaf path, which in this notation is the deepest
 * nesting of parentheses: "(00)" is 1, "((00)(00))" is 2 and "((((00)0)0)0)" is 4. The lone string "0" is an
 * empty tree with depth 0.
 *
 * One left-to-right pass with an explicit stack (no recursion, so a tree 100000 levels deep is fine). The
 * stack holds, for every node still open, how many of its two children have been completed:
 *  - '(' opens a node (its parent must not already have two children);
 *  - '0' completes a null child of the open node;
 *  - ')' closes the node, which must have exactly two children, and completes it as a child of its parent.
 * The deepest the stack ever gets is the depth. Anything else (nullopt or empty text, wrong characters, a node
 * with fewer or more than two children, unbalanced brackets, text after the root) throws
 * std::invalid_argument.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(depth)
 */
static int32_t treeDepth(const std::optional<std::string>& textOpt) {
    if (!textOpt.has_value() || textOpt->empty()) {
        throw std::invalid_argument("expected a non-empty string");
    }
    const std::string& text = *textOpt;
    if (text == "0") {
        return 0;
    }
    std::vector<int32_t> openNodes;      // children completed so far, per open node
    int32_t depth = 0;
    bool rootClosed = false;
    for (size_t position = 0; position < text.size(); position++) {
        char ch = text[position];
        if (rootClosed) {
            throw std::invalid_argument("unexpected text after the root at position " + std::to_string(position));
        }
        if (ch == '(') {
            if (!openNodes.empty() && openNodes.back() >= 2) {
                throw std::invalid_argument("a node has more than two children at position "
                                            + std::to_string(position));
            }
            openNodes.push_back(0);
            depth = std::max(depth, static_cast<int32_t>(openNodes.size()));
        } else if (ch == '0') {
            if (openNodes.empty() || openNodes.back() >= 2) {
                throw std::invalid_argument("misplaced null child at position " + std::to_string(position));
            }
            openNodes.back()++;
        } else if (ch == ')') {
            if (openNodes.empty() || openNodes.back() != 2) {
                throw std::invalid_argument("a node must have exactly two children at position "
                                            + std::to_string(position));
            }
            openNodes.pop_back();
            if (!openNodes.empty()) {
                openNodes.back()++;
            } else {
                rootClosed = true;
            }
        } else {
            throw std::invalid_argument(std::string("unexpected character '") + ch + "' at position "
                                        + std::to_string(position));
        }
    }
    if (!rootClosed) {
        throw std::invalid_argument("unbalanced parentheses");
    }
    return depth;
}

static int32_t parseChild(const std::string& text, size_t& position) {
    if (position >= text.size()) {
        throw std::invalid_argument("unexpected end");
    }
    if (text[position] == '0') {
        position++;
        return 0;
    }
    if (text[position] != '(') {
        throw std::invalid_argument("unexpected character");
    }
    position++;
    int32_t left = parseChild(text, position);
    int32_t right = parseChild(text, position);
    if (position >= text.size() || text[position] != ')') {
        throw std::invalid_argument("expected )");
    }
    position++;
    return 1 + std::max(left, right);
}

/** Independent oracle: recursive-descent parser that returns the depth of the subtree it reads. */
static int32_t treeDepthRecursive(const std::string& text) {
    size_t position = 0;
    int32_t depth = parseChild(text, position);
    if (position != text.size()) {
        throw std::invalid_argument("trailing text");
    }
    return depth;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's exact java.util.Random 48-bit LCG. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits;
        int32_t val;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val)
                                      + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Tree used by the random tests: nullptr is an empty subtree. */
struct T {
    std::unique_ptr<T> left;
    std::unique_ptr<T> right;

    T(std::unique_ptr<T> l, std::unique_ptr<T> r) : left(std::move(l)), right(std::move(r)) {}
};

static std::unique_ptr<T> randomTree(JavaRandom& rng, int32_t budget) {
    if (budget == 0 || rng.nextDouble() < 0.25) {
        return nullptr;
    }
    if (rng.nextDouble() < 0.85) {
        std::unique_ptr<T> left = randomTree(rng, budget - 1);
        std::unique_ptr<T> right = randomTree(rng, budget - 1);
        return std::make_unique<T>(std::move(left), std::move(right));
    }
    return std::make_unique<T>(nullptr, nullptr);
}

static std::string write(const T* node) {
    return node == nullptr ? "0" : "(" + write(node->left.get()) + write(node->right.get()) + ")";
}

static int32_t trueDepth(const T* node) {
    return node == nullptr ? 0 : 1 + std::max(trueDepth(node->left.get()), trueDepth(node->right.get()));
}

static int32_t depthOrError(const std::string& text, bool recursive) {
    try {
        return recursive ? treeDepthRecursive(text) : treeDepth(text);
    } catch (const std::invalid_argument&) {
        return -1;
    }
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        out += (i > 0 ? ", " : "") + items[i];
    }
    return out + "]";
}

static std::string fmt(const std::set<int32_t>& items) {
    std::string out = "[";
    bool first = true;
    for (int32_t item : items) {
        out += (first ? "" : ", ") + std::to_string(item);
        first = false;
    }
    return out + "]";
}

static std::vector<std::string> firstTwo(const std::vector<std::string>& items) {
    return {items.begin(), items.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, items.size()))};
}

int main() {
    const std::vector<std::string> texts = {"(00)", "((00)(00))", "((((00)0)0)0)", "0", "(0(00))", "((00)0)",
                                            "(((00)0)(0(00)))", "((0(00))((00)0))"};
    const std::vector<int32_t> expecteds = {1, 2, 4, 0, 2, 2, 3, 3};
    int number = 0;
    for (size_t i = 0; i < texts.size(); i++) {
        number++;
        int32_t result = treeDepth(texts[i]);
        check(number, result == expecteds[i] && expecteds[i] == treeDepthRecursive(texts[i]),
              std::format("{} | Expected: {}, Got: {}", texts[i], expecteds[i], result));
    }

    const std::vector<std::string> malformed = {"", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)",
                                                "00", "(0 0)", "(a0)", "(0(00)0)", "((00)(00)(00))", ")(",
                                                "(()0)", "(00)0", "()"};
    number++;
    std::vector<std::string> accepted;
    for (const std::string& text : malformed) {
        try {
            treeDepth(text);
            accepted.push_back(text);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted.empty(),
          std::format("{} malformed strings all throw IllegalArgumentException | Accepted: {}", malformed.size(),
                      fmt(accepted)));

    // Python also feeds ints and lists; the type system rules those out, so nullopt is the nearest case.
    number++;
    bool nullRejected = false;
    try {
        treeDepth(std::nullopt);
    } catch (const std::invalid_argument&) {
        nullRejected = true;
    }
    check(number, nullRejected, "null input throws IllegalArgumentException");

    number++;
    JavaRandom rng(161);
    std::vector<std::string> bad;
    std::set<int32_t> depths;
    for (int round = 0; round < 1500; round++) {
        std::unique_ptr<T> tree = randomTree(rng, rng.nextInt(8));
        std::string text = write(tree.get());
        depths.insert(trueDepth(tree.get()));
        if (treeDepth(text) != trueDepth(tree.get()) || treeDepthRecursive(text) != trueDepth(tree.get())) {
            bad.push_back(text);
        }
    }
    check(number, bad.empty() && depths.size() >= 6,
          "1500 seeded random trees: depth equals the structural depth (depths seen: " + fmt(depths)
              + ") | Bad: " + fmt(firstTwo(bad)));

    number++;
    bad.clear();
    for (int round = 0; round < 1500; round++) {
        std::unique_ptr<T> tree = randomTree(rng, 1 + rng.nextInt(6));
        std::string text = write(tree.get());
        std::string mutated = text;
        size_t index = static_cast<size_t>(rng.nextInt(static_cast<int32_t>(mutated.size())));
        mutated[index] = std::string("()0")[static_cast<size_t>(rng.nextInt(3))];
        if (depthOrError(mutated, false) != depthOrError(mutated, true)) {
            bad.push_back(mutated);
        }
    }
    check(number, bad.empty(),
          "1500 randomly corrupted strings: the stack parser and the recursive parser agree "
          "on validity and depth | Bad: " + fmt(firstTwo(bad)));

    number++;
    const int32_t n = 100000;
    std::string deep;
    for (int32_t i = 0; i < n; i++) {
        deep += '(';
    }
    deep += "00)";
    for (int32_t i = 0; i < n - 1; i++) {
        deep += "0)";
    }
    int32_t deepResult = treeDepth(deep);
    check(number, deepResult == n,
          std::format("a left-leaning tree {} levels deep (no recursion limit) | Got: {}", n, deepResult));

    return failures > 0 ? 1 : 0;
}
