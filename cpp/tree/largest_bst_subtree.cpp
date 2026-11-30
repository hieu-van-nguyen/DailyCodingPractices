/*
 * This problem was asked by Apple.
 *
 * Given a tree, find the largest tree/subtree that is a BST.
 *
 * Given a tree, return the size of the largest tree/subtree that is a BST.
 *
 * (Using the same BST definition as p89: the left subtree's values are all
 * <= the root, and the right subtree's values are all >= the root.)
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

/** Per-subtree summary: validity, size and value range (min/max are +/- infinity for an empty subtree). */
struct Info {
    bool isBst;
    int32_t size;
    int64_t min;
    int64_t max;
};

static Info helper(const Node* node, int32_t& best) {
    constexpr int64_t kMax = std::numeric_limits<int64_t>::max();
    constexpr int64_t kMin = std::numeric_limits<int64_t>::min();
    if (node == nullptr) {
        return {true, 0, kMax, kMin};
    }

    Info left = helper(node->left, best);
    Info right = helper(node->right, best);

    if (left.isBst && right.isBst && left.max <= node->val && node->val <= right.min) {
        int32_t size = left.size + right.size + 1;
        best = std::max(best, size);
        return {true, size, std::min<int64_t>(left.min, node->val), std::max<int64_t>(right.max, node->val)};
    }

    return {false, 0, kMin, kMax};
}

/**
 * Post-order: for each node, first learn whether its left and right subtrees are themselves valid BSTs (and
 * their size/min/max), then decide whether the current node extends that into a larger valid BST or whether
 * the subtree is broken. Each subtree reports (isBst, size, min, max) so each parent can check the
 * <=/>= constraint against its children's min/max without re-walking the subtree. An empty
 * subtree reports (true, 0, +infinity, -infinity), played here by INT64_MAX / INT64_MIN (every
 * int value lies strictly between them).
 *
 * Whenever a subtree turns out not to be a BST, its reported size is irrelevant to the parent (the parent
 * can never be a BST either), but the running best size found so far has already recorded it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
static int32_t largestBstSubtree(const Node* root) {
    int32_t best = 0;
    helper(root, best);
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

    // Entire tree is a valid BST -> answer is the whole tree's size.
    Node* wholeBst = arena.make(5, arena.make(3), arena.make(8));
    int32_t result1 = largestBstSubtree(wholeBst);
    check(1, result1 == 3, std::format("Entire tree is a BST | Expected: 3, Got: {}", result1));

    //        10
    //       /  \
    //      5    15
    //     / \     \
    //    1   8     7   <- 7 breaks the BST property at the root (7 < 10
    //                     but sits in the right subtree), and also at 15
    //                     (7 < 15, fine) -- but the left subtree {5,1,8}
    //                     is itself a valid 3-node BST.
    Node* leftSubtreeBst = arena.make(10,
                                      arena.make(5, arena.make(1), arena.make(8)),
                                      arena.make(15, nullptr, arena.make(7)));
    int32_t result2 = largestBstSubtree(leftSubtreeBst);
    check(2, result2 == 3, std::format("Largest valid BST is the left subtree | Expected: 3, Got: {}", result2));

    // Single node.
    int32_t result3 = largestBstSubtree(arena.make(42));
    check(3, result3 == 1, std::format("Single node | Expected: 1, Got: {}", result3));

    // Empty tree.
    int32_t result4 = largestBstSubtree(nullptr);
    check(4, result4 == 0, std::format("Empty tree | Expected: 0, Got: {}", result4));

    // Equal values allowed (per the <=/>= rule) without breaking the BST.
    Node* equalValues = arena.make(5, arena.make(5), arena.make(5));
    int32_t result5 = largestBstSubtree(equalValues);
    check(5, result5 == 3, std::format("Equal values form a valid BST | Expected: 3, Got: {}", result5));

    return failures > 0 ? 1 : 0;
}
