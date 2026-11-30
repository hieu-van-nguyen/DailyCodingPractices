/*
 * This problem was asked by Apple.
 *
 * Given the root of a binary tree, find the most frequent subtree sum. The
 * subtree sum of a node is the sum of all values under a node, including
 * the node itself.
 *
 * For example, given the following tree:
 *
 *   5
 *  / \
 * 2  -5
 *
 * Return 2 as it occurs twice: once as the left leaf, and once as the sum
 * of 2 + 5 - 5
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <map>
#include <memory>
#include <optional>
#include <stdexcept>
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

/**
 * One post-order pass: a node's subtree sum is its value plus its children's subtree sums, so each sum is
 * computed once from already-known child results and tallied in a map (sum -> count). Iterative, so a deeply
 * skewed tree can't overflow the stack. Sums are int64_t (no overflow for any tree that fits in memory).
 * (std::map keeps the tallies ordered by sum, so printing is deterministic.)
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::map<int64_t, int32_t> subtreeSumCounts(const Node* root) {
    std::map<int64_t, int32_t> counts;
    if (root == nullptr) {
        return counts;
    }

    std::unordered_map<const Node*, int64_t> sums;    // node -> its subtree sum
    std::vector<Frame> stack;
    stack.push_back(Frame{root, false});
    while (!stack.empty()) {
        Frame frame = stack.back();
        stack.pop_back();
        const Node* node = frame.node;
        if (!frame.childrenDone) {
            stack.push_back(Frame{node, true});
            for (const Node* child : {node->left, node->right}) {
                if (child != nullptr) {
                    stack.push_back(Frame{child, false});
                }
            }
        } else {
            int64_t total = node->val;
            for (const Node* child : {node->left, node->right}) {
                if (child != nullptr) {
                    auto it = sums.find(child);
                    total += it->second;
                    sums.erase(it);
                }
            }
            sums[node] = total;
            counts[total] += 1;
        }
    }
    return counts;
}

/** All subtree sums tied for the highest frequency, sorted ascending (empty list for an empty tree). */
static std::vector<int64_t> mostFrequentSubtreeSums(const Node* root) {
    std::map<int64_t, int32_t> counts = subtreeSumCounts(root);
    std::vector<int64_t> best;
    if (counts.empty()) {
        return best;
    }
    int32_t top = 0;
    for (const auto& entry : counts) {
        top = std::max(top, entry.second);
    }
    for (const auto& entry : counts) {
        if (entry.second == top) {
            best.push_back(entry.first);
        }
    }
    std::sort(best.begin(), best.end());
    return best;
}

/**
 * The most frequent subtree sum; if several sums tie, the smallest is returned (use
 * mostFrequentSubtreeSums for all of them). std::nullopt (Java null) for an empty tree.
 */
static std::optional<int64_t> mostFrequentSubtreeSum(const Node* root) {
    std::vector<int64_t> best = mostFrequentSubtreeSums(root);
    if (best.empty()) {
        return std::nullopt;
    }
    return best.front();
}

static std::vector<int32_t> valuesUnder(const Node* node) {
    std::vector<int32_t> values;
    if (node == nullptr) {
        return values;
    }
    values.push_back(node->val);
    for (int32_t v : valuesUnder(node->left)) {
        values.push_back(v);
    }
    for (int32_t v : valuesUnder(node->right)) {
        values.push_back(v);
    }
    return values;
}

static std::vector<const Node*> nodesOf(const Node* node) {
    std::vector<const Node*> nodes;
    if (node == nullptr) {
        return nodes;
    }
    nodes.push_back(node);
    for (const Node* n : nodesOf(node->left)) {
        nodes.push_back(n);
    }
    for (const Node* n : nodesOf(node->right)) {
        nodes.push_back(n);
    }
    return nodes;
}

/** Independent oracle: for every node, re-walk its whole subtree (O(n^2)). Recursive, so for shallow trees. */
static std::map<int64_t, int32_t> subtreeSumCountsBruteForce(const Node* root) {
    std::map<int64_t, int32_t> counts;
    for (const Node* node : nodesOf(root)) {
        int64_t total = 0;
        for (int32_t v : valuesUnder(node)) {
            total += v;
        }
        counts[total] += 1;
    }
    return counts;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Map.toString(): {2=2, -5=1} (here in ascending key order). */
static std::string fmt(const std::map<int64_t, int32_t>& counts) {
    std::string out = "{";
    bool first = true;
    for (const auto& entry : counts) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::format("{}={}", entry.first, entry.second);
    }
    return out + "}";
}

/** Java's List.toString(): [2, 3, 6]. */
static std::string fmt(const std::vector<int64_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

/** Java's Long toString with null for an empty optional. */
static std::string str(const std::optional<int64_t>& value) {
    return value.has_value() ? std::to_string(*value) : std::string("null");
}

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {    // power of two
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        int32_t u = r;
        for (;;) {
            r = u % bound;
            if (static_cast<int64_t>(u) - r + m <= INT32_MAX) {    // Java: u - r + m < 0 means int overflow
                return r;
            }
            u = next(31);
        }
    }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static Node* randomTree(Random& rng, Arena& arena, int32_t depth) {
    if (depth == 0 || rng.nextDouble() < 0.25) {
        return nullptr;
    }
    int32_t val = rng.nextInt(7) - 3;
    Node* left = randomTree(rng, arena, depth - 1);
    Node* right = randomTree(rng, arena, depth - 1);
    return arena.make(val, left, right);
}

int main() {
    Arena arena;

    Node* tree = arena.make(5, arena.make(2), arena.make(-5));
    std::optional<int64_t> result = mostFrequentSubtreeSum(tree);
    check(1, result.has_value() && *result == 2, "prompt example | Expected: 2, Got: " + str(result));

    std::map<int64_t, int32_t> counts = subtreeSumCounts(tree);
    std::map<int64_t, int32_t> expectedCounts;
    expectedCounts[2] = 2;
    expectedCounts[-5] = 1;
    check(2, counts == expectedCounts, "tally is {2: 2, -5: 1} | Got: " + fmt(counts));

    check(3, !mostFrequentSubtreeSum(nullptr).has_value() && mostFrequentSubtreeSums(nullptr).empty(), "empty tree");
    std::optional<int64_t> single = mostFrequentSubtreeSum(arena.make(9));
    check(4, single.has_value() && *single == 9, "single node");

    /*      1
     *     / \
     *    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
     */
    Node* tie = arena.make(1, arena.make(2), arena.make(3));
    std::optional<int64_t> tieSingle = mostFrequentSubtreeSum(tie);
    bool ok = mostFrequentSubtreeSums(tie) == std::vector<int64_t>{2, 3, 6} && tieSingle.has_value() && *tieSingle == 2;
    check(5, ok, "ties: all returned sorted, single call returns the smallest | Got: " + fmt(mostFrequentSubtreeSums(tie)));

    /*       3
     *      / \
     *     1   2
     *    /     \
     *   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
     */
    tree = arena.make(3, arena.make(1, arena.make(-1), nullptr), arena.make(2, nullptr, arena.make(-2)));
    result = mostFrequentSubtreeSum(tree);
    check(6, result.has_value() && *result == 0, "zero sums from two branches | Expected: 0, Got: " + str(result));

    Node* chain = nullptr;
    for (int i = 0; i < 5000; ++i) {
        chain = arena.make(1, chain, nullptr);
    }
    counts = subtreeSumCounts(chain);
    check(7, counts.size() == 5000 && counts.at(5000) == 1,
          std::format("5000-deep chain without recursion | distinct sums: {}", counts.size()));

    Random rng(19);
    int bad = 0;
    for (int round = 0; round < 300; ++round) {
        Arena roundArena;
        Node* root = randomTree(rng, roundArena, 5);
        if (subtreeSumCounts(root) != subtreeSumCountsBruteForce(root)) {
            ++bad;
        }
    }
    check(8, bad == 0, std::format("300 seeded random trees match the O(n^2) oracle | Bad: {}", bad));

    // Extra: values near the int limits must not overflow the sums.
    constexpr int32_t kIntMax = std::numeric_limits<int32_t>::max();
    Node* extreme = arena.make(kIntMax, arena.make(kIntMax), arena.make(kIntMax));
    std::map<int64_t, int32_t> extremeCounts = subtreeSumCounts(extreme);
    check(9, extremeCounts.at(kIntMax) == 2 && extremeCounts.at(3LL * kIntMax) == 1,
          "sums beyond the int range are kept exactly | Got: " + fmt(extremeCounts));

    return failures > 0 ? 1 : 0;
}
