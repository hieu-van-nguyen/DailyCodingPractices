/*
 * This question was asked by Apple.
 *
 * Given a binary tree, find a minimum path sum from root to a leaf.
 *
 * For example, the minimum path in this tree is [10, 5, 1, -1], which has
 * sum 15.
 *
 *   10
 *  /  \
 * 5    5
 *  \     \
 *    2    1
 *        /
 *      -1
 */

#include <cstdint>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

struct Node {
    int32_t val;
    Node* left;
    Node* right;

    explicit Node(int32_t v, Node* l = nullptr, Node* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every Node created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    Node* make(int32_t val, Node* left = nullptr, Node* right = nullptr) {
        nodes_.push_back(std::make_unique<Node>(val, left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<Node>> nodes_;
};

/** The (sum, path) answer; `sum` is std::nullopt (Java null) and `path` empty for an empty tree. */
struct Result {
    std::optional<int64_t> sum;
    std::vector<int32_t> path;

    bool operator==(const Result&) const = default;
};

/** Math.addExact for longs: throws std::overflow_error instead of wrapping. */
static int64_t addExact(int64_t x, int64_t y) {
    int64_t result = 0;
    if (__builtin_add_overflow(x, y, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

static Result best(const Node* node) {
    if (node->left == nullptr && node->right == nullptr) {
        return Result{static_cast<int64_t>(node->val), {node->val}};
    }
    std::optional<Result> chosen;
    for (const Node* child : {node->left, node->right}) {
        if (child != nullptr) {
            Result option = best(child);
            if (!chosen.has_value() || *option.sum < *chosen->sum) {
                chosen = std::move(option);
            }
        }
    }
    std::vector<int32_t> path;
    path.push_back(node->val);
    path.insert(path.end(), chosen->path.begin(), chosen->path.end());
    return Result{addExact(static_cast<int64_t>(node->val), *chosen->sum), std::move(path)};
}

/**
 * A leaf is a node with no children (an internal node with one child is not a leaf, so a path can't stop
 * there). Recursively, the best path from a node is its value followed by the cheaper of its children's best
 * paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path), or (nullopt, [])
 * for an empty tree. Sums are int64_t added with addExact.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion depth
 */
static Result minRootToLeafPath(const Node* root) {
    if (root == nullptr) {
        return Result{std::nullopt, {}};
    }
    return best(root);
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
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

static std::string show(const Result& r) {
    return "(" + (r.sum.has_value() ? std::to_string(*r.sum) : std::string("null")) + ", " + fmt(r.path) + ")";
}

int main() {
    Arena arena;

    //   10
    //  /  \
    // 5    5
    //  \     \
    //   2     1
    //        /
    //      -1
    Node* tree = arena.make(10, arena.make(5, nullptr, arena.make(2)),
                            arena.make(5, nullptr, arena.make(1, arena.make(-1), nullptr)));
    Result result = minRootToLeafPath(tree);
    check(1, result == Result{15, {10, 5, 1, -1}},
          "prompt example | Expected: (15, [10, 5, 1, -1]), Got: " + show(result));

    result = minRootToLeafPath(arena.make(4));
    check(2, result == Result{4, {4}}, "single node | Expected: (4, [4]), Got: " + show(result));

    result = minRootToLeafPath(nullptr);
    check(3, result == Result{std::nullopt, {}}, "empty tree | Expected: (None, []), Got: " + show(result));

    // The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
    // which looks cheaper than 1+9) is not allowed because the root is not a leaf.
    Node* oneChild = arena.make(1, arena.make(9), nullptr);
    result = minRootToLeafPath(oneChild);
    check(4, result == Result{10, {1, 9}},
          "node with one child is not a leaf | Expected: (10, [1, 9]), Got: " + show(result));

    // Negative values make a longer path cheaper than a shorter one.
    Node* negative = arena.make(0, arena.make(1), arena.make(5, arena.make(-10), nullptr));
    result = minRootToLeafPath(negative);
    check(5, result == Result{-5, {0, 5, -10}},
          "longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: " + show(result));

    Node* skewed = arena.make(3, arena.make(2, arena.make(1), nullptr), nullptr);
    result = minRootToLeafPath(skewed);
    check(6, result == Result{6, {3, 2, 1}}, "left-skewed chain | Expected: (6, [3, 2, 1]), Got: " + show(result));

    return failures > 0 ? 1 : 0;
}
