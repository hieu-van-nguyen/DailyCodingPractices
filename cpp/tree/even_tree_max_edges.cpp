/*
 * This problem was asked by Adobe.
 *
 * You are given a tree with an even number of nodes. Consider each connection
 * between a parent and child node to be an "edge". You would like to remove
 * some of these edges, such that the disconnected subtrees that remain each
 * have an even number of nodes.
 *
 * For example, suppose your input was the following tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *  / | \
 * 6  7  8
 *
 * In this case, removing the edge (3, 4) satisfies our requirement.
 *
 * Write a function that returns the maximum number of edges you can remove
 * while still satisfying this requirement.
 */

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

/** Tree node with any number of children (the prompt's node 4 has three). */
struct Node {
    const int32_t val;
    std::vector<Node*> children;

    explicit Node(int32_t v, std::vector<Node*> kids = {}) : val(v), children(std::move(kids)) {}
};

/** Owns every Node created through it; nodes link to each other with raw non-owning pointers. */
class Arena {
public:
    Node* make(int32_t val, std::vector<Node*> children = {}) {
        nodes_.push_back(std::make_unique<Node>(val, std::move(children)));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<Node>> nodes_;
};

/**
 * Removing the edge between a node and its parent cuts off that node's entire subtree, so the piece is even
 * exactly when the subtree size is even. The remaining part is then even too (the total is even), and the
 * argument repeats inside each piece. So an edge may be removed exactly when the subtree below it has an even
 * number of nodes, and ALL such edges can be removed together: every piece left is the subtree of an "even"
 * node minus the subtrees of the even nodes beneath it, which is even minus even. The answer is therefore the
 * number of non-root nodes with an even subtree size.
 *
 * Subtree sizes come from one iterative post-order pass. Throws std::invalid_argument if the
 * tree has an odd number of nodes (no valid removal exists at all). An empty tree (nullptr) has 0 removable
 * edges.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static int32_t maxRemovableEdges(const Node* root) {
    if (root == nullptr) {
        return 0;
    }
    std::vector<const Node*> order;
    std::vector<const Node*> stack;
    stack.push_back(root);
    while (!stack.empty()) {
        const Node* node = stack.back();
        stack.pop_back();
        order.push_back(node);
        for (const Node* child : node->children) {
            stack.push_back(child);
        }
    }
    std::unordered_map<const Node*, int32_t> size;
    for (size_t i = order.size(); i-- > 0;) {                      // children before parents
        const Node* node = order[i];
        int32_t total = 1;
        for (const Node* child : node->children) {
            total += size.at(child);
        }
        size[node] = total;
    }
    if (size.at(root) % 2 != 0) {
        throw std::invalid_argument("the tree must have an even number of nodes");
    }
    int32_t count = 0;
    for (const Node* node : order) {
        if (node != root && size.at(node) % 2 == 0) {
            count++;
        }
    }
    return count;
}

static size_t find(std::vector<size_t>& parent, size_t x) {
    size_t current = x;
    while (parent[current] != current) {
        parent[current] = parent[parent[current]];
        current = parent[current];
    }
    return current;
}

/**
 * Independent oracle for small trees: try every subset of edges to remove and keep the biggest one for which
 * every remaining piece has an even number of nodes.
 */
static int32_t maxRemovableEdgesBySubsets(const Node* root) {
    std::vector<const Node*> nodes;
    std::vector<std::pair<const Node*, const Node*>> edges;
    std::vector<const Node*> stack;
    if (root != nullptr) {
        stack.push_back(root);
    }
    while (!stack.empty()) {
        const Node* node = stack.back();
        stack.pop_back();
        nodes.push_back(node);
        for (const Node* child : node->children) {
            edges.emplace_back(node, child);
            stack.push_back(child);
        }
    }
    if (nodes.size() % 2 != 0) {
        throw std::invalid_argument("odd");
    }
    std::unordered_map<const Node*, size_t> index;
    for (size_t i = 0; i < nodes.size(); i++) {
        index[nodes[i]] = i;
    }
    int32_t best = 0;
    for (uint64_t mask = 0; mask < (static_cast<uint64_t>(1) << edges.size()); mask++) {
        std::vector<size_t> parent(nodes.size());
        for (size_t i = 0; i < parent.size(); i++) {
            parent[i] = i;
        }
        for (size_t i = 0; i < edges.size(); i++) {
            if ((mask >> i & 1) == 0) {                            // edge kept
                parent[find(parent, index.at(edges[i].first))] = find(parent, index.at(edges[i].second));
            }
        }
        std::vector<int32_t> pieces(nodes.size(), 0);
        for (size_t i = 0; i < nodes.size(); i++) {
            pieces[find(parent, i)]++;
        }
        bool allEven = true;
        for (int32_t count : pieces) {
            if (count % 2 != 0) {
                allEven = false;
                break;
            }
        }
        if (allEven) {
            best = std::max(best, static_cast<int32_t>(std::popcount(mask)));
        }
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's exact java.util.Random 48-bit LCG. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits;
        int32_t val;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val)
                                      + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static Node* randomTree(Arena& arena, JavaRandom& rng, int32_t size) {
    std::vector<Node*> nodes;
    nodes.push_back(arena.make(0));
    for (int32_t value = 1; value < size; value++) {
        Node* child = arena.make(value);
        nodes[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(nodes.size())))]->children.push_back(child);
        nodes.push_back(child);
    }
    return nodes[0];
}

static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        out += (i > 0 ? ", " : "") + std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    Arena arena;
    Node* n6 = arena.make(6);
    Node* n7 = arena.make(7);
    Node* n8 = arena.make(8);
    Node* n4 = arena.make(4, {n6, n7, n8});
    Node* n5 = arena.make(5);
    Node* n2 = arena.make(2);
    Node* n3 = arena.make(3, {n4, n5});
    Node* root = arena.make(1, {n2, n3});
    int32_t result = maxRemovableEdges(root);
    check(1, result == 2 && maxRemovableEdgesBySubsets(root) == 2,
          std::format("prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first)"
                      " | Expected: 2, Got: {}", result));

    check(2, maxRemovableEdges(arena.make(1, {arena.make(2)})) == 0,
          "two nodes: the single edge would leave two odd pieces");
    check(3, maxRemovableEdges(nullptr) == 0, "empty tree");

    Node* path = arena.make(1, {arena.make(2, {arena.make(3, {arena.make(4)})})});
    check(4, maxRemovableEdges(path) == 1 && maxRemovableEdgesBySubsets(path) == 1,
          "a path of four: cut it in the middle");

    std::vector<Node*> leaves;
    for (int32_t i = 1; i <= 5; i++) {
        leaves.push_back(arena.make(i));
    }
    Node* star = arena.make(0, leaves);
    check(5, maxRemovableEdges(star) == 0, "a star with five leaves (6 nodes): no edge leaves two even pieces");

    bool rejected = false;
    try {
        maxRemovableEdges(arena.make(1, {arena.make(2), arena.make(3)}));
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(6, rejected, "an odd number of nodes throws IllegalArgumentException");

    JavaRandom rng(151);
    const std::vector<int32_t> sizes = {2, 4, 6, 8, 10};
    std::vector<int32_t> bad;
    int positive = 0;
    for (int round = 0; round < 300; round++) {
        Arena roundArena;
        Node* tree = randomTree(roundArena, rng, sizes[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(sizes.size())))]);
        int32_t got = maxRemovableEdges(tree);
        if (got > 0) {
            positive++;
        }
        if (got != maxRemovableEdgesBySubsets(tree)) {
            bad.push_back(got);
        }
    }
    std::vector<int32_t> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(7, bad.empty() && positive > 100,
          std::format("300 seeded random trees of 2-10 nodes match trying every subset of edges ({} allow at"
                      " least one removal) | Bad: {}", positive, fmt(badHead)));

    Arena deepArena;
    Node* deep = deepArena.make(0);
    Node* walker = deep;
    for (int32_t value = 1; value < 100000; value++) {
        Node* next = deepArena.make(value);
        walker->children.push_back(next);
        walker = next;
    }
    int32_t deepResult = maxRemovableEdges(deep);
    check(8, deepResult == 49999,
          std::format("a 100000-node chain (no recursion): every second edge, 49999 of them | Got: {}", deepResult));

    return failures > 0 ? 1 : 0;
}
