/*
 * This problem was asked by LinkedIn.
 *
 * Determine whether a tree is a valid binary search tree.
 *
 * A binary search tree is a tree with two children, left and right, and
 * satisfies the constraint that the key in the left child must be less
 * than or equal to the root and the key in the right child must be
 * greater than or equal to the root.
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <string>

/** A binary tree node. Links are non-owning; nodes live in a TreeArena. */
struct Node {
    int32_t val;
    const Node* left;
    const Node* right;

    explicit Node(int32_t v, const Node* l = nullptr, const Node* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every node created through it (pointers stay valid because std::deque never relocates elements). */
class TreeArena {
public:
    const Node* make(int32_t val, const Node* left = nullptr, const Node* right = nullptr) {
        nodes_.emplace_back(val, left, right);
        return &nodes_.back();
    }

private:
    std::deque<Node> nodes_;
};

static bool isValidBst(const Node* root, int64_t lower, int64_t upper) {
    if (root == nullptr) {
        return true;
    }

    if (!(lower <= root->val && root->val <= upper)) {
        return false;
    }

    return isValidBst(root->left, lower, root->val) && isValidBst(root->right, root->val, upper);
}

/**
 * Carry a (lower, upper) bound down from the root, not just a check against the immediate parent -- a node
 * must respect every ancestor's constraint, not only its direct parent's. Each step down narrows the bound:
 * going left tightens the upper bound to the current value, going right tightens the lower bound. The bounds
 * start at INT64_MIN / INT64_MAX (Python used -inf / inf), which every int value satisfies.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
static bool isValidBst(const Node* root) {
    return isValidBst(root, std::numeric_limits<int64_t>::min(), std::numeric_limits<int64_t>::max());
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
    TreeArena arena;

    //   5
    //  / \
    // 3   8
    const Node* valid = arena.make(5, arena.make(3), arena.make(8));
    bool result1 = isValidBst(valid);
    check(1, result1, std::format("Valid small BST | Expected: true, Got: {}", result1));

    //   5
    //  / \
    // 8   3   <- direct children swapped relative to the root
    const Node* invalidDirect = arena.make(5, arena.make(8), arena.make(3));
    bool result2 = isValidBst(invalidDirect);
    check(2, !result2, std::format("Direct child violation | Expected: false, Got: {}", result2));

    // Ancestor-bound violation that a parent-only check would miss:
    //      10
    //     /
    //    5
    //     \
    //      15     <- 15 > 5 passes a check against its immediate parent,
    //                but 15 sits in 10's LEFT subtree, where every value
    //                must be <= 10. A BST checker that only compares each
    //                node to its direct parent would wrongly call this
    //                valid.
    const Node* grandparentViolation = arena.make(10, arena.make(5, nullptr, arena.make(15)), nullptr);
    bool result3 = isValidBst(grandparentViolation);
    check(3, !result3,
          std::format("15 violates ancestor 10 despite passing parent 5 | Expected: false, Got: {}", result3));

    // Equal values allowed on both sides, per this prompt's <= / >= rule.
    const Node* equalValues = arena.make(5, arena.make(5), arena.make(5));
    bool result4 = isValidBst(equalValues);
    check(4, result4, std::format("Equal values allowed | Expected: true, Got: {}", result4));

    // Single node and empty tree.
    check(5, isValidBst(arena.make(1)), "Single node | Expected: true");
    check(6, isValidBst(nullptr), "Empty tree | Expected: true");

    const Node* extremes = arena.make(0, arena.make(std::numeric_limits<int32_t>::min()),
                                      arena.make(std::numeric_limits<int32_t>::max()));
    const Node* extremesBad = arena.make(std::numeric_limits<int32_t>::min(), nullptr,
                                         arena.make(std::numeric_limits<int32_t>::min(), arena.make(0), nullptr));
    check(7, isValidBst(extremes) && !isValidBst(extremesBad),
          "extreme int values stay within the initial bounds | Expected: true then false");

    return failures > 0 ? 1 : 0;
}
