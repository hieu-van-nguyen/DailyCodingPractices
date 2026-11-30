/*
 * This question was asked by BufferBox.
 *
 * Given a binary tree where all nodes are either 0 or 1, prune the tree so
 * that subtrees containing all 0s are removed.
 *
 * For example, given the following tree:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  0   0
 *
 * should be pruned to:
 *
 *    0
 *   / \
 *  1   0
 *     /
 *    1
 *
 * We do not remove the tree at the root or its left child because it still
 * has a 1 as a descendant.
 */

#include <pthread.h>

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <stdexcept>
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
 * Post-order: prune both children first, then a node is removable exactly when it is a 0 and nothing survived
 * beneath it. Returns the (possibly nullptr) new root; a tree that is entirely 0s prunes to nullptr. Mutates the
 * tree in place (removed nodes stay owned by their arena).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion depth
 */
static Node* prune(Node* root) {
    if (root == nullptr) {
        return nullptr;
    }

    root->left = prune(root->left);
    root->right = prune(root->right);

    if (root->val == 0 && root->left == nullptr && root->right == nullptr) {
        return nullptr;
    }
    return root;
}

/** Snapshot string "(val,left,right)" with "-" for a missing child, for easy comparison (Python's nested tuple). */
static std::string toTuple(const Node* node) {
    if (node == nullptr) {
        return "-";
    }
    return "(" + std::to_string(node->val) + "," + toTuple(node->left) + "," + toTuple(node->right) + ")";
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java ran the deep case on a Thread with a 512 MB stack; a pthread with the same stack size does it here.
static void* trampoline(void* arg) {
    (*static_cast<std::function<void()>*>(arg))();
    return nullptr;
}

static void runOnBigStack(std::function<void()> work) {
    pthread_attr_t attr;
    pthread_attr_init(&attr);
    pthread_attr_setstacksize(&attr, static_cast<std::size_t>(1) << 29);
    pthread_t thread;
    if (pthread_create(&thread, &attr, trampoline, &work) != 0) {
        pthread_attr_destroy(&attr);
        throw std::runtime_error("pthread_create failed");
    }
    pthread_join(thread, nullptr);
    pthread_attr_destroy(&attr);
}

int main() {
    //     0
    //    / \
    //   1   0
    //      / \
    //     1   0
    //    / \
    //   0   0
    Arena arena;
    Node* tree = arena.make(0, arena.make(1),
                            arena.make(0, arena.make(1, arena.make(0), arena.make(0)), arena.make(0)));
    std::string expected = "(0,(1,-,-),(0,(1,-,-),-))";
    std::string result = toTuple(prune(tree));
    check(1, result == expected, "prompt example | Expected: " + expected + ", Got: " + result);

    Node* pruned = prune(arena.make(0, arena.make(0), arena.make(0, arena.make(0), nullptr)));
    check(2, pruned == nullptr, "all zeros prunes to nothing | Expected: null, Got: " + toTuple(pruned));

    result = toTuple(prune(arena.make(1, arena.make(1), arena.make(1))));
    check(3, result == "(1,(1,-,-),(1,-,-))", "all ones is untouched | Got: " + result);

    pruned = prune(nullptr);
    check(4, pruned == nullptr, "empty tree | Expected: null, Got: " + toTuple(pruned));

    // A 0 with a deep 1 beneath it must be kept all the way down.
    Node* chain = arena.make(0, arena.make(0, arena.make(0, arena.make(1), nullptr), nullptr), nullptr);
    result = toTuple(prune(chain));
    expected = "(0,(0,(0,(1,-,-),-),-),-)";
    check(5, result == expected, "zeros on the path to a deep 1 are kept | Got: " + result);

    // Only the 0-leaf is removed; the root 1 stays.
    result = toTuple(prune(arena.make(1, arena.make(0), nullptr)));
    check(6, result == "(1,-,-)", "a 1-root loses its 0-leaf | Got: " + result);

    // A single 0 node is itself an all-zero tree.
    check(7, prune(arena.make(0)) == nullptr, "single 0 node prunes to null");

    // Extra: the algorithm is recursive, so a 100000-deep chain is run on a thread with a large stack.
    bool deepOk = false;
    runOnBigStack([&deepOk] {
        Arena deepArena;
        Node* deepAllZero = nullptr;
        Node* deepWithOne = deepArena.make(1);
        for (int i = 0; i < 100'000; ++i) {
            deepAllZero = deepArena.make(0, deepAllZero, nullptr);
            deepWithOne = deepArena.make(0, nullptr, deepWithOne);
        }
        Node* keptRoot = prune(deepWithOne);
        int depth = 0;
        for (const Node* node = keptRoot; node != nullptr; node = node->right) {
            ++depth;
        }
        deepOk = prune(deepAllZero) == nullptr && depth == 100'001;
    });
    check(8, deepOk, "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact");

    return failures > 0 ? 1 : 0;
}
