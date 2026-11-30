/*
 * This problem was asked by Google.
 *
 * Given a binary search tree and a range [a, b] (inclusive), return the sum of
 * the elements of the binary search tree within the range.
 *
 * For example, given the following tree:
 *
 *     5
 *    / \
 *   3   8
 *  / \ / \
 * 2  4 6  10
 *
 * and the range [4, 9], return 23 (5 + 4 + 6 + 8).
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

class TreeNode {
public:
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int32_t val, TreeNode* l = nullptr, TreeNode* r = nullptr) : left(l), right(r), val_(val) {}
    TreeNode(const TreeNode&) = delete;
    TreeNode& operator=(const TreeNode&) = delete;
    virtual ~TreeNode() = default;

    /** The node's value (an accessor so a test subclass can count reads). */
    virtual int32_t val() const { return val_; }

private:
    int32_t val_;
};

/** Owns every node created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    template <typename T = TreeNode>
    T* make(int32_t val, TreeNode* left = nullptr, TreeNode* right = nullptr) {
        nodes_.push_back(std::make_unique<T>(val, left, right));
        return static_cast<T*>(nodes_.back().get());
    }

private:
    std::vector<std::unique_ptr<TreeNode>> nodes_;
};

/**
 * Walk the tree but skip the parts that cannot contain anything in [low, high], using the BST ordering: when a
 * node is below the range (val < low), its whole LEFT subtree is smaller still, so only the right child
 * matters; when it is above the range (val > high), only the left child matters. A node inside the range
 * counts and both children are visited. Visits only the nodes in the range plus the nodes along the two
 * boundary paths: O(h + k) for k elements in the range.
 *
 * The range is inclusive on both ends; an empty range (low > high) sums to 0. An explicit stack is used so
 * a degenerate (list-shaped) tree cannot overflow the call stack. Duplicate values, if the tree has any, are
 * each counted. The sum is an int64_t (values are int32_t, so it cannot overflow for fewer than 2^32 nodes).
 *
 * Time Complexity: O(h + k)
 * Space Complexity: O(h)
 */
static int64_t rangeSum(const TreeNode* root, int32_t low, int32_t high) {
    if (low > high) {
        return 0;
    }
    int64_t total = 0;
    std::vector<const TreeNode*> stack;
    if (root != nullptr) {
        stack.push_back(root);
    }
    while (!stack.empty()) {
        const TreeNode* node = stack.back();
        stack.pop_back();
        int32_t value = node->val();
        if (value < low) {
            if (node->right != nullptr) {
                stack.push_back(node->right);
            }
        } else if (value > high) {
            if (node->left != nullptr) {
                stack.push_back(node->left);
            }
        } else {
            total += value;
            if (node->left != nullptr) {
                stack.push_back(node->left);
            }
            if (node->right != nullptr) {
                stack.push_back(node->right);
            }
        }
    }
    return total;
}

/** Independent oracle: an in-order traversal of the whole tree, summing the values that fall in range. */
static int64_t rangeSumByFlattening(const TreeNode* root, int32_t low, int32_t high) {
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
        values.push_back(node->val());
        node = node->right;
    }
    int64_t sum = 0;
    for (int32_t v : values) {
        if (low <= v && v <= high) {
            sum += v;
        }
    }
    return sum;
}

/** Plain BST insertion (duplicates go right); used to build test trees. */
static TreeNode* insert(Arena& arena, TreeNode* root, int32_t value) {
    if (root == nullptr) {
        return arena.make(value);
    }
    TreeNode* node = root;
    while (true) {
        if (value < node->val()) {
            if (node->left == nullptr) {
                node->left = arena.make(value);
                return root;
            }
            node = node->left;
        } else {
            if (node->right == nullptr) {
                node->right = arena.make(value);
                return root;
            }
            node = node->right;
        }
    }
}

// --- Test Suite ---

/** Counts how many times a node's value is read. */
class CountingNode final : public TreeNode {
public:
    static inline int32_t visits = 0;

    CountingNode(int32_t val, TreeNode* left, TreeNode* right) : TreeNode(val, left, right) {}

    int32_t val() const override {
        ++visits;
        return TreeNode::val();
    }
};

static TreeNode* balanced(Arena& arena, int32_t low, int32_t high) {
    if (low > high) {
        return nullptr;
    }
    int32_t mid = (low + high) / 2;
    TreeNode* left = balanced(arena, low, mid - 1);
    TreeNode* right = balanced(arena, mid + 1, high);
    return arena.make<CountingNode>(mid, left, right);
}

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

int main() {
    Arena arena;
    TreeNode* root = arena.make(5, arena.make(3, arena.make(2), arena.make(4)),
                                arena.make(8, arena.make(6), arena.make(10)));
    int64_t result = rangeSum(root, 4, 9);
    check(1, result == 23, "prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: " + std::to_string(result));

    const std::vector<std::vector<int32_t>> ranges = {{2, 10}, {0, 100}, {6, 6}, {7, 7}, {9, 20}, {-5, 1},
                                                       {5, 5},  {2, 2},   {10, 10}, {9, 4}, {3, 8}};
    const std::vector<int64_t> expecteds = {38, 38, 6, 0, 10, 0, 5, 2, 10, 0, 26};
    int testNumber = 1;
    for (std::size_t i = 0; i < ranges.size(); ++i) {
        ++testNumber;
        int32_t low = ranges[i][0];
        int32_t high = ranges[i][1];
        result = rangeSum(root, low, high);
        check(testNumber, result == expecteds[i] && expecteds[i] == rangeSumByFlattening(root, low, high),
              "range [" + std::to_string(low) + ", " + std::to_string(high) + "] | Expected: " +
                  std::to_string(expecteds[i]) + ", Got: " + std::to_string(result));
    }

    ++testNumber;
    check(testNumber, rangeSum(nullptr, 1, 5) == 0, "empty tree");

    ++testNumber;
    JavaRandom rng(150);
    std::vector<std::string> bad;
    for (int round = 0; round < 500; ++round) {
        Arena roundArena;
        TreeNode* tree = nullptr;
        int32_t count = rng.nextInt(21);
        for (int32_t i = 0; i < count; ++i) {
            tree = insert(roundArena, tree, rng.nextInt(61) - 20);  // duplicates possible
        }
        int32_t low = rng.nextInt(71) - 25;
        int32_t high = rng.nextInt(71) - 25;
        if (rangeSum(tree, low, high) != rangeSumByFlattening(tree, low, high)) {
            bad.push_back("(" + std::to_string(low) + ", " + std::to_string(high) + ")");
        }
    }
    std::vector<std::string> badHead(bad.begin(),
                                     bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(testNumber, bad.empty(),
          "500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: " +
              fmt(badHead));

    ++testNumber;
    Arena chainArena;
    TreeNode* chain = chainArena.make(0);
    TreeNode* node = chain;
    for (int32_t value = 1; value < 100'000; ++value) {
        node->right = chainArena.make(value);
        node = node->right;
    }
    check(testNumber, rangeSum(chain, 10, 20) == 165, "a 100000-node list-shaped tree (no recursion)");

    ++testNumber;
    int32_t n = (1 << 14) - 1;
    Arena balancedArena;
    TreeNode* tree = balanced(balancedArena, 1, n);
    CountingNode::visits = 0;
    result = rangeSum(tree, 100, 110);
    int32_t visits = CountingNode::visits;
    check(testNumber, result == 1155 && visits < 80,
          "pruning: a narrow range in a " + std::to_string(n) + "-node balanced tree touches only " +
              std::to_string(visits) + " value reads, not " + std::to_string(n));

    return failures > 0 ? 1 : 0;
}
