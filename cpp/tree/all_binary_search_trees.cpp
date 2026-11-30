/*
 * This problem was asked by Amazon.
 *
 * Given an integer N, construct all possible binary search trees with N
 * nodes.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

struct TreeNode {
    int32_t val;
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int32_t v, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

/**
 * Owning result: every node lives in `arena` (a deque, so addresses are stable, also across moves) and the
 * raw `TreeNode*` links of every tree point into it. A null root is the empty tree.
 */
struct BstForest {
    std::deque<TreeNode> arena;
    std::vector<TreeNode*> roots;
};

static TreeNode* cloneInto(std::deque<TreeNode>& arena, const TreeNode* node) {
    if (node == nullptr) {
        return nullptr;
    }
    TreeNode* left = cloneInto(arena, node->left);
    TreeNode* right = cloneInto(arena, node->right);
    arena.emplace_back(node->val, left, right);
    return &arena.back();
}

static std::vector<TreeNode*> build(std::deque<TreeNode>& arena, int32_t low, int32_t high) {
    std::vector<TreeNode*> trees;
    if (low > high) {
        trees.push_back(nullptr);
        return trees;
    }
    for (int32_t root = low; root <= high; ++root) {
        std::vector<TreeNode*> lefts = build(arena, low, root - 1);
        std::vector<TreeNode*> rights = build(arena, root + 1, high);        // each side is built once per root
        for (TreeNode* left : lefts) {
            for (TreeNode* right : rights) {
                TreeNode* l = cloneInto(arena, left);
                TreeNode* r = cloneInto(arena, right);
                arena.emplace_back(root, l, r);
                trees.push_back(&arena.back());
            }
        }
    }
    return trees;
}

/**
 * Uses the keys 1..N. Each key in turn is the root; every key below it must go in the left subtree and every
 * key above it in the right one, and those two ranges are independent. So the trees over a range
 * [low, high] are every (left tree over [low, root-1], right tree over [root+1, high]) pairing, for every
 * root. The empty range has exactly one tree: nullptr.
 *
 * Each returned tree is a separate, fully independent structure: no node object is shared with another
 * tree (the subtree lists are cloned when they are paired up), so changing one tree never changes another.
 * The intermediate construction nodes live in a scratch arena that is discarded; the returned forest only
 * owns the nodes of the final trees (cloned once more into its own arena).
 *
 * N = 0 returns a list holding a single nullptr: there is exactly one tree with no nodes, the empty tree.
 * The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42, ...; the output itself is that many trees of N
 * nodes each. Throws std::invalid_argument for negative N.
 *
 * Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are smaller
 * than the final list, and cloning costs O(N) per tree)
 * Space Complexity: O(N * C(N)) for the output
 */
static BstForest allBinarySearchTrees(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("N must not be negative");
    }
    std::deque<TreeNode> scratch;
    std::vector<TreeNode*> built = build(scratch, 1, n);
    BstForest forest;
    for (const TreeNode* root : built) {
        forest.roots.push_back(cloneInto(forest.arena, root));
    }
    return forest;
}

/** Independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0). Exact in an int64_t up to n = 35. */
static int64_t catalan(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    std::vector<int64_t> counts(static_cast<std::size_t>(n) + 1, 0);
    counts[0] = 1;
    for (std::size_t size = 1; size <= static_cast<std::size_t>(n); ++size) {
        int64_t total = 0;
        for (std::size_t i = 0; i < size; ++i) {
            int64_t product = 0;
            if (__builtin_mul_overflow(counts[i], counts[size - 1 - i], &product) ||
                __builtin_add_overflow(total, product, &total)) {
                throw std::overflow_error("long overflow");
            }
        }
        counts[size] = total;
    }
    return counts[static_cast<std::size_t>(n)];
}

/** A string that identifies the tree's exact shape and keys. */
static std::string serialize(const TreeNode* node) {
    if (node == nullptr) {
        return "#";
    }
    return "(" + std::to_string(node->val) + " " + serialize(node->left) + " " + serialize(node->right) + ")";
}

static TreeNode* insert(std::deque<TreeNode>& arena, TreeNode* root, int32_t key) {
    if (root == nullptr) {
        arena.emplace_back(key);
        return &arena.back();
    }
    if (key < root->val) {
        root->left = insert(arena, root->left, key);
    } else {
        root->right = insert(arena, root->right, key);
    }
    return root;
}

static void permute(std::vector<int32_t>& keys, std::size_t index, std::set<std::string>& shapes) {
    if (index == keys.size()) {
        std::deque<TreeNode> arena;
        TreeNode* root = nullptr;
        for (int32_t key : keys) {
            root = insert(arena, root, key);
        }
        shapes.insert(serialize(root));
        return;
    }
    for (std::size_t i = index; i < keys.size(); ++i) {
        std::swap(keys[index], keys[i]);
        permute(keys, index + 1, shapes);
        std::swap(keys[index], keys[i]);
    }
}

/** Independent oracle: insert each permutation of 1..N into a plain BST and collect the distinct results. */
static std::set<std::string> shapesByInsertion(int32_t n) {
    std::vector<int32_t> keys;
    for (int32_t i = 0; i < n; ++i) {
        keys.push_back(i + 1);
    }
    std::set<std::string> shapes;
    permute(keys, 0, shapes);
    return shapes;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [a, b, c]
template <class T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    out += "]";
    return out;
}

static void inOrder(const TreeNode* node, std::vector<int32_t>& out) {
    if (node != nullptr) {
        inOrder(node->left, out);
        out.push_back(node->val);
        inOrder(node->right, out);
    }
}

static bool isBst(const TreeNode* node, int64_t low, int64_t high) {
    return node == nullptr || (low < node->val && node->val < high && isBst(node->left, low, node->val) &&
                               isBst(node->right, node->val, high));
}

static void nodeIds(const TreeNode* node, std::vector<const TreeNode*>& out) {
    if (node != nullptr) {
        out.push_back(node);
        nodeIds(node->left, out);
        nodeIds(node->right, out);
    }
}

static std::vector<std::string> sortedSerials(const BstForest& forest) {
    std::vector<std::string> serials;
    for (const TreeNode* t : forest.roots) {
        serials.push_back(serialize(t));
    }
    std::sort(serials.begin(), serials.end());
    return serials;
}

int main() {
    BstForest result = allBinarySearchTrees(0);
    check(1, result.roots.size() == 1 && result.roots[0] == nullptr,
          std::format("N = 0: the single empty tree | Got: [{}]", result.roots.size() == 1 && result.roots[0] == nullptr
                                                                      ? "null"
                                                                      : "non-empty"));

    result = allBinarySearchTrees(1);
    check(2, sortedSerials(result) == std::vector<std::string>{"(1 # #)"}, "N = 1");

    std::vector<std::string> serials = sortedSerials(allBinarySearchTrees(2));
    check(3, serials == std::vector<std::string>{"(1 # (2 # #))", "(2 (1 # #) #)"},
          "N = 2: two trees | Got: " + fmt(serials));

    serials = sortedSerials(allBinarySearchTrees(3));
    std::vector<std::string> expected = {"(1 # (2 # (3 # #)))", "(1 # (3 (2 # #) #))", "(2 (1 # #) (3 # #))",
                                         "(3 (1 # (2 # #)) #)", "(3 (2 (1 # #) #) #)"};
    std::sort(expected.begin(), expected.end());
    check(4, serials == expected, "N = 3: the five trees | Got: " + fmt(serials));

    std::vector<int64_t> counts;
    bool catalanOk = true;
    for (int32_t n = 0; n < 10; ++n) {
        counts.push_back(static_cast<int64_t>(allBinarySearchTrees(n).roots.size()));
        catalanOk = catalanOk && catalan(n) == counts[static_cast<std::size_t>(n)];
    }
    check(5, counts == std::vector<int64_t>{1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862} && catalanOk,
          "counts are the Catalan numbers 1..4862 for N = 0..9 | Got: " + fmt(counts));

    std::vector<int32_t> bad;
    for (int32_t n = 1; n < 8; ++n) {
        BstForest forest = allBinarySearchTrees(n);
        std::unordered_set<std::string> distinct;
        bool valid = true;
        std::vector<int32_t> wanted;
        for (int32_t i = 1; i <= n; ++i) {
            wanted.push_back(i);
        }
        for (const TreeNode* t : forest.roots) {
            distinct.insert(serialize(t));
            std::vector<int32_t> keys;
            inOrder(t, keys);
            valid = valid && isBst(t, std::numeric_limits<int64_t>::min(), std::numeric_limits<int64_t>::max()) &&
                    keys == wanted;
        }
        if (distinct.size() != forest.roots.size() || !valid) {
            bad.push_back(n);
        }
    }
    check(6, bad.empty(),
          "N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: " + fmt(bad));

    bad.clear();
    for (int32_t n = 1; n < 7; ++n) {
        const std::vector<std::string> sorted = sortedSerials(allBinarySearchTrees(n));
        const std::set<std::string> generated(sorted.begin(), sorted.end());
        if (generated != shapesByInsertion(n)) {
            bad.push_back(n);
        }
    }
    check(7, bad.empty(),
          "N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: " + fmt(bad));

    BstForest trees = allBinarySearchTrees(5);
    std::vector<const TreeNode*> nodes;
    for (const TreeNode* t : trees.roots) {
        nodeIds(t, nodes);
    }
    const std::unordered_set<const TreeNode*> unique(nodes.begin(), nodes.end());      // identity (pointer) set
    check(8, nodes.size() == unique.size() && nodes.size() == 5 * trees.roots.size(),
          "no node object is shared between (or within) trees");

    trees = allBinarySearchTrees(4);
    std::vector<std::string> before;
    for (const TreeNode* t : trees.roots) {
        before.push_back(serialize(t));
    }
    trees.roots[0]->val = 999;
    TreeNode* walker = trees.roots[0];
    while (walker->left != nullptr || walker->right != nullptr) {
        walker = walker->left != nullptr ? walker->left : walker->right;
    }
    walker->val = -1;
    bool othersSame = true;
    for (std::size_t i = 1; i < trees.roots.size(); ++i) {
        othersSame = othersSame && serialize(trees.roots[i]) == before[i];
    }
    check(9, othersSame && serialize(trees.roots[0]) != before[0],
          "editing one tree leaves all the others unchanged");

    bool threw = false;
    try {
        allBinarySearchTrees(-1);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(10, threw, "negative N raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
