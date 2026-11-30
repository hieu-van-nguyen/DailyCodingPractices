/*
 * This problem was asked by Etsy.
 *
 * Given a sorted array, convert it into a height-balanced binary search tree.
 */

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** A binary tree node. */
struct TreeNode {
    const int32_t val;
    const TreeNode* const left;
    const TreeNode* const right;

    explicit TreeNode(int32_t v, const TreeNode* l = nullptr, const TreeNode* r = nullptr)
        : val(v), left(l), right(r) {}
};

/** A tree together with the nodes it owns (deque: stable addresses, also across moves). */
struct Bst {
    std::deque<TreeNode> nodes;
    const TreeNode* root = nullptr;
};

static const TreeNode* build(Bst& tree, const std::vector<int32_t>& values, int32_t low, int32_t high) {
    if (low > high) {
        return nullptr;
    }
    // Java's (low + high) >>> 1: shift on the unsigned type so the sum cannot overflow.
    int32_t mid = static_cast<int32_t>((static_cast<uint32_t>(low) + static_cast<uint32_t>(high)) >> 1);
    const TreeNode* left = build(tree, values, low, mid - 1);
    const TreeNode* right = build(tree, values, mid + 1, high);
    tree.nodes.emplace_back(values[static_cast<std::size_t>(mid)], left, right);
    return &tree.nodes.back();
}

/**
 * Make the middle element the root: everything before it is not larger and goes into the left subtree,
 * everything after it is not smaller and goes into the right subtree, and the two halves differ in size by at
 * most one. Doing the same recursively keeps every node's two subtrees within one level of each other, so the
 * tree is height-balanced (and, in fact, as short as a tree of that size can be: the bit length of n levels,
 * i.e. std::bit_width(n)). For an even count, the lower of the two middle elements is the
 * root.
 *
 * The recursion works on index ranges, so no sub-arrays are copied, and its depth is only about log2(n).
 * Throws std::invalid_argument if the array is not sorted (non-decreasing; equal values are
 * allowed). An empty array gives a null root. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(log n) of recursion, plus the O(n) tree
 */
static Bst sortedArrayToBst(const std::vector<int32_t>& values) {
    for (std::size_t i = 0; i + 1 < values.size(); ++i) {
        if (values[i] > values[i + 1]) {
            throw std::invalid_argument("input must be sorted");
        }
    }
    Bst tree;
    tree.root = build(tree, values, 0, static_cast<int32_t>(values.size()) - 1);
    return tree;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString(): [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static void inOrder(const TreeNode* node, std::vector<int32_t>& out) {
    if (node == nullptr) {
        return;
    }
    inOrder(node->left, out);
    out.push_back(node->val);
    inOrder(node->right, out);
}

static std::vector<int32_t> inOrder(const TreeNode* node) {
    std::vector<int32_t> out;
    inOrder(node, out);
    return out;
}

static int32_t height(const TreeNode* node) {
    return node == nullptr ? 0 : 1 + std::max(height(node->left), height(node->right));
}

static bool isBalanced(const TreeNode* node) {
    return node == nullptr ||
           (std::abs(height(node->left) - height(node->right)) <= 1 && isBalanced(node->left) &&
            isBalanced(node->right));
}

static bool isBst(const TreeNode* node, int64_t low, int64_t high) {
    return node == nullptr ||
           (low <= node->val && node->val <= high && isBst(node->left, low, node->val) &&
            isBst(node->right, node->val, high));
}

static bool isBst(const TreeNode* node) {
    return isBst(node, std::numeric_limits<int64_t>::min(), std::numeric_limits<int64_t>::max());
}

static std::string shape(const TreeNode* node) {
    return node == nullptr ? "None"
                           : "(" + std::to_string(node->val) + ", " + shape(node->left) + ", " + shape(node->right) +
                                 ")";
}

int main() {
    using Ints = std::vector<int32_t>;

    check(1, sortedArrayToBst(Ints{}).root == nullptr, "empty array gives no tree");
    check(2, shape(sortedArrayToBst(Ints{7}).root) == "(7, None, None)", "one element");

    std::string result = shape(sortedArrayToBst(Ints{1, 2, 3}).root);
    check(3, result == "(2, (1, None, None), (3, None, None))", "three elements: the middle is the root | Got: " + result);

    result = shape(sortedArrayToBst(Ints{1, 2, 3, 4}).root);
    check(4, result == "(2, (1, None, None), (3, None, (4, None, None)))",
          "four elements: the lower middle is the root | Got: " + result);

    result = shape(sortedArrayToBst(Ints{1, 2, 3, 4, 5, 6, 7}).root);
    std::string expected = "(4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))";
    check(5, result == expected, "seven elements make a perfect tree | Got: " + result);

    Ints bad;
    for (int32_t n = 0; n < 200; ++n) {
        Ints values;
        for (int32_t i = 0; i < n; ++i) {
            values.push_back(i);
        }
        Bst tree = sortedArrayToBst(values);
        int32_t bitLength = std::bit_width(static_cast<uint32_t>(n));   // 32 - numberOfLeadingZeros(n)
        if (!(inOrder(tree.root) == values && isBst(tree.root) && isBalanced(tree.root) &&
              height(tree.root) == bitLength)) {
            bad.push_back(n);
        }
    }
    check(6, bad.empty(),
          "sizes 0-199: in-order equals the input, valid BST, height-balanced, and the minimum possible height | Bad: " +
              fmt(Ints(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(5, bad.size())))));

    Ints dupes = {1, 1, 2, 2, 2, 3, 3};
    Bst tree = sortedArrayToBst(dupes);
    check(7, inOrder(tree.root) == dupes && isBst(tree.root) && isBalanced(tree.root),
          "duplicates are kept and the tree stays balanced");

    tree = sortedArrayToBst(Ints{-9, -3, 0, 5, 9});
    check(8, shape(tree.root) == "(0, (-9, None, (-3, None, None)), (5, None, (9, None, None)))" && isBalanced(tree.root),
          "negative numbers | Got: " + shape(tree.root));

    std::vector<std::string> errors;
    const std::vector<Ints> badInputs = {{2, 1}, {1, 3, 2}, {5, 4, 3}};
    for (const Ints& badInput : badInputs) {
        try {
            sortedArrayToBst(badInput);
            errors.push_back(fmt(badInput));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    std::string accepted = "[";
    for (std::size_t i = 0; i < errors.size(); ++i) {
        accepted += (i > 0 ? ", " : "") + errors[i];
    }
    accepted += "]";
    check(9, errors.empty(), "unsorted input raises IllegalArgumentException | Accepted: " + accepted);

    Ints big;
    for (int32_t i = 0; i < 100'000; ++i) {
        big.push_back(i);
    }
    tree = sortedArrayToBst(big);
    check(10, height(tree.root) == 17 && inOrder(tree.root) == big, "100000 elements: height 17 = ceil(log2(100001))");

    Ints original = {1, 2, 3, 4};
    sortedArrayToBst(original);
    check(11, original == Ints{1, 2, 3, 4}, "the input is not modified");

    Ints extremes = {std::numeric_limits<int32_t>::min(), -1, 0, std::numeric_limits<int32_t>::max()};
    tree = sortedArrayToBst(extremes);
    check(12, inOrder(tree.root) == extremes && isBst(tree.root) && isBalanced(tree.root),
          "extreme int values (no overflow in comparisons or the midpoint)");

    return failures > 0 ? 1 : 0;
}
