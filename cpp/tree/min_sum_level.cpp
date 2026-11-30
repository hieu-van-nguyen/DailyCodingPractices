/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return the level of the tree with minimum sum.
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <iostream>
#include <limits>
#include <memory>
#include <optional>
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

/**
 * Level-order traversal, summing each level as it is drained. Levels are numbered from 0 at the root. Node
 * values may be negative, so a deeper level can easily beat a shallower one. On a tie the shallowest level is
 * returned. An empty tree has no levels, so returns std::nullopt (Java null). Level sums are accumulated in an
 * int64_t, which cannot overflow for any tree that fits in memory.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), where w is the maximum width of the tree
 */
static std::optional<int32_t> minSumLevel(const Node* root) {
    if (root == nullptr) {
        return std::nullopt;
    }

    int32_t bestLevel = 0;
    std::optional<int64_t> bestSum;
    int32_t level = 0;
    std::deque<const Node*> queue;
    queue.push_back(root);
    while (!queue.empty()) {
        int64_t levelSum = 0;
        for (std::size_t remaining = queue.size(); remaining > 0; --remaining) {
            const Node* node = queue.front();
            queue.pop_front();
            levelSum += node->val;
            if (node->left != nullptr) {
                queue.push_back(node->left);
            }
            if (node->right != nullptr) {
                queue.push_back(node->right);
            }
        }
        if (!bestSum.has_value() || levelSum < *bestSum) {
            bestLevel = level;
            bestSum = levelSum;
        }
        ++level;
    }

    return bestLevel;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Integer toString with null for an empty optional. */
static std::string str(const std::optional<int32_t>& value) {
    return value.has_value() ? std::to_string(*value) : std::string("null");
}

int main() {
    Arena arena;

    const std::vector<std::string> names = {
        "minimum at the root",                      // sums by level: [1, 5, 9]
        "negative values, middle level wins",       // sums by level: [10, -3, -2]
        "deepest level wins",                       // sums by level: [1, -2, -9]
        "tie returns shallowest",                   // sums by level: [2, 2]
        "empty tree",
        "single node",
    };
    const std::vector<Node*> trees = {
        arena.make(1, arena.make(2, arena.make(4), arena.make(5)), arena.make(3)),
        arena.make(10, arena.make(-5, arena.make(-3), nullptr), arena.make(2, arena.make(1), nullptr)),
        arena.make(1, arena.make(-2, arena.make(-9), nullptr), nullptr),
        arena.make(2, arena.make(1), arena.make(1)),
        nullptr,
        arena.make(7),
    };
    const std::vector<std::optional<int32_t>> expected = {0, 1, 2, 0, std::nullopt, 0};

    int number = 0;
    for (std::size_t i = 0; i < trees.size(); ++i) {
        ++number;
        std::optional<int32_t> result = minSumLevel(trees[i]);
        bool ok = result == expected[i];
        check(number, ok, names[i] + " | Expected: " + str(expected[i]) + ", Got: " + str(result));
    }

    // Extreme values: level sums beyond the int range must not wrap around.
    ++number;
    constexpr int32_t kIntMax = std::numeric_limits<int32_t>::max();
    constexpr int32_t kIntMin = std::numeric_limits<int32_t>::min();
    Node* wide = arena.make(0, arena.make(kIntMax), arena.make(kIntMax));
    Node* extremeLow = arena.make(0, arena.make(kIntMin, arena.make(kIntMin), arena.make(kIntMin)), arena.make(kIntMin));
    std::optional<int32_t> highResult = minSumLevel(wide);
    std::optional<int32_t> lowResult = minSumLevel(extremeLow);
    check(number, highResult.has_value() && *highResult == 0 && lowResult.has_value() && *lowResult == 1,
          "sums beyond the int range do not overflow | Got: " + str(highResult) + ", " + str(lowResult));

    return failures > 0 ? 1 : 0;
}
