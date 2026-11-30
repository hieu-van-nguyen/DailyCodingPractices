/*
 * This problem was asked by Google.
 *
 * A unival tree (which stands for "universal value") is a tree where all
 * nodes under it have the same value.
 *
 * Given the root to a binary tree, count the number of unival subtrees.
 *
 * For example, the following tree has 5 unival subtrees:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  1   1
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <vector>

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

static bool isUnival(const Node* node, int32_t& count) {
    if (node == nullptr) {
        return true;
    }

    bool leftUnival = isUnival(node->left, count);
    bool rightUnival = isUnival(node->right, count);

    if (!(leftUnival && rightUnival)) {
        return false;
    }

    if (node->left != nullptr && node->left->val != node->val) {
        return false;
    }
    if (node->right != nullptr && node->right->val != node->val) {
        return false;
    }

    ++count;
    return true;
}

/**
 * Single post-order pass. For each node, recurse into left/right first, getting back whether each subtree is
 * unival. A node is the root of a unival subtree if both children (when present) are unival and share its
 * value. The running total is accumulated in a counter shared by the recursive calls (passed by reference).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion stack (h = tree height)
 */
static int32_t countUnivalSubtrees(const Node* root) {
    int32_t count = 0;
    isUnival(root, count);
    return count;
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
    // Tree from the prompt:
    //    0
    //   / \
    //  1   0
    //     / \
    //    1   0
    //   / \
    //  1   1
    const Node* root = arena.make(0,
                                  arena.make(1),
                                  arena.make(0,
                                             arena.make(1, arena.make(1), arena.make(1)),
                                             arena.make(0)));

    const std::vector<const Node*> trees = {
        root,
        nullptr,
        arena.make(1),                                       // single node
        arena.make(1, arena.make(1), arena.make(1)),         // all same value
        arena.make(1, arena.make(2), arena.make(1)),         // only the two leaves
    };
    const std::vector<int32_t> expected = {5, 0, 1, 3, 2};

    for (size_t i = 0; i < trees.size(); ++i) {
        int32_t result = countUnivalSubtrees(trees[i]);
        check(static_cast<int>(i) + 1, result == expected[i], std::format("Expected: {}, Got: {}", expected[i], result));
    }

    return failures > 0 ? 1 : 0;
}
