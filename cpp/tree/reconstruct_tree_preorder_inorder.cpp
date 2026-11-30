/*
 * This problem was asked by Google.
 *
 * Given pre-order and in-order traversals of a binary tree, write a
 * function to reconstruct the tree.
 *
 * For example, given the following preorder traversal:
 *
 * [a, b, d, e, c, f, g]
 *
 * And the following inorder traversal:
 *
 * [d, b, e, a, f, c, g]
 *
 * You should return the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \ / \
 * d  e f  g
 */

#include <pthread.h>

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

template <typename T>
struct Node {
    const T val;
    Node* left;
    Node* right;

    explicit Node(T v, Node* l = nullptr, Node* r = nullptr) : val(std::move(v)), left(l), right(r) {}
};

/** A rebuilt tree: the nodes are owned by the deque (stable addresses, even across moves), linked by raw pointers. */
template <typename T>
struct Tree {
    std::deque<Node<T>> nodes;
    Node<T>* root = nullptr;
};

/** Java-style Iterator over the preorder list: next() throws NoSuchElementException when exhausted. */
template <typename T>
class PreorderIterator {
public:
    explicit PreorderIterator(const std::vector<T>& values) : values_(values) {}

    bool hasNext() const { return pos_ < values_.size(); }

    const T& next() {
        if (!hasNext()) {
            throw NoSuchElementException("preorder traversal is exhausted");
        }
        return values_[pos_++];
    }

private:
    const std::vector<T>& values_;
    std::size_t pos_ = 0;
};

template <typename T>
static Node<T>* build(Tree<T>& tree, PreorderIterator<T>& preIter, const std::unordered_map<T, int32_t>& indexOf,
                      int32_t inStart, int32_t inEnd) {
    if (inStart > inEnd) {
        return nullptr;
    }

    T rootVal = preIter.next();   // NoSuchElementException when preorder is exhausted
    tree.nodes.emplace_back(rootVal);
    Node<T>* root = &tree.nodes.back();

    auto it = indexOf.find(rootVal);
    if (it == indexOf.end()) {
        throw NoSuchElementException(std::format("value {} is not in the inorder traversal", rootVal));
    }
    int32_t mid = it->second;
    root->left = build(tree, preIter, indexOf, inStart, mid - 1);
    root->right = build(tree, preIter, indexOf, mid + 1, inEnd);

    return root;
}

/**
 * The first element of `preorder` is always the current subtree's root. Its position in `inorder`
 * splits that traversal into the left subtree's in-order sequence (everything before it) and the right
 * subtree's (everything after), and their sizes tell us exactly how to split the remaining `preorder`
 * slice the same way. A precomputed value -> index map turns each lookup into an O(1) operation instead of a
 * linear scan.
 *
 * Values must be distinct. A value of `preorder` missing from `inorder`, or a preorder that runs
 * out before the in-order ranges are exhausted, throws NoSuchElementException (Python's KeyError /
 * StopIteration). The recursion depth equals the tree height.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
template <typename T>
static Tree<T> buildTree(const std::vector<T>& preorder, const std::vector<T>& inorder) {
    std::unordered_map<T, int32_t> indexOf;
    for (std::size_t i = 0; i < inorder.size(); ++i) {
        indexOf[inorder[i]] = static_cast<int32_t>(i);
    }
    Tree<T> tree;
    PreorderIterator<T> preIter(preorder);
    tree.root = build(tree, preIter, indexOf, 0, static_cast<int32_t>(inorder.size()) - 1);
    return tree;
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
    std::vector<T> out;
    preorder(root, out);
    return out;
}

template <typename T>
static void inorder(const Node<T>* node, std::vector<T>& out) {
    if (node == nullptr) {
        return;
    }
    inorder(node->left, out);
    out.push_back(node->val);
    inorder(node->right, out);
}

template <typename T>
static std::vector<T> toInorder(const Node<T>* root) {
    std::vector<T> out;
    inorder(root, out);
    return out;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString(): [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

template <typename T>
static bool roundTrips(int number, const std::vector<T>& preorderList, const std::vector<T>& inorderList) {
    Tree<T> tree = buildTree(preorderList, inorderList);
    std::vector<T> resultPre = toPreorder<T>(tree.root);
    std::vector<T> resultIn = toInorder<T>(tree.root);
    bool ok = resultPre == preorderList && resultIn == inorderList;
    check(number, ok,
          "preorder=" + fmt(preorderList) + ", inorder=" + fmt(inorderList) + " | Rebuilt preorder=" +
              fmt(resultPre) + ", inorder=" + fmt(resultIn));
    return ok;
}

// Java ran the deep case on a Thread with a 512 MB stack; a pthread with the same stack size does it here.
static void* trampoline(void* arg) {
    (*static_cast<std::function<void()>*>(arg))();
    return nullptr;
}

static void runOnBigStack(std::function<void()> work) {
    pthread_attr_t attr;
    pthread_attr_init(&attr);
    pthread_attr_setstacksize(&attr, static_cast<std::size_t>(1) << 29);
    pthread_t thread;
    if (pthread_create(&thread, &attr, trampoline, &work) != 0) {
        pthread_attr_destroy(&attr);
        throw std::runtime_error("pthread_create failed");
    }
    pthread_join(thread, nullptr);
    pthread_attr_destroy(&attr);
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

int main() {
    using Strings = std::vector<std::string>;
    using Ints = std::vector<int32_t>;

    roundTrips<std::string>(1, Strings{"a", "b", "d", "e", "c", "f", "g"}, Strings{"d", "b", "e", "a", "f", "c", "g"});
    roundTrips<int32_t>(2, Ints{1}, Ints{1});
    roundTrips<int32_t>(3, Ints{}, Ints{});
    roundTrips<int32_t>(4, Ints{1, 2, 3}, Ints{2, 1, 3});     // balanced 3-node tree
    roundTrips<int32_t>(5, Ints{1, 2, 3}, Ints{3, 2, 1});     // entirely left-skewed

    // Extra: the prompt tree has the expected shape.
    Tree<std::string> tree =
        buildTree(Strings{"a", "b", "d", "e", "c", "f", "g"}, Strings{"d", "b", "e", "a", "f", "c", "g"});
    const Node<std::string>* r = tree.root;
    check(6,
          r->val == "a" && r->left->val == "b" && r->right->val == "c" && r->left->left->val == "d" &&
              r->left->right->val == "e" && r->right->left->val == "f" && r->right->right->val == "g",
          "prompt tree has the drawn shape");

    // Extra: inconsistent input is reported rather than silently accepted.
    bool missing = throwsAs<NoSuchElementException>([] { buildTree(Ints{1, 2}, Ints{1, 3}); });
    bool exhausted = throwsAs<NoSuchElementException>([] { buildTree(Ints{1}, Ints{1, 2}); });
    check(7, missing && exhausted, "value missing from inorder, or preorder too short -> NoSuchElementException");

    // Extra: a 100000-deep left-skewed tree (recursive, so run on a thread with a large stack).
    bool deepOk = false;
    runOnBigStack([&deepOk] {
        int32_t n = 100'000;
        Ints pre;
        Ints in;
        for (int32_t i = 0; i < n; ++i) {
            pre.push_back(n - i);
            in.push_back(i + 1);
        }
        Tree<int32_t> deep = buildTree(pre, in);
        deepOk = toPreorder<int32_t>(deep.root) == pre && toInorder<int32_t>(deep.root) == in;
    });
    check(8, deepOk, "100000-deep left-skewed tree rebuilds correctly");

    return failures > 0 ? 1 : 0;
}
