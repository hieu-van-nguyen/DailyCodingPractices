/*
 * This problem was asked by Twitter.
 *
 * Given a binary tree, find the lowest common ancestor (LCA) of two given
 * nodes in the tree. Assume that each node in the tree also has a pointer
 * to its parent.
 *
 * According to the definition of LCA on Wikipedia: "The lowest common
 * ancestor is defined between two nodes v and w as the lowest node in T
 * that has both v and w as descendants (where we allow a node to be a
 * descendant of itself)."
 */

#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

/** Binary tree node with a parent pointer; the constructor wires the children's parent pointers. */
template <typename T>
struct Node {
    T val;
    Node* left;
    Node* right;
    Node* parent;

    explicit Node(T v, Node* l = nullptr, Node* r = nullptr)
        : val(std::move(v)), left(l), right(r), parent(nullptr) {
        if (left != nullptr) {
            left->parent = this;
        }
        if (right != nullptr) {
            right->parent = this;
        }
    }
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

template <typename T>
static int depth(const Node<T>* node) {
    int levels = 0;
    while (node->parent != nullptr) {
        node = node->parent;
        ++levels;
    }
    return levels;
}

/**
 * The parent pointers make a subtree search unnecessary. Measure each node's depth, lift the deeper node
 * until both are at the same depth, then climb both one step at a time until they meet. That meeting node is
 * the lowest node that is an ancestor of (or equal to) both. If the nodes belong to different trees the climbs
 * run off the top together and nullptr is returned.
 *
 * Time Complexity: O(h)
 * Space Complexity: O(1)
 */
template <typename T>
static Node<T>* lowestCommonAncestor(Node<T>* a, Node<T>* b) {
    int depthA = depth(a);
    int depthB = depth(b);
    while (depthA > depthB) {
        a = a->parent;
        --depthA;
    }
    while (depthB > depthA) {
        b = b->parent;
        --depthB;
    }

    while (a != b) {
        a = a->parent;
        b = b->parent;
        if (a == nullptr || b == nullptr) {
            return nullptr;
        }
    }
    return a;
}

// --- Test Suite ---

static int failures = 0;
static int testNumber = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::optional<int>& value) {
    return value.has_value() ? std::to_string(*value) : "null";
}

static void checkLca(Node<int>* a, Node<int>* b, Node<int>* expected) {
    ++testNumber;
    Node<int>* result = lowestCommonAncestor(a, b);
    std::optional<int> got = result != nullptr ? std::optional<int>(result->val) : std::nullopt;
    check(testNumber, result == expected,
          "LCA(" + std::to_string(a->val) + ", " + std::to_string(b->val) + ") | Expected: "
              + std::to_string(expected->val) + ", Got: " + show(got));
}

int main() {
    //         3
    //       /   \
    //      5     1
    //     / \   / \
    //    6   2 0   8
    //       / \
    //      7   4
    Arena<int> arena;
    Node<int>* n7 = arena.make(7);
    Node<int>* n4 = arena.make(4);
    Node<int>* n6 = arena.make(6);
    Node<int>* n2 = arena.make(2, n7, n4);
    Node<int>* n5 = arena.make(5, n6, n2);
    Node<int>* n0 = arena.make(0);
    Node<int>* n8 = arena.make(8);
    Node<int>* n1 = arena.make(1, n0, n8);
    Node<int>* n3 = arena.make(3, n5, n1);

    checkLca(n5, n1, n3);    // different subtrees -> root
    checkLca(n5, n4, n5);    // one node is the ancestor of the other
    checkLca(n6, n4, n5);
    checkLca(n7, n4, n2);    // siblings -> their parent
    checkLca(n6, n6, n6);    // a node is its own descendant
    checkLca(n0, n8, n1);
    checkLca(n7, n8, n3);

    ++testNumber;
    Node<int>* otherTreeNode = arena.make(100);
    Node<int>* result = lowestCommonAncestor(n6, otherTreeNode);
    check(testNumber, result == nullptr,
          "Nodes in different trees | Expected: null, Got: "
              + (result == nullptr ? std::string("null") : std::to_string(result->val)));

    return failures > 0 ? 1 : 0;
}
