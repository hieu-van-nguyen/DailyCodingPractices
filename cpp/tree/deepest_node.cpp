/*
 * This problem was asked by Google.
 *
 * Given the root of a binary tree, return a deepest node. For example, in
 * the following tree, return d.
 *
 *     a
 *    / \
 *   b   c
 *  /
 * d
 */

#include <format>
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

template <typename T>
struct Node {
    const T val;
    Node* left;
    Node* right;

    explicit Node(T v, Node* l = nullptr, Node* r = nullptr) : val(std::move(v)), left(l), right(r) {}
};

/** Owns every Node created through it; nodes link to each other with raw non-owning pointers. */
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

/**
 * Level-order (BFS) traversal: the last node dequeued is guaranteed to be on the deepest level, since every
 * shallower level is fully drained from the queue before any deeper node is added. Returns nullptr for an empty
 * tree.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the queue (worst case, a full last level)
 */
template <typename T>
static Node<T>* deepestNode(Node<T>* root) {
    if (root == nullptr) {
        return nullptr;
    }

    std::vector<Node<T>*> queue;
    queue.push_back(root);
    Node<T>* last = root;

    while (!queue.empty()) {
        std::vector<Node<T>*> nextQueue;
        for (Node<T>* node : queue) {
            last = node;
            if (node->left != nullptr) {
                nextQueue.push_back(node->left);
            }
            if (node->right != nullptr) {
                nextQueue.push_back(node->right);
            }
        }
        queue = std::move(nextQueue);
    }

    return last;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string valOrNull(const Node<std::string>* node) {
    return node != nullptr ? node->val : "null";
}

int main() {
    Arena<std::string> arena;

    /*
     *     a
     *    / \
     *   b   c
     *  /
     * d
     */
    Node<std::string>* d = arena.make("d");
    Node<std::string>* b = arena.make("b", d, nullptr);
    Node<std::string>* c = arena.make("c");
    Node<std::string>* a = arena.make("a", b, c);

    Node<std::string>* result1 = deepestNode(a);
    check(1, result1 == d, "Unique deepest node | Expected: d, Got: " + valOrNull(result1));

    // Two nodes tied for deepest -- assert membership, not one hardcoded node.
    Node<std::string>* e = arena.make("e");
    Node<std::string>* f = arena.make("f");
    Node<std::string>* b2 = arena.make("b", e, nullptr);
    Node<std::string>* c2 = arena.make("c", nullptr, f);
    Node<std::string>* a2 = arena.make("a", b2, c2);
    Node<std::string>* result2 = deepestNode(a2);
    check(2, result2 == e || result2 == f, "Two-deepest tie | Expected: e or f, Got: " + valOrNull(result2));

    // Single node tree.
    Node<std::string>* single = arena.make("x");
    Node<std::string>* result3 = deepestNode(single);
    check(3, result3 == single, "Single-node tree | Expected: x, Got: " + valOrNull(result3));

    // Empty tree.
    Node<std::string>* result4 = deepestNode<std::string>(nullptr);
    check(4, result4 == nullptr, "Empty tree | Expected: None, Got: " + valOrNull(result4));

    return failures > 0 ? 1 : 0;
}
