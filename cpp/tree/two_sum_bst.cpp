/*
 * This problem was asked by Google.
 *
 * Given the root of a binary search tree, and a target K, return two nodes
 * in the tree whose sum equals K.
 *
 * For example, given the following tree and K of 20
 *
 *     10
 *    /   \
 *  5      15
 *        /  \
 *      11    15
 *
 * Return the nodes 5 and 15
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

/** A binary search tree node. Links are non-owning; nodes live in a TreeArena. */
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

/**
 * An in-order traversal of a BST yields its nodes in sorted order, so the problem becomes the classic sorted
 * two-sum: one pointer at the smallest node, one at the largest, move the low pointer up when the sum is too
 * small and the high pointer down when it is too large. The two pointers always refer to different list
 * positions, so the same node is never used twice (while duplicate <em>values</em> in different nodes are
 * fine). The traversal is iterative, so deep trees are fine, and sums are computed as longs.
 *
 * Returns a pair {lowerNode, higherNode}, or std::nullopt if no pair exists.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::optional<std::pair<const Node*, const Node*>> findTwoSum(const Node* root, int64_t k) {
    std::vector<const Node*> ordered;
    std::vector<const Node*> stack;
    const Node* node = root;
    while (!stack.empty() || node != nullptr) {
        while (node != nullptr) {
            stack.push_back(node);
            node = node->left;
        }
        node = stack.back();
        stack.pop_back();
        ordered.push_back(node);
        node = node->right;
    }

    size_t lo = 0;
    size_t hi = ordered.size();  // exclusive upper end; hi - 1 is the last index
    while (hi > 0 && lo < hi - 1) {
        int64_t total = static_cast<int64_t>(ordered[lo]->val) + ordered[hi - 1]->val;
        if (total == k) {
            return std::make_pair(ordered[lo], ordered[hi - 1]);
        }
        if (total < k) {
            ++lo;
        } else {
            --hi;
        }
    }
    return std::nullopt;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string sortedValues(const std::optional<std::pair<const Node*, const Node*>>& pair) {
    if (!pair) {
        return "None";
    }
    int32_t a = std::min(pair->first->val, pair->second->val);
    int32_t b = std::max(pair->first->val, pair->second->val);
    return std::format("[{}, {}]", a, b);
}

int main() {
    TreeArena arena;
    const Node* n5 = arena.make(5);
    const Node* n11 = arena.make(11);
    const Node* n15b = arena.make(15);
    const Node* n15a = arena.make(15, n11, n15b);
    const Node* tree = arena.make(10, n5, n15a);
    // Identity set (pointer comparison), like Collections.newSetFromMap(new IdentityHashMap<>()).
    const std::unordered_set<const Node*> allNodes = {tree, n5, n11, n15a, n15b};

    auto result = findTwoSum(tree, 20);
    std::string values = sortedValues(result);
    bool ok = values == "[5, 15]" && result->first != result->second && allNodes.contains(result->first) &&
              allNodes.contains(result->second);
    check(1, ok, "prompt example, K=20 | Expected: [5, 15], Got: " + values);

    result = findTwoSum(tree, 100);
    check(2, !result.has_value(), "no pair sums to 100 | Expected: None, Got: " + sortedValues(result));

    result = findTwoSum(arena.make(10), 20);
    check(3, !result.has_value(), "a single node can't be used twice | Expected: None, Got: " + sortedValues(result));

    const Node* dup = arena.make(10, arena.make(10), nullptr);
    result = findTwoSum(dup, 20);
    ok = result.has_value() && result->first != result->second && result->first->val + result->second->val == 20;
    check(4, ok, "two distinct nodes with equal values | Expected: a pair summing to 20");

    result = findTwoSum(tree, 21);
    values = sortedValues(result);
    check(5, values == "[10, 11]", "K=21 | Expected: [10, 11], Got: " + values);

    result = findTwoSum(nullptr, 5);
    check(6, !result.has_value(), "empty tree | Expected: None, Got: " + sortedValues(result));

    const Node* extremes = arena.make(std::numeric_limits<int32_t>::max(),
                                      arena.make(std::numeric_limits<int32_t>::max() - 1), nullptr);
    check(7, findTwoSum(extremes, 4'294'967'293LL).has_value() && !findTwoSum(extremes, -2).has_value(),
          "sums beyond the int range are handled as longs");

    return failures > 0 ? 1 : 0;
}
