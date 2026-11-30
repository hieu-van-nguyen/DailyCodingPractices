/*
 * This problem was asked by Morgan Stanley.
 *
 * In Ancient Greece, it was common to write text with the first line going
 * left to right, the second line going right to left, and continuing to go
 * back and forth. This style was called "boustrophedon".
 *
 * Given a binary tree, write an algorithm to print the nodes in
 * boustrophedon order.
 *
 * For example, given the following tree:
 *
 *        1
 *     /     \
 *   2         3
 *  / \       / \
 * 4   5     6   7
 *
 * You should return [1, 3, 2, 4, 5, 6, 7]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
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
 * Level-order traversal in which every second level is read backwards. Process one whole level at a time
 * from a queue, collecting its values left to right; reverse that level's list when the level number is odd
 * (the first level, number 0, goes left to right; the next goes right to left; and so on). The levels are
 * concatenated into one list. An empty tree gives an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w) for the widest level w, plus the output
 */
static std::vector<int32_t> boustrophedon(const Node* root) {
    std::vector<int32_t> order;
    if (root == nullptr) {
        return order;
    }

    std::deque<const Node*> queue;
    queue.push_back(root);
    int level = 0;
    while (!queue.empty()) {
        std::vector<int32_t> values;
        for (std::size_t count = queue.size(); count > 0; --count) {
            const Node* node = queue.front();
            queue.pop_front();
            values.push_back(node->val);
            if (node->left != nullptr) {
                queue.push_back(node->left);
            }
            if (node->right != nullptr) {
                queue.push_back(node->right);
            }
        }
        if (level % 2 == 1) {
            std::reverse(values.begin(), values.end());
        }
        order.insert(order.end(), values.begin(), values.end());
        ++level;
    }
    return order;
}

static void walk(const Node* node, int32_t depth, std::map<int32_t, std::vector<int32_t>>& levels) {
    if (node == nullptr) {
        return;
    }
    levels[depth].push_back(node->val);
    walk(node->left, depth + 1, levels);
    walk(node->right, depth + 1, levels);
}

/** Independent oracle: a depth-first walk groups values by depth; odd depths are reversed. */
static std::vector<int32_t> boustrophedonByDepth(const Node* root) {
    std::map<int32_t, std::vector<int32_t>> levels;
    walk(root, 0, levels);
    std::vector<int32_t> result;
    for (const auto& [depth, entryValues] : levels) {
        std::vector<int32_t> values = entryValues;
        if (depth % 2 == 1) {
            std::reverse(values.begin(), values.end());
        }
        result.insert(result.end(), values.begin(), values.end());
    }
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

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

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
    Node* tree = arena.make(1, arena.make(2, arena.make(4), arena.make(5)), arena.make(3, arena.make(6), arena.make(7)));
    std::vector<int32_t> result = boustrophedon(tree);
    check(1, result == std::vector<int32_t>{1, 3, 2, 4, 5, 6, 7},
          "prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: " + fmt(result));

    check(2, boustrophedon(nullptr).empty(), "empty tree");
    check(3, boustrophedon(arena.make(9)) == std::vector<int32_t>{9}, "single node");

    // Four levels: level 3 is odd, so it is reversed again.
    Node* perfect = arena.make(
        1,
        arena.make(2, arena.make(4, arena.make(8), arena.make(9)), arena.make(5, arena.make(10), arena.make(11))),
        arena.make(3, arena.make(6, arena.make(12), arena.make(13)), arena.make(7, arena.make(14), arena.make(15))));
    result = boustrophedon(perfect);
    std::vector<int32_t> expected{1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8};
    check(4, result == expected,
          "four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: " + fmt(result));

    Node* leftChain = arena.make(1, arena.make(2, arena.make(3, arena.make(4), nullptr), nullptr), nullptr);
    Node* rightChain = arena.make(1, nullptr, arena.make(2, nullptr, arena.make(3)));
    bool ok = boustrophedon(leftChain) == std::vector<int32_t>{1, 2, 3, 4} &&
              boustrophedon(rightChain) == std::vector<int32_t>{1, 2, 3};
    check(5, ok, "chains have one node per level, so the order is unchanged");

    Node* uneven = arena.make(1, arena.make(2, nullptr, arena.make(5)), arena.make(3, arena.make(6), nullptr));
    result = boustrophedon(uneven);
    check(6, result == std::vector<int32_t>{1, 3, 2, 5, 6},
          "missing children are skipped, levels stay aligned | Got: " + fmt(result));

    JavaRandom rng(77);
    int bad = 0;
    for (int round = 0; round < 400; ++round) {
        Arena roundArena;
        Node* t = randomTree(rng, roundArena, 6);
        if (boustrophedon(t) != boustrophedonByDepth(t)) {
            ++bad;
        }
    }
    check(7, bad == 0, std::format("400 seeded random trees match the depth-grouped oracle | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
