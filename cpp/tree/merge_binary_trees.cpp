/*
 * This problem was asked by Salesforce.
 *
 * Write a program to merge two binary trees. Each node in the new tree should
 * hold a value equal to the sum of the values of the corresponding nodes of
 * the input trees.
 *
 * If only one input tree has a node in a given position, the corresponding
 * node in the new tree should match that input node.
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <memory>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

/** Binary tree node; values are int64_t and sums use addExact, so overflow is never silent. */
struct TreeNode {
    int64_t val;
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int64_t v, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owning tree: an arena of nodes plus a non-owning pointer to the root (links point into the arena). */
struct Tree {
    std::deque<TreeNode> nodes;
    TreeNode* root = nullptr;

    TreeNode* make(int64_t val, TreeNode* left = nullptr, TreeNode* right = nullptr) {
        nodes.emplace_back(val, left, right);
        return &nodes.back();
    }
};

/** Math.addExact for longs: throws std::overflow_error instead of wrapping. */
static int64_t addExact(int64_t x, int64_t y) {
    int64_t result = 0;
    if (__builtin_add_overflow(x, y, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/** Iterative deep copy of a whole subtree into `out`. */
static TreeNode* copy(const TreeNode* node, Tree& out) {
    if (node == nullptr) {
        return nullptr;
    }
    TreeNode* root = out.make(node->val);
    std::vector<std::pair<const TreeNode*, TreeNode*>> stack;
    stack.emplace_back(node, root);
    while (!stack.empty()) {
        auto [original, duplicate] = stack.back();
        stack.pop_back();
        if (original->left != nullptr) {
            duplicate->left = out.make(original->left->val);
            stack.emplace_back(original->left, duplicate->left);
        }
        if (original->right != nullptr) {
            duplicate->right = out.make(original->right->val);
            stack.emplace_back(original->right, duplicate->right);
        }
    }
    return root;
}

struct MergeFrame {
    const TreeNode* a;
    const TreeNode* b;
    TreeNode* merged;
};

/**
 * Walk both trees together, position by position. Where both have a node, create a new node holding the sum
 * of the two values and continue into each pair of children. Where only one tree has a node, the merged tree
 * gets a copy of that node's entire subtree (nothing in the other tree to add to it).
 *
 * The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
 * An explicit stack replaces recursion so that very deep trees cannot overflow it.
 *
 * Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
 * O(n + m) in the worst case
 * Space Complexity: O(h) for the stack, plus the output
 */
static Tree mergeTrees(const TreeNode* first, const TreeNode* second) {
    Tree out;
    if (first == nullptr || second == nullptr) {
        out.root = copy(first != nullptr ? first : second, out);
        return out;
    }
    out.root = out.make(addExact(first->val, second->val));
    std::vector<MergeFrame> stack;
    stack.push_back(MergeFrame{first, second, out.root});
    while (!stack.empty()) {
        MergeFrame triple = stack.back();
        stack.pop_back();
        const TreeNode* a = triple.a;
        const TreeNode* b = triple.b;
        TreeNode* merged = triple.merged;

        if (a->left != nullptr && b->left != nullptr) {
            merged->left = out.make(addExact(a->left->val, b->left->val));
            stack.push_back(MergeFrame{a->left, b->left, merged->left});
        } else if (a->left != nullptr || b->left != nullptr) {
            merged->left = copy(a->left != nullptr ? a->left : b->left, out);
        }

        if (a->right != nullptr && b->right != nullptr) {
            merged->right = out.make(addExact(a->right->val, b->right->val));
            stack.push_back(MergeFrame{a->right, b->right, merged->right});
        } else if (a->right != nullptr || b->right != nullptr) {
            merged->right = copy(a->right != nullptr ? a->right : b->right, out);
        }
    }
    return out;
}

/**
 * Independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves from the root
 * ("" is the root itself).
 */
static std::map<std::string, int64_t> valuesByPath(const TreeNode* root) {
    std::map<std::string, int64_t> mapping;
    std::vector<std::pair<std::string, const TreeNode*>> stack;
    if (root != nullptr) {
        stack.emplace_back("", root);
    }
    while (!stack.empty()) {
        auto [path, node] = std::move(stack.back());
        stack.pop_back();
        mapping[path] = node->val;
        if (node->left != nullptr) {
            stack.emplace_back(path + "L", node->left);
        }
        if (node->right != nullptr) {
            stack.emplace_back(path + "R", node->right);
        }
    }
    return mapping;
}

/**
 * Nested spec {value, left, right} (Java: Object[] {Number, Object[], Object[]}); a null pointer is an empty
 * side. Comparable with nestedEquals (Java's Arrays.deepEquals).
 */
struct Nested;
using NestedPtr = std::shared_ptr<const Nested>;
struct Nested {
    int64_t value;
    NestedPtr left;
    NestedPtr right;
};

static NestedPtr fromNestedInto(const NestedPtr& spec, Tree& out) = delete;

static TreeNode* buildNested(const NestedPtr& spec, Tree& out) {
    if (spec == nullptr) {
        return nullptr;
    }
    TreeNode* left = buildNested(spec->left, out);
    TreeNode* right = buildNested(spec->right, out);
    return out.make(spec->value, left, right);
}

/** Builds a tree from nested {value, left, right} specs. Meant for small test trees (recursive). */
static Tree fromNested(const NestedPtr& spec) {
    Tree out;
    out.root = buildNested(spec, out);
    return out;
}

/** The inverse of fromNested: nested {value, left, right} specs, comparable with nestedEquals. */
static NestedPtr toNested(const TreeNode* root) {
    if (root == nullptr) {
        return nullptr;
    }
    return std::make_shared<const Nested>(Nested{root->val, toNested(root->left), toNested(root->right)});
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Shorthand for a nested spec {value, left, right}. */
static NestedPtr n(int64_t value, NestedPtr left, NestedPtr right) {
    return std::make_shared<const Nested>(Nested{value, std::move(left), std::move(right)});
}

static bool same(const NestedPtr& x, const NestedPtr& y) {
    if (x == nullptr || y == nullptr) {
        return x == nullptr && y == nullptr;
    }
    return x->value == y->value && same(x->left, y->left) && same(x->right, y->right);
}

static std::string show(const NestedPtr& nested) {
    return nested == nullptr ? "None"
                             : "(" + std::to_string(nested->value) + ", " + show(nested->left) + ", " +
                                   show(nested->right) + ")";
}

static std::vector<const TreeNode*> collect(const TreeNode* root) {
    std::vector<const TreeNode*> nodes;
    std::vector<const TreeNode*> stack;
    if (root != nullptr) {
        stack.push_back(root);
    }
    while (!stack.empty()) {
        const TreeNode* node = stack.back();
        stack.pop_back();
        nodes.push_back(node);
        if (node->left != nullptr) {
            stack.push_back(node->left);
        }
        if (node->right != nullptr) {
            stack.push_back(node->right);
        }
    }
    return nodes;
}

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {    // power of two
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        int32_t u = r;
        for (;;) {
            r = u % bound;
            if (static_cast<int64_t>(u) - r + m <= INT32_MAX) {    // Java: u - r + m < 0 means int overflow
                return r;
            }
            u = next(31);
        }
    }

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static TreeNode* randomTree(Random& rng, int32_t size, Tree& out) {
    if (size == 0) {
        return nullptr;
    }
    TreeNode* root = out.make(rng.nextInt(19) - 9);
    std::vector<TreeNode*> nodes;
    nodes.push_back(root);
    for (int32_t i = 0; i < size - 1; ++i) {
        while (true) {
            TreeNode* parent = nodes[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(nodes.size())))];
            bool goLeft = rng.nextBoolean();
            if ((goLeft ? parent->left : parent->right) == nullptr) {
                TreeNode* node = out.make(rng.nextInt(19) - 9);
                if (goLeft) {
                    parent->left = node;
                } else {
                    parent->right = node;
                }
                nodes.push_back(node);
                break;
            }
        }
    }
    return root;
}

int main() {
    Tree a = fromNested(n(1, n(3, n(5, nullptr, nullptr), nullptr), n(2, nullptr, nullptr)));
    Tree b = fromNested(n(2, n(1, nullptr, n(4, nullptr, nullptr)), n(3, nullptr, n(7, nullptr, nullptr))));
    Tree merged = mergeTrees(a.root, b.root);
    NestedPtr expected = n(3, n(4, n(5, nullptr, nullptr), n(4, nullptr, nullptr)), n(5, nullptr, n(7, nullptr, nullptr)));
    check(1, same(toNested(merged.root), expected),
          "overlapping trees: values add, one-sided positions are copied | Expected: " + show(expected) +
              ", Got: " + show(toNested(merged.root)));

    check(2, mergeTrees(nullptr, nullptr).root == nullptr, "two empty trees");
    Tree only = fromNested(n(4, n(2, nullptr, nullptr), nullptr));
    bool ok = same(toNested(mergeTrees(only.root, nullptr).root), toNested(only.root)) &&
              same(toNested(only.root), toNested(mergeTrees(nullptr, only.root).root));
    check(3, ok, "merging with an empty tree gives a copy of the other");

    Tree leftOnly = fromNested(n(1, n(2, n(3, nullptr, nullptr), nullptr), nullptr));
    Tree rightOnly = fromNested(n(10, nullptr, n(20, nullptr, n(30, nullptr, nullptr))));
    NestedPtr result = toNested(mergeTrees(leftOnly.root, rightOnly.root).root);
    check(4, same(result, n(11, n(2, n(3, nullptr, nullptr), nullptr), n(20, nullptr, n(30, nullptr, nullptr)))),
          "trees that only overlap at the root keep each other's branches | Got: " + show(result));

    NestedPtr snapshotA = toNested(a.root);
    NestedPtr snapshotB = toNested(b.root);
    merged = mergeTrees(a.root, b.root);
    std::unordered_set<const TreeNode*> inputNodes;    // identity set
    for (const TreeNode* node : collect(a.root)) {
        inputNodes.insert(node);
    }
    for (const TreeNode* node : collect(b.root)) {
        inputNodes.insert(node);
    }
    int shared = 0;
    for (const TreeNode* node : collect(merged.root)) {
        if (inputNodes.contains(node)) {
            ++shared;
        }
    }
    check(5, same(toNested(a.root), snapshotA) && same(toNested(b.root), snapshotB) && shared == 0,
          std::format("the inputs are unchanged and no node is shared with them | Shared: {}", shared));

    Tree mutating = mergeTrees(only.root, nullptr);
    mutating.root->val = 999;
    check(6, only.root->val == 4, "even a one-sided merge returns a copy: editing it does not touch the input");

    Tree sameTree = fromNested(n(1, n(2, nullptr, nullptr), n(3, nullptr, nullptr)));
    result = toNested(mergeTrees(sameTree.root, sameTree.root).root);
    check(7, same(result, n(2, n(4, nullptr, nullptr), n(6, nullptr, nullptr))),
          "merging a tree with itself doubles every value | Got: " + show(result));

    Random rng(138);
    int bad = 0;
    for (int round = 0; round < 800; ++round) {
        Tree firstTree;
        firstTree.root = randomTree(rng, rng.nextInt(13), firstTree);
        Tree secondTree;
        secondTree.root = randomTree(rng, rng.nextInt(13), secondTree);
        std::map<std::string, int64_t> pathsA = valuesByPath(firstTree.root);
        std::map<std::string, int64_t> pathsB = valuesByPath(secondTree.root);
        std::map<std::string, int64_t> expectedPaths;
        std::set<std::string> allPaths;
        for (const auto& entry : pathsA) {
            allPaths.insert(entry.first);
        }
        for (const auto& entry : pathsB) {
            allPaths.insert(entry.first);
        }
        for (const std::string& path : allPaths) {
            auto inA = pathsA.find(path);
            auto inB = pathsB.find(path);
            expectedPaths[path] = (inA != pathsA.end() ? inA->second : 0) + (inB != pathsB.end() ? inB->second : 0);
        }
        if (valuesByPath(mergeTrees(firstTree.root, secondTree.root).root) != expectedPaths) {
            ++bad;
        }
    }
    check(8, bad == 0,
          std::format("800 seeded random pairs: the merged tree has a node at every position either input has, "
                      "holding the sum | Bad: {}",
                      bad));

    int length = 60'000;
    Tree chainA;
    Tree chainB;
    chainA.root = chainA.make(1);
    chainB.root = chainB.make(2);
    TreeNode* nodeA = chainA.root;
    TreeNode* nodeB = chainB.root;
    for (int i = 0; i < length; ++i) {
        nodeA->left = chainA.make(1);
        nodeB->left = chainB.make(2);
        nodeA = nodeA->left;
        nodeB = nodeB->left;
    }
    merged = mergeTrees(chainA.root, chainB.root);
    int depth = 0;
    const TreeNode* walker = merged.root;
    while (walker->left != nullptr) {
        ++depth;
        walker = walker->left;
    }
    check(9, depth == length && walker->val == 3, "two chains of 60000 nodes merge without recursion");

    return failures > 0 ? 1 : 0;
}
