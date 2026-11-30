/*
 * This problem was asked by PayPal.
 *
 * Given a binary tree, determine whether or not it is height-balanced. A
 * height-balanced binary tree can be defined as one in which the heights of
 * the two subtrees of any node never differ by more than one.
 */

#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <format>
#include <iostream>
#include <memory>
#include <set>
#include <string>
#include <unordered_map>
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

struct Frame {
    const Node* node;
    bool childrenDone;
};

static int32_t heightOf(const std::unordered_map<const Node*, int32_t>& heights, const Node* child) {
    return child != nullptr ? heights.at(child) : 0;
}

/**
 * One post-order pass that computes every node's height from its children's heights and checks the balance
 * rule on the way, instead of recomputing heights at every node (which would cost O(n^2) on a long chain).
 * The first node whose subtrees differ in height by more than one ends the search with false. The traversal
 * uses an explicit stack, so a very deep tree cannot overflow the call stack. An empty tree (nullptr) has
 * height 0 and is balanced.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static bool isBalanced(const Node* root) {
    std::unordered_map<const Node*, int32_t> heights;   // node -> height, filled children-first
    std::vector<Frame> stack;
    stack.push_back({root, false});
    while (!stack.empty()) {
        Frame frame = stack.back();
        stack.pop_back();
        const Node* node = frame.node;
        if (node == nullptr) {
            continue;
        }
        if (!frame.childrenDone) {
            stack.push_back({node, true});
            stack.push_back({node->right, false});
            stack.push_back({node->left, false});
        } else {
            int32_t left = heightOf(heights, node->left);
            int32_t right = heightOf(heights, node->right);
            if (std::abs(left - right) > 1) {
                return false;
            }
            heights[node] = 1 + std::max(left, right);
        }
    }
    return true;
}

static int32_t height(const Node* n) {
    return n == nullptr ? 0 : 1 + std::max(height(n->left), height(n->right));
}

/** Independent oracle: the textbook recursion that recomputes heights at every node. */
static bool isBalancedNaive(const Node* node) {
    if (node == nullptr) {
        return true;
    }
    return std::abs(height(node->left) - height(node->right)) <= 1
        && isBalancedNaive(node->left) && isBalancedNaive(node->right);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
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

static Node* randomTree(JavaRandom& rng, int depth, Arena& arena) {
    if (depth == 0 || rng.nextDouble() < 0.2) {
        return nullptr;
    }
    Node* left = randomTree(rng, depth - 1, arena);
    Node* right = randomTree(rng, depth - 1, arena);
    return arena.make(0, left, right);
}

int main() {
    Arena arena;
    check(1, isBalanced(nullptr), "empty tree | Expected: true");
    check(2, isBalanced(arena.make(1)), "single node | Expected: true");
    check(3, isBalanced(arena.make(1, arena.make(2), nullptr)),
          "a child on one side only: heights 1 and 0 | Expected: true");
    check(4, !isBalanced(arena.make(1, arena.make(2, arena.make(3), nullptr), nullptr)),
          "a chain of three: heights 2 and 0 | Expected: false");
    check(5, isBalanced(arena.make(1, arena.make(2, arena.make(4), arena.make(5)),
                                   arena.make(3, arena.make(6), arena.make(7)))),
          "perfect tree | Expected: true");

    // The root's two subtrees both have height 3, but the left one is itself unbalanced:
    // node 2 has a chain of height 2 on the left and nothing on the right.
    Node* unbalancedInside = arena.make(1, arena.make(2, arena.make(4, arena.make(8), nullptr), nullptr),
                                        arena.make(3, arena.make(5, arena.make(9), nullptr), arena.make(6)));
    check(6, !isBalanced(unbalancedInside), "balanced at the root but not deeper down | Expected: false");

    Node* chain = nullptr;
    for (int32_t i = 0; i < 5000; ++i) {
        chain = arena.make(i, chain, nullptr);
    }
    check(7, !isBalanced(chain), "a 5000-deep chain is handled without recursion | Expected: false");

    JavaRandom rng(66);
    int bad = 0;
    std::set<bool> outcomes;
    for (int round = 0; round < 400; ++round) {
        Arena roundArena;
        Node* tree = randomTree(rng, 5, roundArena);
        bool result = isBalanced(tree);
        outcomes.insert(result);
        if (result != isBalancedNaive(tree)) {
            ++bad;
        }
    }
    check(8, bad == 0 && outcomes.size() == 2,
          std::format("400 seeded random trees match the naive recursion (both outcomes occur) | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
