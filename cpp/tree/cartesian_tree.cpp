/*
 * This problem was asked by Netflix.
 *
 * A Cartesian tree with sequence S is a binary tree defined by the following
 * two properties:
 *
 * - It is heap-ordered, so that each parent value is strictly less than that
 *   of its children.
 * - An in-order traversal of the tree produces nodes with values that
 *   correspond exactly to S.
 *
 * For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
 * tree would be:
 *
 *       1
 *     /   \
 *   2       9
 *  / \
 * 3   6
 *
 * Given a sequence S, construct the corresponding Cartesian tree
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

struct TreeNode {
    int32_t val;
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int32_t v, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every TreeNode created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    TreeNode* make(int32_t val, TreeNode* left = nullptr, TreeNode* right = nullptr) {
        nodes_.push_back(std::make_unique<TreeNode>(val, left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<TreeNode>> nodes_;
};

/** A tree built by a function: the arena owns the nodes, `root` points into it (nullptr for an empty tree). */
struct BuiltTree {
    Arena arena;
    TreeNode* root = nullptr;
};

/**
 * Builds the tree in one left-to-right pass with a stack holding the "right spine" of the tree built so far
 * (the path from the root going right), whose values increase from bottom to top. For each new value v:
 * - pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's LEFT
 *   child: it and its whole subtree come before v in the sequence and are larger than v;
 * - v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v and
 *   nothing between them is);
 * - push v.
 * The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this is
 * O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so even a
 * sorted input (a tree as deep as it is long) is fine.
 *
 * Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some part
 * appears twice (one copy would have to be a descendant of the other), so duplicates throw
 * std::invalid_argument. An empty sequence gives an empty tree (nullptr root).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static BuiltTree buildCartesianTree(const std::vector<int32_t>& sequence) {
    std::unordered_set<int32_t> distinct;
    for (int32_t value : sequence) {
        distinct.insert(value);
    }
    if (distinct.size() != sequence.size()) {
        throw std::invalid_argument("a Cartesian tree with strict heap order needs distinct values");
    }
    BuiltTree built;
    // The stack is a vector so the bottom (the root) stays reachable at the end.
    std::vector<TreeNode*> stack;
    for (int32_t value : sequence) {
        TreeNode* node = built.arena.make(value);
        TreeNode* lastPopped = nullptr;
        while (!stack.empty() && stack.back()->val > value) {
            lastPopped = stack.back();
            stack.pop_back();
        }
        node->left = lastPopped;
        if (!stack.empty()) {
            stack.back()->right = node;
        }
        stack.push_back(node);
    }
    built.root = stack.empty() ? nullptr : stack.front();
    return built;
}

static TreeNode* split(Arena& arena, const std::vector<int32_t>& sequence, std::size_t from, std::size_t to) {
    if (from >= to) {
        return nullptr;
    }
    std::size_t position = from;
    for (std::size_t i = from + 1; i < to; ++i) {
        if (sequence[i] < sequence[position]) {
            position = i;
        }
    }
    TreeNode* left = split(arena, sequence, from, position);
    TreeNode* right = split(arena, sequence, position + 1, to);
    return arena.make(sequence[position], left, right);
}

/**
 * Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left
 * subtree, what lies after it the right one.
 */
static BuiltTree buildBySplitting(const std::vector<int32_t>& sequence) {
    BuiltTree built;
    built.root = split(built.arena, sequence, 0, sequence.size());
    return built;
}

/** Nested tuple (value, left, right) of the tree as a string; recursive, for small trees. */
static std::string shape(const TreeNode* node) {
    return node == nullptr ? "None"
                           : "(" + std::to_string(node->val) + ", " + shape(node->left) + ", " + shape(node->right) + ")";
}

/** Iterative in-order traversal (safe for very deep trees). */
static std::vector<int32_t> inOrder(const TreeNode* root) {
    std::vector<int32_t> values;
    std::vector<const TreeNode*> stack;
    const TreeNode* node = root;
    while (!stack.empty() || node != nullptr) {
        while (node != nullptr) {
            stack.push_back(node);
            node = node->left;
        }
        node = stack.back();
        stack.pop_back();
        values.push_back(node->val);
        node = node->right;
    }
    return values;
}

/** Iterative check that every parent is strictly less than its children. */
static bool isHeapOrdered(const TreeNode* root) {
    std::vector<const TreeNode*> stack;
    if (root != nullptr) {
        stack.push_back(root);
    }
    while (!stack.empty()) {
        const TreeNode* node = stack.back();
        stack.pop_back();
        for (const TreeNode* child : {node->left, node->right}) {
            if (child != nullptr) {
                if (!(node->val < child->val)) {
                    return false;
                }
                stack.push_back(child);
            }
        }
    }
    return true;
}

// --- Test Suite ---

/** java.util.Random's exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" overflow test, evaluated with wrap-around on the unsigned type.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Collections.shuffle(list, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rng) {
    for (std::size_t i = list.size(); i > 1; --i) {
        std::swap(list[i - 1], list[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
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

static std::vector<int32_t> range(int32_t from, int32_t to, int32_t step) {
    int32_t count = std::max(0, (to - from + step - (step > 0 ? 1 : -1)) / step);
    std::vector<int32_t> result(static_cast<std::size_t>(count));
    for (int32_t i = 0; i < count; ++i) {
        result[static_cast<std::size_t>(i)] = from + i * step;
    }
    return result;
}

int main() {
    BuiltTree tree = buildCartesianTree({3, 2, 6, 1, 9});
    std::string expected = "(1, (2, (3, None, None), (6, None, None)), (9, None, None))";
    check(1, shape(tree.root) == expected, "prompt example | Expected: " + expected + ", Got: " + shape(tree.root));

    check(2, buildCartesianTree({}).root == nullptr, "empty sequence gives no tree");
    check(3, shape(buildCartesianTree({7}).root) == "(7, None, None)", "one element");

    std::string result = shape(buildCartesianTree({1, 2, 3}).root);
    check(4, result == "(1, None, (2, None, (3, None, None)))", "an increasing sequence leans right | Got: " + result);

    result = shape(buildCartesianTree({3, 2, 1}).root);
    check(5, result == "(1, (2, (3, None, None), None), None)", "a decreasing sequence leans left | Got: " + result);

    result = shape(buildCartesianTree({2, 1, 3}).root);
    check(6, result == "(1, (2, None, None), (3, None, None))", "a valley: the minimum is the root");

    std::vector<std::string> errors;
    const std::vector<std::vector<int32_t>> duplicates = {{1, 1}, {3, 2, 3}, {5, 4, 5, 4}};
    for (const auto& dup : duplicates) {
        try {
            buildCartesianTree(dup);
            errors.push_back(fmt(dup));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(7, errors.empty(), "duplicate values raise IllegalArgumentException | Accepted: " + fmt(errors));

    JavaRandom rng(137);
    std::vector<std::string> bad;
    for (int round = 0; round < 1000; ++round) {
        std::vector<int32_t> pool;
        for (int32_t v = -30; v < 60; ++v) {
            pool.push_back(v);
        }
        shuffle(pool, rng);
        std::vector<int32_t> values(pool.begin(), pool.begin() + rng.nextInt(15));
        BuiltTree built = buildCartesianTree(values);
        BuiltTree oracle = buildBySplitting(values);
        if (shape(built.root) != shape(oracle.root) || inOrder(built.root) != values || !isHeapOrdered(built.root)) {
            bad.push_back(fmt(values));
        }
    }
    std::vector<std::string> badHead(bad.begin(),
                                     bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(1, bad.size())));
    check(8, bad.empty(),
          "1000 seeded random sequences: same tree as splitting at the minimum, in-order equals the input, "
          "heap-ordered | Bad: " +
              fmt(badHead));

    int32_t n = 100'000;
    std::vector<int32_t> ascendingInput = range(0, n, 1);
    std::vector<int32_t> descendingInput = range(n, 0, -1);
    BuiltTree ascending = buildCartesianTree(ascendingInput);
    BuiltTree descending = buildCartesianTree(descendingInput);
    bool ok = inOrder(ascending.root) == ascendingInput && isHeapOrdered(ascending.root) &&
              inOrder(descending.root) == descendingInput && isHeapOrdered(descending.root);
    check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion");

    // LinkedHashSet: insertion-ordered distinct values (vector of keys + hash set for membership).
    std::vector<int32_t> big;
    std::unordered_set<int32_t> chosen;
    while (chosen.size() < 200'000) {
        int32_t value = rng.nextInt(10'000'000);
        if (chosen.insert(value).second) {
            big.push_back(value);
        }
    }
    BuiltTree built = buildCartesianTree(big);
    check(10, inOrder(built.root) == big && isHeapOrdered(built.root), "200000 random values in a single linear pass");

    return failures > 0 ? 1 : 0;
}
