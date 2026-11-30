/*
 * This problem was asked by Uber.
 *
 * Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.
 *
 * For example, given k = 18 and the following binary tree:
 *
 * ```
 *     8
 *    / \
 *   4   13
 *  / \   \
 * 2   6   19
 * ```
 *
 * Return True since the path 8 -> 4 -> 6 sums to 18
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <iterator>
#include <limits>
#include <memory>
#include <set>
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

struct Frame {
    const Node* node;
    int64_t total;
};

/**
 * Depth-first search carrying the sum of the path so far (iteratively, so a very deep tree cannot overflow the
 * stack). The sum is only tested at a LEAF, a node with no children, because the path must run all the way
 * from the root down to a leaf: for [8, 4] with k = 12, 8 -> 4 is a path to the node 4, but 4 is not a leaf if
 * it has children. Values may be negative, so a partial sum above k proves nothing and nothing is pruned. An
 * empty tree has no paths, so false. Path sums are accumulated in an int64_t.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) for height h
 */
static bool hasPathSum(const Node* root, int64_t k) {
    if (root == nullptr) {
        return false;
    }
    std::vector<Frame> stack;
    stack.push_back(Frame{root, root->val});
    while (!stack.empty()) {
        Frame frame = stack.back();
        stack.pop_back();
        const Node* node = frame.node;
        int64_t total = frame.total;
        if (node->left == nullptr && node->right == nullptr) {
            if (total == k) {
                return true;
            }
            continue;
        }
        if (node->left != nullptr) {
            stack.push_back(Frame{node->left, total + node->left->val});
        }
        if (node->right != nullptr) {
            stack.push_back(Frame{node->right, total + node->right->val});
        }
    }
    return false;
}

/** Independent oracle: recursively list the sum of every root-to-leaf path (for shallow trees). */
static std::vector<int64_t> leafPathSums(const Node* root) {
    std::vector<int64_t> sums;
    if (root == nullptr) {
        return sums;
    }
    if (root->left == nullptr && root->right == nullptr) {
        sums.push_back(root->val);
        return sums;
    }
    for (const Node* child : {root->left, root->right}) {
        for (int64_t s : leafPathSums(child)) {
            sums.push_back(root->val + s);
        }
    }
    return sums;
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

    double nextDouble() { return static_cast<double>(nextLong() >> 11) * 0x1.0p-53; }

private:
    uint64_t state_;
};

static Node* randomTree(Random& rng, Arena& arena, int32_t depth) {
    if (depth == 0 || rng.nextDouble() < 0.2) {
        return nullptr;
    }
    int32_t val = rng.nextInt(15) - 5;
    Node* left = randomTree(rng, arena, depth - 1);
    Node* right = randomTree(rng, arena, depth - 1);
    return arena.make(val, left, right);
}

/** Java's Collection.toString(): [1, 2, 3]. */
template <typename C>
static std::string fmt(const C& values) {
    std::string out = "[";
    bool first = true;
    for (const auto& v : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::format("{}", v);
    }
    return out + "]";
}

int main() {
    Arena arena;
    Node* tree = arena.make(8, arena.make(4, arena.make(2), arena.make(6)), arena.make(13, nullptr, arena.make(19)));
    const int32_t ks[] = {18, 14, 40, 8, 12, 21, 0, 27};
    const bool expected[] = {true, true, true, false, false, false, false, false};
    bool allMatch = true;
    std::string got;
    for (std::size_t i = 0; i < std::size(ks); ++i) {
        bool r = hasPathSum(tree, ks[i]);
        allMatch = allMatch && (r == expected[i]);
        got += std::format("{}={} ", ks[i], r);
    }
    check(1, hasPathSum(tree, 18), std::format("prompt example: 8 -> 4 -> 6 sums to 18 | Got: {}", hasPathSum(tree, 18)));
    std::vector<int64_t> sorted = leafPathSums(tree);
    std::sort(sorted.begin(), sorted.end());
    check(2, allMatch && sorted == std::vector<int64_t>{14, 18, 40},
          "the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: " + got);

    check(3, !hasPathSum(nullptr, 0), "an empty tree has no path");
    check(4, hasPathSum(arena.make(5), 5) && !hasPathSum(arena.make(5), 4), "a single node is a root-to-leaf path");

    tree = arena.make(1, arena.make(-2, arena.make(1), arena.make(3)), arena.make(-3, arena.make(-2), nullptr));
    check(5, hasPathSum(tree, -4) && hasPathSum(tree, 2) && !hasPathSum(tree, -1),
          "negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)");

    Node* lopsided = arena.make(10, arena.make(5), nullptr);
    check(6, hasPathSum(lopsided, 15) && !hasPathSum(lopsided, 10),
          "a node with one child is not a leaf, so 10 alone does not count");

    int testNumber = 6;
    Random rng(194);

    testNumber++;
    int bad = 0;
    std::string firstBad;
    for (int round = 0; round < 1500; ++round) {
        Arena roundArena;
        Node* random = randomTree(rng, roundArena, rng.nextInt(7));
        std::vector<int64_t> all = leafPathSums(random);
        std::set<int64_t> sums(all.begin(), all.end());
        for (int32_t k = -20; k < 40; k += 3) {
            if (hasPathSum(random, k) != sums.contains(k)) {
                if (bad == 0) {
                    firstBad = std::format("k={} sums={}", k, fmt(sums));
                }
                ++bad;
            }
        }
    }
    check(testNumber, bad == 0,
          std::format("1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: {} {}", bad,
                      firstBad));

    testNumber++;
    int n = 100'000;
    Node* root = arena.make(1);
    Node* node = root;
    for (int i = 0; i < n - 1; ++i) {
        node->left = arena.make(1);
        node = node->left;
    }
    check(testNumber, hasPathSum(root, n) && !hasPathSum(root, n - 1),
          std::format("a chain {} nodes deep (no recursion limit)", n));

    // Extra: sums beyond the int range are handled exactly.
    testNumber++;
    constexpr int32_t kIntMax = std::numeric_limits<int32_t>::max();
    Node* big = arena.make(kIntMax, arena.make(kIntMax), nullptr);
    check(testNumber, hasPathSum(big, 2LL * kIntMax) && !hasPathSum(big, -2),
          "path sums beyond the int range do not wrap around");

    return failures > 0 ? 1 : 0;
}
