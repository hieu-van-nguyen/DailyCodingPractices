/*
 * This problem was asked by Uber.
 *
 * Given a tree where each edge has a weight, compute the length of the
 * longest path in the tree.
 *
 * For example, given the following tree:
 *
 *    a
 *   /|\
 *  b c d
 *     / \
 *    e   f
 *   / \
 *  g   h
 *
 * and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
 * the longest path would be c -> a -> d -> f, with a length of 17.
 *
 * The path does not have to pass through the root, and each node can have
 * any amount of children
 *
 * (Unlike `max_path_sum_two_nodes.cpp`, this tree is n-ary and the weights
 * sit on the edges, not the nodes.)
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

struct Node;

/** A weighted edge to a child node. */
struct Edge {
    Node* child;
    int64_t weight;
};

/** An n-ary tree node; each child hangs off an edge with a weight. */
struct Node {
    std::string name;
    std::vector<Edge> children;    // (child node, edge weight) pairs

    explicit Node(std::string n) : name(std::move(n)) {}

    Node& add(Node* child, int64_t weight) {
        children.push_back(Edge{child, weight});
        return *this;
    }
};

/** A (parent, child, weight) triple used by build. */
struct EdgeSpec {
    std::string parent;
    std::string child;
    int64_t weight;
};

/** Math.addExact for longs: throws std::overflow_error instead of wrapping. */
static int64_t addExact(int64_t x, int64_t y) {
    int64_t result = 0;
    if (__builtin_add_overflow(x, y, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * The longest path in a tree bends at exactly one "top" node, where it joins the two deepest branches hanging
 * below that node. So for each node, compute the longest downward path from it, and consider
 * (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
 * edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
 *
 * Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
 * does not model); a negative weight throws std::invalid_argument. An empty tree (nullptr) or a single
 * node has length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are kept in int64_t
 * and summed with addExact, so an overflow throws std::overflow_error instead of wrapping.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static int64_t longestPath(const Node* root) {
    if (root == nullptr) {
        return 0;
    }

    std::unordered_map<const Node*, int64_t> down;     // node -> longest downward path starting at it
    int64_t best = 0;
    std::vector<const Node*> order;
    std::vector<const Node*> stack;
    stack.push_back(root);
    while (!stack.empty()) {
        const Node* node = stack.back();
        stack.pop_back();
        order.push_back(node);
        for (const Edge& edge : node->children) {
            if (edge.weight < 0) {
                throw std::invalid_argument("edge weights must be non-negative");
            }
            stack.push_back(edge.child);
        }
    }

    for (std::size_t i = order.size(); i-- > 0;) {         // children are processed before parents
        const Node* node = order[i];
        int64_t largest = 0;
        int64_t second = 0;
        for (const Edge& edge : node->children) {
            int64_t branch = addExact(edge.weight, down.at(edge.child));
            if (branch > largest) {
                second = largest;
                largest = branch;
            } else if (branch > second) {
                second = branch;
            }
        }
        down[node] = largest;
        best = std::max(best, addExact(largest, second));
    }
    return best;
}

/** Owning result of build: the arena of nodes plus a non-owning pointer to the root. */
struct BuiltTree {
    std::deque<Node> nodes;
    Node* root = nullptr;
};

/** Builds a tree from (parent, child, weight) triples. */
static BuiltTree build(const std::vector<EdgeSpec>& edges, const std::string& rootName) {
    BuiltTree tree;
    std::unordered_map<std::string, Node*> byName;
    tree.nodes.emplace_back(rootName);
    byName[rootName] = &tree.nodes.back();
    for (const EdgeSpec& edge : edges) {
        if (!byName.contains(edge.child)) {
            tree.nodes.emplace_back(edge.child);
            byName[edge.child] = &tree.nodes.back();
        }
        auto parent = byName.find(edge.parent);
        if (parent == byName.end()) {
            throw std::invalid_argument("unknown parent " + edge.parent);
        }
        parent->second->add(byName.at(edge.child), edge.weight);
    }
    tree.root = byName.at(rootName);
    return tree;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static EdgeSpec e(const std::string& parent, const std::string& child, int64_t weight) {
    return EdgeSpec{parent, child, weight};
}

int main() {
    std::vector<EdgeSpec> promptEdges = {e("a", "b", 3), e("a", "c", 5), e("a", "d", 8), e("d", "e", 2),
                                         e("d", "f", 4), e("e", "g", 1), e("e", "h", 1)};
    int64_t result = longestPath(build(promptEdges, "a").root);
    check(1, result == 17, std::format("prompt example (c -> a -> d -> f) | Expected: 17, Got: {}", result));

    result = longestPath(build({e("a", "b", 6)}, "a").root);
    check(2, result == 6, std::format("single edge | Expected: 6, Got: {}", result));

    Node single("x");
    check(3, longestPath(&single) == 0, "single node | Expected: 0");
    check(4, longestPath(nullptr) == 0, "empty tree | Expected: 0");

    // The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
    // while the root's own branches are tiny.
    std::vector<EdgeSpec> deepEdges = {e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10),
                                       e("r", "z", 1)};
    result = longestPath(build(deepEdges, "r").root);
    check(5, result == 20, std::format("path that bends below the root (p-y-q) | Expected: 20, Got: {}", result));

    // A plain chain: the whole chain is the path.
    std::vector<EdgeSpec> chain = {e("a", "b", 2), e("b", "c", 3), e("c", "d", 4)};
    result = longestPath(build(chain, "a").root);
    check(6, result == 9, std::format("chain | Expected: 9, Got: {}", result));

    // A star: the two heaviest spokes win.
    std::vector<EdgeSpec> star = {e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1)};
    result = longestPath(build(star, "hub").root);
    check(7, result == 16, std::format("star graph: two heaviest spokes | Expected: 16, Got: {}", result));

    try {
        longestPath(build({e("a", "b", -1)}, "a").root);
        check(8, false, "negative weight | Expected: IllegalArgumentException, Got: no exception");
    } catch (const std::invalid_argument&) {
        check(8, true, "negative weight raises IllegalArgumentException");
    }

    // Deep tree (10,000-node chain) must not overflow the stack.
    std::vector<EdgeSpec> longChain;
    for (int i = 0; i < 10000; ++i) {
        longChain.push_back(e(std::to_string(i), std::to_string(i + 1), 1));
    }
    result = longestPath(build(longChain, "0").root);
    check(9, result == 10000, std::format("10,000-edge chain works without recursion | Expected: 10000, Got: {}", result));

    return failures > 0 ? 1 : 0;
}
