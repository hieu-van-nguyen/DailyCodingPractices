/*
 * This problem was asked by Yahoo.
 *
 * Recall that a full binary tree is one in which each node is either a leaf
 * node, or has two children. Given a binary tree, convert it to a full one
 * by removing nodes with only one child.
 *
 * For example, given the following tree:
 *
 *          0
 *       /     \
 *     1         2
 *   /            \
 * 3                 4
 *   \             /   \
 *     5          6     7
 *
 * You should convert it to:
 *
 *      0
 *   /     \
 * 5         4
 *         /   \
 *        6     7
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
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

/**
 * Post-order. A node with two children stays, with both subtrees converted. A node with exactly one child is
 * removed: it is replaced by its converted child subtree (which may itself have been replaced). A leaf stays as
 * it is. The tree is edited in place by re-linking, and the root of the converted tree is returned, which is a
 * different node when the original root had a single child (a chain of single children collapses to the leaf
 * at its end). An empty tree stays empty. Removed nodes stay owned by their arena.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) for the recursion
 */
static Node* makeFull(Node* root) {
    if (root == nullptr) {
        return nullptr;
    }
    if (root->left != nullptr && root->right != nullptr) {
        root->left = makeFull(root->left);
        root->right = makeFull(root->right);
        return root;
    }
    if (root->left != nullptr) {
        return makeFull(root->left);
    }
    if (root->right != nullptr) {
        return makeFull(root->right);
    }
    return root;
}

static bool isFull(const Node* root) {
    if (root == nullptr) {
        return true;
    }
    if ((root->left == nullptr) != (root->right == nullptr)) {
        return false;
    }
    return isFull(root->left) && isFull(root->right);
}

static std::string toTuple(const Node* node) {
    return node == nullptr ? "None"
                           : "(" + std::to_string(node->val) + ", " + toTuple(node->left) + ", " + toTuple(node->right) + ")";
}

static void collectKept(const Node* node, std::vector<int32_t>& out) {
    if (node == nullptr) {
        return;
    }
    if ((node->left == nullptr) == (node->right == nullptr)) {
        out.push_back(node->val);
    }
    collectKept(node->left, out);
    collectKept(node->right, out);
}

/** Independent oracle input: values of nodes with 0 or 2 children, in preorder, from the ORIGINAL tree. */
static std::vector<int32_t> preorderOfKeptNodes(const Node* node) {
    std::vector<int32_t> result;
    collectKept(node, result);
    return result;
}

static void collectPreorder(const Node* node, std::vector<int32_t>& out) {
    if (node == nullptr) {
        return;
    }
    out.push_back(node->val);
    collectPreorder(node->left, out);
    collectPreorder(node->right, out);
}

static std::vector<int32_t> preorder(const Node* node) {
    std::vector<int32_t> result;
    collectPreorder(node, result);
    return result;
}

// --- Test Suite ---

/** java.util.Random's exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static int32_t nextLabel = 0;

static Node* randomTree(JavaRandom& rng, Arena& arena, int32_t depth) {
    if (depth == 0 || rng.nextDouble() < 0.25) {
        return nullptr;
    }
    int32_t label = nextLabel++;
    Node* left = randomTree(rng, arena, depth - 1);
    Node* right = randomTree(rng, arena, depth - 1);
    return arena.make(label, left, right);
}

int main() {
    Arena arena;
    Node* tree = arena.make(0, arena.make(1, arena.make(3, nullptr, arena.make(5)), nullptr),
                            arena.make(2, nullptr, arena.make(4, arena.make(6), arena.make(7))));
    std::string result = toTuple(makeFull(tree));
    std::string expected = "(0, (5, None, None), (4, (6, None, None), (7, None, None)))";
    check(1, result == expected, "prompt example | Expected: " + expected + ", Got: " + result);

    check(2, makeFull(nullptr) == nullptr, "empty tree");
    check(3, toTuple(makeFull(arena.make(1))) == "(1, None, None)", "single node stays");

    result = toTuple(makeFull(arena.make(1, arena.make(2, nullptr, arena.make(3)), nullptr)));
    check(4, result == "(3, None, None)",
          "a chain of single children collapses to its leaf, so the root changes | Got: " + result);

    Node* full = arena.make(1, arena.make(2, arena.make(4), arena.make(5)), arena.make(3));
    std::string snapshot = toTuple(full);
    check(5, toTuple(makeFull(full)) == snapshot, "a tree that is already full is unchanged");

    // A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
    tree = arena.make(1, arena.make(2, nullptr, arena.make(3, arena.make(5), arena.make(6))), arena.make(4));
    result = toTuple(makeFull(tree));
    expected = "(1, (3, (5, None, None), (6, None, None)), (4, None, None))";
    check(6, result == expected, "a single-child node deep inside is spliced out | Got: " + result);

    JavaRandom rng(73);
    int bad = 0;
    for (int round = 0; round < 400; ++round) {
        Arena roundArena;
        Node* original = randomTree(rng, roundArena, 6);
        std::vector<int32_t> expectedValues = preorderOfKeptNodes(original);
        Node* converted = makeFull(original);
        if (!isFull(converted) || preorder(converted) != expectedValues) {
            ++bad;
        }
    }
    check(7, bad == 0,
          std::format("400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes "
                      "in their original preorder | Bad: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
