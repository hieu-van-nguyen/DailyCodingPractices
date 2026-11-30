/*
 * This problem was asked by Dropbox.
 *
 * Given the root to a binary search tree, find the second largest node in
 * the tree.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <unordered_set>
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
 * The largest node is found by walking right until there are no more right children. The second largest is
 * then either that node's parent (if the largest node has no left subtree, since then its parent is the next
 * value down) or the maximum of the largest node's left subtree (if it has one, since everything in that
 * subtree is smaller than the largest but the subtree's own max is the next-highest overall).
 *
 * Returns std::nullopt when the tree has fewer than two nodes.
 *
 * Time Complexity: O(h), where h is the tree height
 * Space Complexity: O(1)
 */
static std::optional<int32_t> secondLargest(const Node* root) {
    if (root == nullptr || (root->left == nullptr && root->right == nullptr)) {
        return std::nullopt;  // fewer than two nodes in the tree
    }

    const Node* node = root;
    const Node* parent = nullptr;
    while (node->right != nullptr) {
        parent = node;
        node = node->right;
    }

    if (node->left != nullptr) {
        node = node->left;
        while (node->right != nullptr) {
            node = node->right;
        }
        return node->val;
    }

    return parent->val;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Deterministic splitmix64 generator standing in for java.util.Random (the numeric stream differs from Java). */
class Random {
public:
    explicit Random(uint64_t seed) : state_(seed) {}

    uint64_t nextLong() {
        state_ += 0x9E3779B97F4A7C15ULL;
        uint64_t z = state_;
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }

    /** Uniform in [0, bound) via rejection sampling. */
    int32_t nextInt(int32_t bound) {
        const uint64_t b = static_cast<uint64_t>(bound);
        const uint64_t threshold = (UINT64_MAX - b + 1) % b;
        uint64_t r = nextLong();
        while (r < threshold) {
            r = nextLong();
        }
        return static_cast<int32_t>(r % b);
    }

private:
    uint64_t state_;
};

/** Java's Integer toString with null for an absent value. */
static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::format("{}", *value) : "null";
}

static Node* insert(Arena& arena, Node* root, int32_t val) {
    if (root == nullptr) {
        return arena.make(val);
    }
    Node* node = root;
    while (true) {
        if (val < node->val) {
            if (node->left == nullptr) {
                node->left = arena.make(val);
                break;
            }
            node = node->left;
        } else {
            if (node->right == nullptr) {
                node->right = arena.make(val);
                break;
            }
            node = node->right;
        }
    }
    return root;
}

static std::vector<int32_t> randomValues(Random& rng) {
    int32_t n = rng.nextInt(12);
    std::vector<int32_t> values;
    for (int32_t i = 0; i < n; ++i) {
        values.push_back(rng.nextInt(40) - 20);
    }
    return values;
}

int main() {
    Arena arena;

    //        5
    //       / \
    //      3   8
    //     / \   \
    //    2   4   9
    Node* root = arena.make(5, arena.make(3, arena.make(2), arena.make(4)), arena.make(8, nullptr, arena.make(9)));

    //     5
    //      \
    //       8
    //      /
    //     6
    Node* rightHeavyWithLeftChild = arena.make(5, nullptr, arena.make(8, arena.make(6), nullptr));

    const std::vector<const Node*> trees = {
        root,                                        // largest is 9, its parent is 8
        rightHeavyWithLeftChild,                     // largest is 8, its left subtree max is 6
        arena.make(1, arena.make(0), nullptr),       // simple 2-node tree
        arena.make(1),                               // single node, no second largest
        nullptr,                                     // empty tree
    };
    const std::vector<std::optional<int32_t>> expected = {8, 6, 0, std::nullopt, std::nullopt};

    int number = 0;
    for (std::size_t i = 0; i < trees.size(); ++i) {
        ++number;
        std::optional<int32_t> result = secondLargest(trees[i]);
        bool ok = result == expected[i];
        check(number, ok, "Expected: " + fmt(expected[i]) + ", Got: " + fmt(result));
    }

    // Extra: seeded random BSTs (distinct values) against the sorted list.
    ++number;
    Random rng(77);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        // De-duplicate keeping insertion order (Java's LinkedHashSet).
        std::vector<int32_t> values;
        std::unordered_set<int32_t> seen;
        for (int32_t v : randomValues(rng)) {
            if (seen.insert(v).second) {
                values.push_back(v);
            }
        }
        Arena roundArena;
        Node* tree = nullptr;
        for (int32_t v : values) {
            tree = insert(roundArena, tree, v);
        }
        std::sort(values.begin(), values.end());
        std::optional<int32_t> want;
        if (values.size() >= 2) {
            want = values[values.size() - 2];
        }
        std::optional<int32_t> got = secondLargest(tree);
        if (want != got) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("500 seeded random BSTs match the second-largest of the sorted values | Bad: {}", bad));

    // Extra: a 100000-deep right chain (iterative, no recursion).
    ++number;
    Node* chain = arena.make(0);
    Node* tail = chain;
    for (int32_t i = 1; i < 100'000; ++i) {
        tail->right = arena.make(i);
        tail = tail->right;
    }
    std::optional<int32_t> chainResult = secondLargest(chain);
    check(number, chainResult.has_value() && *chainResult == 99'998,
          "100000-deep right chain | Got: " + fmt(chainResult));

    return failures > 0 ? 1 : 0;
}
