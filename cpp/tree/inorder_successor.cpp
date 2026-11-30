/*
 * This problem was asked by Amazon.
 *
 * Given a node in a binary search tree, return the next bigger element,
 * also known as the inorder successor.
 *
 * For example, the inorder successor of 22 is 30.
 *
 *    10
 *   /  \
 *  5    30
 *      /  \
 *    22    35
 *
 * You can assume each node has a parent pointer.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

/** BST node with a parent pointer; the constructor sets the parent of each child it is given. */
struct Node {
    const int32_t val;
    Node* const left;
    Node* const right;
    Node* parent;

    explicit Node(int32_t v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r), parent(nullptr) {
        if (left != nullptr) {
            left->parent = this;
        }
        if (right != nullptr) {
            right->parent = this;
        }
    }
};

/** Owns every Node created through it; nodes link to each other with raw non-owning pointers. */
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
 * Two cases, no traversal of the whole tree needed:
 *  1. The node has a right subtree: the successor is that subtree's leftmost node (the smallest value larger
 *     than the node).
 *  2. Otherwise climb parent pointers until we move up from a left child; that parent is the first
 *     ancestor larger than the node. If we run out of ancestors, the node is the maximum and has no successor
 *     (nullptr).
 * A nullptr node throws std::invalid_argument.
 *
 * Time Complexity: O(h)
 * Space Complexity: O(1)
 */
static Node* inorderSuccessor(Node* node) {
    if (node == nullptr) {
        throw std::invalid_argument("node must not be null");
    }
    if (node->right != nullptr) {
        Node* current = node->right;
        while (current->left != nullptr) {
            current = current->left;
        }
        return current;
    }

    Node* child = node;
    Node* parent = node->parent;
    while (parent != nullptr && parent->right == child) {
        child = parent;
        parent = parent->parent;
    }
    return parent;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const Node* node) {
    return node == nullptr ? "null" : std::to_string(node->val);
}

int main() {
    Arena arena;

    /*
     *    10
     *   /  \
     *  5    30
     *      /  \
     *    22    35
     */
    Node* n22 = arena.make(22);
    Node* n35 = arena.make(35);
    Node* n30 = arena.make(30, n22, n35);
    Node* n5 = arena.make(5);
    Node* n10 = arena.make(10, n5, n30);

    const std::vector<Node*> nodes = {n22, n5, n10, n30, n35};
    const std::vector<Node*> expecteds = {
        n30,       // prompt example: no right child, parent is the successor
        n10,       // left child -> its parent
        n22,       // right subtree's leftmost node
        n35,       // right subtree with no left spine
        nullptr,   // maximum has no successor
    };
    int number = 0;
    for (size_t i = 0; i < nodes.size(); i++) {
        number++;
        Node* result = inorderSuccessor(nodes[i]);
        check(number, result == expecteds[i],
              std::format("successor of {} | Expected: {}, Got: {}", nodes[i]->val, show(expecteds[i]),
                          show(result)));
    }

    // Climb more than one level: 6 is a right child of 4, which is the
    // left child of 8, so the successor of 6 is 8.
    /*
     *      8
     *     /
     *    4
     *     \
     *      6
     */
    Node* n6 = arena.make(6);
    Node* n4 = arena.make(4, nullptr, n6);
    Node* n8 = arena.make(8, n4, nullptr);
    Node* result = inorderSuccessor(n6);
    check(6, result == n8,
          "climbs past a right-child link to the grandparent | Expected: 8, Got: " + show(result));

    // Every node's successor must match the sorted order of the whole tree.
    const std::vector<Node*> sorted = {n5, n10, n22, n30, n35};
    bool ok = true;
    for (size_t i = 0; i + 1 < sorted.size(); i++) {
        ok = ok && inorderSuccessor(sorted[i]) == sorted[i + 1];
    }
    check(7, ok, "chaining successors visits 5, 10, 22, 30, 35 in order");

    bool rejected = false;
    try {
        inorderSuccessor(nullptr);
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(8, rejected, "a null node throws IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
