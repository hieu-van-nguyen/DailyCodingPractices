/*
 * This problem was asked by Amazon.
 *
 * Given a complete binary tree, count the number of nodes in faster than
 * O(n) time. Recall that a complete binary tree has every level filled
 * except the last, and the nodes in the last level are filled starting from
 * the left.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <vector>

class Node {
public:
    const std::optional<int32_t> val;

    Node() : val(std::nullopt) {}
    explicit Node(std::optional<int32_t> v, Node* l = nullptr, Node* r = nullptr) : val(v), left_(l), right_(r) {}
    virtual ~Node() = default;

    Node(const Node&) = delete;
    Node& operator=(const Node&) = delete;

    /** The left child (an accessor so a test subclass can count child reads). */
    virtual Node* left() { return left_; }
    virtual Node* right() { return right_; }
    void setLeft(Node* value) { left_ = value; }
    void setRight(Node* value) { right_ = value; }

private:
    Node* left_ = nullptr;
    Node* right_ = nullptr;
};

/**
 * Compare the heights of the leftmost path and the rightmost path. If they are equal, the tree is perfect,
 * with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees recursively. In
 * a complete tree at most one subtree of any node is not perfect, so only one branch keeps recursing: one
 * O(log n) height walk per level of an O(log n) descent.
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(log n) for the recursion
 */
static int64_t countNodes(Node* root) {
    if (root == nullptr) {
        return 0;
    }

    int32_t leftHeight = 0;
    Node* node = root;
    while (node != nullptr) {
        leftHeight++;
        node = node->left();
    }
    int32_t rightHeight = 0;
    node = root;
    while (node != nullptr) {
        rightHeight++;
        node = node->right();
    }

    if (leftHeight == rightHeight) {
        return (static_cast<int64_t>(1) << leftHeight) - 1;
    }
    return 1 + countNodes(root->left()) + countNodes(root->right());
}

/** Owns the nodes of a built tree; links between nodes are raw non-owning pointers into this arena. */
struct Tree {
    std::vector<std::unique_ptr<Node>> nodes;
    Node* root = nullptr;
};

/** A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering). */
static Tree buildCompleteTree(int32_t n, const std::function<std::unique_ptr<Node>(int32_t)>& nodeFactory) {
    Tree tree;
    std::vector<Node*> nodes(static_cast<size_t>(n) + 1, nullptr);
    for (int32_t i = 1; i <= n; i++) {
        tree.nodes.push_back(nodeFactory(i));
        nodes[static_cast<size_t>(i)] = tree.nodes.back().get();
    }
    for (int32_t i = 1; i <= n; i++) {
        if (2 * i <= n) {
            nodes[static_cast<size_t>(i)]->setLeft(nodes[static_cast<size_t>(2 * i)]);
        }
        if (2 * i + 1 <= n) {
            nodes[static_cast<size_t>(i)]->setRight(nodes[static_cast<size_t>(2 * i + 1)]);
        }
    }
    tree.root = n > 0 ? nodes[1] : nullptr;
    return tree;
}

static Tree buildCompleteTree(int32_t n) {
    return buildCompleteTree(n, [](int32_t i) { return std::make_unique<Node>(i); });
}

// --- Test Suite ---

/** Counts how many times a child pointer is read. */
class CountingNode final : public Node {
public:
    static inline int32_t reads = 0;

    explicit CountingNode(int32_t v) : Node(v) {}

    Node* left() override {
        reads++;
        return Node::left();
    }

    Node* right() override {
        reads++;
        return Node::right();
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    check(1, countNodes(nullptr) == 0, "empty tree | Expected: 0");
    check(2, countNodes(std::make_unique<Node>(1).get()) == 1, "single node | Expected: 1");

    // Hand-built: root with two children and one grandchild on the left.
    Node n4(4);
    Node n2(2, &n4, nullptr);
    Node n3(3);
    Node tree(1, &n2, &n3);
    int64_t result = countNodes(&tree);
    check(3, result == 4, std::format("last level only partly filled | Expected: 4, Got: {}", result));

    std::string bad;
    int badCount = 0;
    for (int32_t n = 0; n < 300; n++) {
        Tree built = buildCompleteTree(n);
        if (countNodes(built.root) != n) {
            if (badCount < 5) {
                bad += (!bad.empty() ? ", " : "") + std::to_string(n);
            }
            badCount++;
        }
    }
    check(4, badCount == 0, "complete trees of every size from 0 to 299 | Bad: [" + bad + "]");

    // Prove sub-linear work: count how many times child pointers are read.
    const int32_t n = 100000;
    Tree big = buildCompleteTree(n, [](int32_t i) { return std::make_unique<CountingNode>(i); });
    CountingNode::reads = 0;
    result = countNodes(big.root);
    int32_t reads = CountingNode::reads;
    bool ok = result == n && reads < 2000;
    check(5, ok, std::format("{} nodes counted with far fewer than n child reads | Got: {}, reads: {}", n, result, reads));

    Tree perfect = buildCompleteTree(1023);
    check(6, countNodes(perfect.root) == 1023, "perfect tree is answered from its height | Expected: 1023");

    return failures > 0 ? 1 : 0;
}
