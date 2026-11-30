/*
 * This problem was asked by Google.
 *
 * Invert a binary tree.
 *
 * For example, given the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \  /
 * d   e f
 *
 * should become:
 *
 *   a
 *  / \
 *  c  b
 *  \  / \
 *   f e  d
 */

#include <cstddef>
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

/** Binary tree node; the children are mutable because inversion swaps them in place. */
template <typename T>
struct Node {
    T val;
    Node* left;
    Node* right;

    explicit Node(T v, Node* l = nullptr, Node* r = nullptr) : val(std::move(v)), left(l), right(r) {}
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

/**
 * Recursively swap each node's left and right children, then invert both (now-swapped) subtrees. Mutates the
 * tree in place and returns the (unchanged) root for convenience; a nullptr tree returns nullptr.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
template <typename T>
static Node<T>* invertTree(Node<T>* root) {
    if (root == nullptr) {
        return nullptr;
    }

    Node<T>* swap = root->left;
    root->left = root->right;
    root->right = swap;
    invertTree(root->left);
    invertTree(root->right);

    return root;
}

template <typename T>
static void preorder(const Node<T>* node, std::vector<T>& out) {
    if (node == nullptr) {
        return;
    }
    out.push_back(node->val);
    preorder(node->left, out);
    preorder(node->right, out);
}

template <typename T>
static std::vector<T> toPreorder(const Node<T>* root) {
    std::vector<T> values;
    preorder(root, values);
    return values;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list formatting: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    //     a            a
    //    / \          / \
    //   b   c   ->   c   b
    //  / \  /         \ / \
    // d   e f          f e d
    Arena<std::string> arena;
    Node<std::string>* d = arena.make("d");
    Node<std::string>* e = arena.make("e");
    Node<std::string>* f = arena.make("f");
    Node<std::string>* b = arena.make("b", d, e);
    Node<std::string>* c = arena.make("c", f, nullptr);
    Node<std::string>* a = arena.make("a", b, c);

    invertTree(a);
    std::vector<std::string> result = toPreorder(a);
    // After inversion: a -> (c -> (None, f)) , (b -> (e, d))
    std::vector<std::string> expected = {"a", "c", "f", "b", "e", "d"};
    check(1, result == expected, "Expected preorder: " + fmt(expected) + ", Got: " + fmt(result));

    // Inverting twice should restore the original shape.
    invertTree(a);
    std::vector<std::string> result2 = toPreorder(a);
    std::vector<std::string> originalExpected = {"a", "b", "d", "e", "c", "f"};
    check(2, result2 == originalExpected,
          "Double inversion restores original | Expected: " + fmt(originalExpected) + ", Got: " + fmt(result2));

    // Single node and empty tree.
    Node<std::string>* single = arena.make("x");
    invertTree(single);
    check(3, single->left == nullptr && single->right == nullptr && single->val == "x", "Single node unchanged");

    Node<std::string>* result4 = invertTree<std::string>(nullptr);
    check(4, result4 == nullptr, std::string("Empty tree | Expected: null, Got: ") + (result4 == nullptr ? "null" : result4->val));

    return failures > 0 ? 1 : 0;
}
