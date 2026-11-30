/*
 * This problem was asked by Google.
 *
 * Given a binary tree of integers, find the maximum path sum between two
 * nodes. The path must go through at least one node, and does not need to
 * go through the root.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <memory>
#include <string>
#include <vector>

struct Node {
    int32_t val;
    Node* left;
    Node* right;

    explicit Node(int32_t v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every Node created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    Node* make(int32_t val, Node* left = nullptr, Node* right = nullptr) {
        nodes_.push_back(std::make_unique<Node>(val, left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<Node>> nodes_;
};

static int64_t downward(const Node* node, int64_t& best) {
    if (node == nullptr) {
        return 0;
    }

    int64_t leftGain = std::max<int64_t>(downward(node->left, best), 0);
    int64_t rightGain = std::max<int64_t>(downward(node->right, best), 0);

    best = std::max<int64_t>(best, node->val + leftGain + rightGain);

    return node->val + std::max(leftGain, rightGain);
}

/**
 * Post-order: for each node, compute the best sum obtainable by continuing a path *downward* from it
 * through at most one child (needed by its parent to extend a path further up). While computing that, also
 * check the best path that bends *at* this node, using both children -- that candidate can't be extended
 * further by the parent, but it's a valid standalone path and a candidate for the global answer.
 * Negative-sum branches are clipped to 0 so a path can simply skip a child subtree that would only hurt it.
 *
 * Sums are kept in int64_t. An empty tree has no path at all: the Python version returns -infinity, and here
 * the sentinel INT64_MIN (Long.MIN_VALUE in Java) is returned instead.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
static int64_t maxPathSum(const Node* root) {
    int64_t best = std::numeric_limits<int64_t>::min();
    downward(root, best);
    return best;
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
    Arena arena;

    // Single node.
    int64_t result1 = maxPathSum(arena.make(5));
    check(1, result1 == 5, std::format("Single node | Expected: 5, Got: {}", result1));

    //    1
    //   / \
    //  2   3
    // Best path: 2 -> 1 -> 3 = 6 (goes through the root).
    Node* throughRoot = arena.make(1, arena.make(2), arena.make(3));
    int64_t result2 = maxPathSum(throughRoot);
    check(2, result2 == 6, std::format("Path through root | Expected: 6, Got: {}", result2));

    //      -10
    //      /  \
    //     9    20
    //         /  \
    //        15   7
    // Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
    Node* notThroughRoot = arena.make(-10, arena.make(9), arena.make(20, arena.make(15), arena.make(7)));
    int64_t result3 = maxPathSum(notThroughRoot);
    check(3, result3 == 42, std::format("Best path skips the root | Expected: 42, Got: {}", result3));

    // All-negative tree: the best "path" is just the single least negative node (a path must include at least
    // one node).
    Node* allNegative = arena.make(-3, arena.make(-5), arena.make(-1));
    int64_t result4 = maxPathSum(allNegative);
    check(4, result4 == -1, std::format("All-negative tree | Expected: -1, Got: {}", result4));

    // Linear chain (no branching) -- the whole chain is the best path.
    Node* chain = arena.make(1, arena.make(2, arena.make(3), nullptr), nullptr);
    int64_t result5 = maxPathSum(chain);
    check(5, result5 == 6, std::format("Linear chain | Expected: 6, Got: {}", result5));

    // Extra (Java): an empty tree has no path, so the sentinel comes back.
    check(6, maxPathSum(nullptr) == std::numeric_limits<int64_t>::min(),
          "Empty tree returns the Long.MIN_VALUE sentinel (Python: -infinity)");

    // Extra (Java): sums beyond the int range do not overflow because they are kept in int64_t.
    constexpr int32_t kIntMax = std::numeric_limits<int32_t>::max();
    Node* huge = arena.make(kIntMax, arena.make(kIntMax), arena.make(kIntMax));
    int64_t expected = 3LL * kIntMax;
    int64_t result7 = maxPathSum(huge);
    check(7, result7 == expected, std::format("Values near Integer.MAX_VALUE | Expected: {}, Got: {}", expected, result7));

    return failures > 0 ? 1 : 0;
}
