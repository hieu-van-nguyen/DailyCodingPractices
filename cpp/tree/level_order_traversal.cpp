/*
 * This problem was asked by Microsoft.
 *
 * Print the nodes in a binary tree level-wise. For example, the following
 * should print 1, 2, 3, 4, 5.
 *
 *   1
 *  / \
 * 2   3
 *    / \
 *   4   5
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <memory>
#include <ostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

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
 * Breadth-first traversal that processes one whole level per loop iteration, returning a vector of levels
 * (each a vector of values, left to right). An empty tree gives an empty vector.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), where w is the maximum width of the tree
 */
template <typename T>
static std::vector<std::vector<T>> levelOrder(const Node<T>* root) {
    std::vector<std::vector<T>> levels;
    if (root == nullptr) {
        return levels;
    }

    std::deque<const Node<T>*> queue;
    queue.push_back(root);
    while (!queue.empty()) {
        std::vector<T> level;
        for (std::size_t remaining = queue.size(); remaining > 0; --remaining) {
            const Node<T>* node = queue.front();
            queue.pop_front();
            level.push_back(node->val);
            if (node->left != nullptr) {
                queue.push_back(node->left);
            }
            if (node->right != nullptr) {
                queue.push_back(node->right);
            }
        }
        levels.push_back(std::move(level));
    }
    return levels;
}

/** Prints the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5"), to the given stream. */
template <typename T>
static void printLevelOrder(const Node<T>* root, std::ostream& out) {
    std::string flat;
    bool first = true;
    for (const std::vector<T>& level : levelOrder(root)) {
        for (const T& value : level) {
            if (!first) {
                flat += ", ";
            }
            flat += std::format("{}", value);
            first = false;
        }
    }
    out << flat << "\n";
}

/** Prints the values level by level on one line to standard output. */
template <typename T>
[[maybe_unused]] static void printLevelOrder(const Node<T>* root) {
    printLevelOrder(root, std::cout);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list formatting: [1, 2, 3] and [[1], [2, 3]]. */
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

int main() {
    //   1
    //  / \
    // 2   3
    //    / \
    //   4   5
    Arena<int32_t> arena;
    Node<int32_t>* tree = arena.make(1, arena.make(2), arena.make(3, arena.make(4), arena.make(5)));

    std::vector<std::vector<int32_t>> result1 = levelOrder(tree);
    check(1, result1 == std::vector<std::vector<int32_t>>{{1}, {2, 3}, {4, 5}},
          "Levels | Expected: [[1], [2, 3], [4, 5]], Got: " + fmt(result1));

    std::vector<int32_t> flat;
    for (const std::vector<int32_t>& level : result1) {
        flat.insert(flat.end(), level.begin(), level.end());
    }
    check(2, flat == std::vector<int32_t>{1, 2, 3, 4, 5},
          "Flattened order | Expected: [1, 2, 3, 4, 5], Got: " + fmt(flat));

    std::vector<std::vector<int32_t>> result3 = levelOrder<int32_t>(nullptr);
    check(3, result3.empty(), "Empty tree | Expected: [], Got: " + fmt(result3));

    // System.out capture: the ostream overload writes into a buffer instead.
    std::ostringstream buffer;
    printLevelOrder(tree, buffer);
    std::string printed = buffer.str();
    std::string escaped;
    for (char ch : printed) {
        if (ch == '\n') {
            escaped += "\\n";
        } else {
            escaped += ch;
        }
    }
    check(4, printed == "1, 2, 3, 4, 5\n",
          "Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '" + escaped + "'");

    std::vector<std::vector<int32_t>> result5 = levelOrder(arena.make(9));
    check(5, result5 == std::vector<std::vector<int32_t>>{{9}}, "Single node | Expected: [[9]], Got: " + fmt(result5));

    Node<int32_t>* chain = arena.make(1, arena.make(2, arena.make(3), nullptr), nullptr);
    std::vector<std::vector<int32_t>> result6 = levelOrder(chain);
    check(6, result6 == std::vector<std::vector<int32_t>>{{1}, {2}, {3}},
          "Left-skewed chain | Expected: [[1], [2], [3]], Got: " + fmt(result6));

    return failures > 0 ? 1 : 0;
}
