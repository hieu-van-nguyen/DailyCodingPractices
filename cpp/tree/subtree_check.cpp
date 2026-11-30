/*
 * This problem was asked by Google.
 *
 * Given two non-empty binary trees s and t, check whether tree t has
 * exactly the same structure and node values with a subtree of s. A
 * subtree of s is a tree consists of a node in s and all of this node's
 * descendants. The tree s could also be considered as a subtree of itself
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

/** True if the two trees have the same shape and values all the way down (two empty trees are the same). */
static bool sameTree(const Node* a, const Node* b) {
    if (a == nullptr || b == nullptr) {
        return a == b;
    }
    return a->val == b->val && sameTree(a->left, b->left) && sameTree(a->right, b->right);
}

/**
 * For every node of s, test whether the tree rooted there is identical to t (same shape and values, all the
 * way down to the leaves -- a node with extra descendants in s does not match). s itself counts.
 *
 * Time Complexity: O(n * m), where n and m are the sizes of s and t
 * Space Complexity: O(h) recursion depth
 */
static bool isSubtree(const Node* s, const Node* t) {
    if (s == nullptr) {
        return false;
    }
    return sameTree(s, t) || isSubtree(s->left, t) || isSubtree(s->right, t);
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
    const Node* s = arena.make(3, arena.make(4, arena.make(1), arena.make(2)), arena.make(5));

    const std::vector<std::string> names = {"exact subtree", "subtree missing a child", "s is a subtree of itself",
                                            "leaf subtree", "absent value", "same values, different structure",
                                            "extra descendants in s", "duplicate values"};
    const std::vector<const Node*> trees = {
        s, s, s, s, s,
        arena.make(1, nullptr, arena.make(2, nullptr, arena.make(3))),
        arena.make(3, arena.make(4, arena.make(1), arena.make(2, arena.make(0), nullptr)), arena.make(5)),
        arena.make(1, arena.make(1, arena.make(1), nullptr), nullptr),
    };
    const std::vector<const Node*> targets = {
        arena.make(4, arena.make(1), arena.make(2)),
        arena.make(4, arena.make(1), nullptr),
        s,
        arena.make(5),
        arena.make(9),
        arena.make(1, nullptr, arena.make(2, arena.make(3), nullptr)),
        arena.make(4, arena.make(1), arena.make(2)),
        arena.make(1, arena.make(1), nullptr),
    };
    const std::vector<bool> expected = {true, false, true, true, false, false, false, true};

    for (size_t i = 0; i < names.size(); ++i) {
        bool result = isSubtree(trees[i], targets[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("{} | Expected: {}, Got: {}", names[i], static_cast<bool>(expected[i]), result));
    }

    return failures > 0 ? 1 : 0;
}
