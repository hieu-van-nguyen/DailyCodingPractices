/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return all paths from the root to leaves.
 *
 * For example, given the tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *
 * Return [[1, 2], [1, 3, 4], [1, 3, 5]].
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <vector>

struct Node {
    const int32_t val;
    const Node* const left;
    const Node* const right;

    explicit Node(int32_t v, const Node* l = nullptr, const Node* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every Node created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    const Node* make(int32_t val, const Node* left = nullptr, const Node* right = nullptr) {
        nodes_.emplace_back(val, left, right);
        return &nodes_.back();
    }

private:
    std::deque<Node> nodes_;
};

static void dfs(const Node* node, std::vector<int32_t>& path, std::vector<std::vector<int32_t>>& paths) {
    if (node == nullptr) {
        return;
    }
    path.push_back(node->val);
    if (node->left == nullptr && node->right == nullptr) {
        paths.push_back(path);
    } else {
        dfs(node->left, path, paths);
        dfs(node->right, path, paths);
    }
    path.pop_back();
}

/**
 * DFS carrying one shared `path` vector: push on the way down, pop on the way back up, and snapshot a copy
 * whenever a leaf (no children) is reached. Visiting left before right yields paths in left-to-right leaf
 * order. An empty tree has no paths.
 *
 * Time Complexity: O(n * h) -- each of up to n leaves copies a path of length up to h
 * Space Complexity: O(h) recursion, plus the output
 */
static std::vector<std::vector<int32_t>> rootToLeafPaths(const Node* root) {
    std::vector<std::vector<int32_t>> paths;
    std::vector<int32_t> path;
    dfs(root, path, paths);
    return paths;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString(): [1, 2, 3], nested as [[1, 2], [1, 3]]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::vector<int32_t>>& values) {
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
    using Paths = std::vector<std::vector<int32_t>>;
    Arena arena;

    //   1
    //  / \
    // 2   3
    //    / \
    //   4   5
    const Node* tree = arena.make(1, arena.make(2), arena.make(3, arena.make(4), arena.make(5)));
    Paths expected1 = {{1, 2}, {1, 3, 4}, {1, 3, 5}};
    Paths result1 = rootToLeafPaths(tree);
    check(1, result1 == expected1, "Prompt example | Expected: " + fmt(expected1) + ", Got: " + fmt(result1));

    Paths result2 = rootToLeafPaths(arena.make(1));
    check(2, result2 == Paths{{1}}, "Single node | Expected: [[1]], Got: " + fmt(result2));

    Paths result3 = rootToLeafPaths(nullptr);
    check(3, result3.empty(), "Empty tree | Expected: [], Got: " + fmt(result3));

    const Node* chain = arena.make(1, arena.make(2, arena.make(3), nullptr), nullptr);
    Paths result4 = rootToLeafPaths(chain);
    check(4, result4 == Paths{{1, 2, 3}}, "Left chain | Expected: [[1, 2, 3]], Got: " + fmt(result4));

    // Each returned path must be its own list -- if the shared working path were added without copying,
    // mutating one would corrupt the others (and they'd all be empty after the final removal).
    Paths result5 = rootToLeafPaths(tree);
    result5[0].push_back(99);
    bool untouched = result5[1] == std::vector<int32_t>{1, 3, 4} && result5[2] == std::vector<int32_t>{1, 3, 5};
    check(5, untouched, "Paths are independent lists | Got: " + fmt(result5));

    return failures > 0 ? 1 : 0;
}
