/*
 * This problem was asked by Palantir.
 *
 * Typically, an implementation of in-order traversal of a binary tree has
 * O(h) space complexity, where h is the height of the tree. Write a program
 * to compute the in-order traversal of a binary tree using O(1) space
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>

/** Binary tree node; the pointers are mutable because the Morris traversal threads them temporarily. */
template <typename T>
struct Node {
    T val;
    Node* left;
    Node* right;

    explicit Node(T v, Node* l = nullptr, Node* r = nullptr) : val(std::move(v)), left(l), right(r) {}
};

/** Owns every Node created through it (nodes are linked with raw non-owning pointers). */
template <typename T>
class Arena {
public:
    Node<T>* make(T val, Node<T>* left = nullptr, Node<T>* right = nullptr) {
        nodes_.push_back(std::make_unique<Node<T>>(std::move(val), left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<Node<T>>> nodes_;
};

/**
 * Morris traversal. Instead of a stack, temporarily thread the tree: for a node with a left subtree, find the
 * rightmost node of that subtree (its in-order predecessor) and point its empty right pointer back at the node.
 * Reaching the node a second time through that thread shows the left subtree is finished, so visit the node,
 * remove the thread, and move right. A node without a left child is visited immediately.
 *
 * Every thread is removed again before the traversal ends, so the tree is returned exactly as it was (this
 * is why the function collects a vector instead of being an iterator: abandoning an iterator half way would leave
 * threads in the tree).
 *
 * Time Complexity: O(n) (each edge is walked at most about twice)
 * Space Complexity: O(1) extra, apart from the output vector
 */
template <typename T>
static std::vector<T> inorderConstantSpace(Node<T>* root) {
    std::vector<T> values;
    Node<T>* node = root;
    while (node != nullptr) {
        if (node->left == nullptr) {
            values.push_back(node->val);
            node = node->right;
            continue;
        }

        Node<T>* predecessor = node->left;
        while (predecessor->right != nullptr && predecessor->right != node) {
            predecessor = predecessor->right;
        }

        if (predecessor->right == nullptr) {
            predecessor->right = node;          // create the thread, then go left
            node = node->left;
        } else {
            predecessor->right = nullptr;       // left side done: remove the thread
            values.push_back(node->val);
            node = node->right;
        }
    }
    return values;
}

template <typename T>
static void collect(const Node<T>* node, std::vector<T>& out) {
    if (node == nullptr) {
        return;
    }
    collect(node->left, out);
    out.push_back(node->val);
    collect(node->right, out);
}

/** Independent oracle: the ordinary O(h)-space recursion. */
template <typename T>
static std::vector<T> inorderRecursive(const Node<T>* node) {
    std::vector<T> values;
    collect(node, values);
    return values;
}

/** Identity-keyed map: node address -> addresses of its (left, right) children. */
using Snapshot = std::unordered_map<const void*, std::array<const void*, 2>>;

/** Every node's identity with the identities of its children, to prove the tree is unchanged. */
template <typename T>
static Snapshot snapshot(const Node<T>* root) {
    Snapshot state;
    std::vector<const Node<T>*> stack;
    if (root != nullptr) {
        stack.push_back(root);
    }
    while (!stack.empty()) {
        const Node<T>* node = stack.back();
        stack.pop_back();
        state[node] = {node->left, node->right};
        if (node->left != nullptr) {
            stack.push_back(node->left);
        }
        if (node->right != nullptr) {
            stack.push_back(node->right);
        }
    }
    return state;
}

/** True if both snapshots hold the same nodes with the same child identities. */
static bool sameSnapshot(const Snapshot& a, const Snapshot& b) {
    if (a.size() != b.size()) {
        return false;
    }
    for (const auto& [key, children] : a) {
        auto it = b.find(key);
        if (it == b.end() || it->second[0] != children[0] || it->second[1] != children[1]) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list formatting: [1, 2, 3]. */
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

/** java.util.Random: the exact 48-bit LCG, so the seeded streams match Java's. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    double nextDouble() {
        const uint64_t high = static_cast<uint64_t>(next(26)) << 27;
        const uint64_t low = static_cast<uint64_t>(next(27));
        return static_cast<double>(high + low) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int32_t nextLabel = 0;

static Node<int32_t>* randomTree(JavaRandom& rng, int depth, Arena<int32_t>& arena) {
    if (depth == 0 || rng.nextDouble() < 0.25) {
        return nullptr;
    }
    int32_t label = nextLabel++;
    Node<int32_t>* left = randomTree(rng, depth - 1, arena);
    Node<int32_t>* right = randomTree(rng, depth - 1, arena);
    return arena.make(label, left, right);
}

int main() {
    //        4
    //       / \
    //      2   6
    //     / \ / \
    //    1  3 5  7
    Arena<int32_t> arena;
    Node<int32_t>* tree = arena.make(4, arena.make(2, arena.make(1), arena.make(3)),
                                     arena.make(6, arena.make(5), arena.make(7)));
    std::vector<int32_t> result = inorderConstantSpace(tree);
    check(1, result == std::vector<int32_t>{1, 2, 3, 4, 5, 6, 7}, "balanced tree | Got: " + fmt(result));

    check(2, inorderConstantSpace<int32_t>(nullptr).empty(), "empty tree");
    check(3, inorderConstantSpace(arena.make(9)) == std::vector<int32_t>{9}, "single node");

    Snapshot before = snapshot(tree);
    inorderConstantSpace(tree);
    check(4, sameSnapshot(snapshot(tree), before), "the tree's pointers are exactly as before (all threads removed)");

    // Not a BST: in-order is simply left, node, right.
    Arena<std::string> strings;
    Node<std::string>* odd = strings.make("root", strings.make("L", nullptr, strings.make("LR")),
                                          strings.make("R", strings.make("RL"), nullptr));
    std::vector<std::string> oddResult = inorderConstantSpace(odd);
    check(5, oddResult == std::vector<std::string>{"L", "LR", "root", "RL", "R"},
          "arbitrary values, not a search tree | Got: " + fmt(oddResult));

    Arena<int32_t> chainArena;
    Node<int32_t>* chain = nullptr;
    for (int32_t value = 0; value < 100000; ++value) {
        chain = chainArena.make(value, chain, nullptr);           // a left-leaning chain 100000 deep
    }
    std::vector<int32_t> chainResult = inorderConstantSpace(chain);
    bool ok = chainResult.size() == 100000;
    for (std::size_t i = 0; ok && i < chainResult.size(); ++i) {
        ok = chainResult[i] == static_cast<int32_t>(i);
    }
    check(6, ok, "100000-deep chain, which would overflow a recursive traversal");

    JavaRandom rng(43);
    int bad = 0;
    for (int round = 0; round < 300; ++round) {
        Arena<int32_t> roundArena;
        Node<int32_t>* root = randomTree(rng, 6, roundArena);
        Snapshot state = snapshot(root);
        if (inorderConstantSpace(root) != inorderRecursive(root) || !sameSnapshot(snapshot(root), state)) {
            ++bad;
        }
    }
    check(7, bad == 0, std::format("300 seeded random trees: same order as the recursion, structure untouched | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
