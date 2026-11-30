/*
 * This problem was asked by Yelp.
 *
 * The horizontal distance of a binary tree node describes how far left or
 * right the node will be when the tree is printed out.
 *
 * More rigorously, we can define it as follows:
 *
 * - The horizontal distance of the root is 0.
 * - The horizontal distance of a left child is hd(parent) - 1.
 * - The horizontal distance of a right child is hd(parent) + 1.
 *
 * For example, for the following tree, hd(1) = -2, and hd(6) = 0.
 *
 *              5
 *           /     \
 *         3         7
 *       /  \      /   \
 *     1     4    6     9
 *    /                /
 *   0                8
 *
 * The bottom view of a tree, then, consists of the lowest node at each
 * horizontal distance. If there are two nodes at the same depth and
 * horizontal distance, either is acceptable.
 *
 * For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].
 *
 * Given the root to a binary tree, return its bottom view.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <memory>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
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

struct Entry {
    const Node* node;
    int32_t distance;
};

/**
 * Breadth-first traversal, tracking each node's horizontal distance. Levels are visited from the top down,
 * so simply overwriting the entry for a distance with every newer node leaves the deepest node there. When
 * two nodes tie on depth and distance, the one later in left-to-right order wins (in the prompt's tree that
 * is 6, not 4, matching the prompt's sample output; either is acceptable). The result lists the values from
 * the leftmost distance to the rightmost.
 *
 * Time Complexity: O(n + w log w) for w distinct distances (the sorted map)
 * Space Complexity: O(n)
 */
static std::vector<int32_t> bottomView(const Node* root) {
    std::vector<int32_t> result;
    if (root == nullptr) {
        return result;
    }

    std::map<int32_t, int32_t> lowest;
    std::deque<Entry> queue;
    queue.push_back(Entry{root, 0});
    while (!queue.empty()) {
        Entry entry = queue.front();
        queue.pop_front();
        lowest[entry.distance] = entry.node->val;
        if (entry.node->left != nullptr) {
            queue.push_back(Entry{entry.node->left, entry.distance - 1});
        }
        if (entry.node->right != nullptr) {
            queue.push_back(Entry{entry.node->right, entry.distance + 1});
        }
    }
    for (const auto& [distance, value] : lowest) {
        result.push_back(value);
    }
    return result;
}

static void walk(const Node* node, int32_t distance, int32_t depth,
                 std::map<int32_t, std::vector<std::pair<int32_t, int32_t>>>& byDistance) {
    if (node == nullptr) {
        return;
    }
    byDistance[distance].push_back({depth, node->val});
    walk(node->left, distance - 1, depth + 1, byDistance);
    walk(node->right, distance + 1, depth + 1, byDistance);
}

using IntSet = std::set<int32_t>;

/**
 * Independent oracle: for every horizontal distance, ALL values at the maximum depth (a DFS records
 * (distance, depth, value) for every node). Returns the list of those sets ordered by distance.
 */
static std::vector<IntSet> acceptableBottomViews(const Node* root) {
    std::map<int32_t, std::vector<std::pair<int32_t, int32_t>>> byDistance;
    walk(root, 0, 0, byDistance);
    std::vector<IntSet> views;
    for (const auto& [distance, entries] : byDistance) {
        int32_t deepest = INT32_MIN;
        for (const auto& e : entries) {
            deepest = std::max(deepest, e.first);
        }
        IntSet values;
        for (const auto& e : entries) {
            if (e.first == deepest) {
                values.insert(e.second);
            }
        }
        views.push_back(values);
    }
    return views;
}

// --- Test Suite ---

/** java.util.Random's exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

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

static std::string fmt(const IntSet& values) {
    std::string out = "[";
    bool first = true;
    for (int32_t value : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(value);
    }
    return out + "]";
}

static std::string fmt(const std::vector<IntSet>& sets) {
    std::string out = "[";
    for (std::size_t i = 0; i < sets.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(sets[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static int32_t nextLabel = 0;

static Node* randomTree(JavaRandom& rng, Arena& arena, int32_t depth) {
    if (depth == 0 || rng.nextDouble() < 0.3) {
        return nullptr;
    }
    int32_t label = nextLabel++;
    Node* left = randomTree(rng, arena, depth - 1);
    Node* right = randomTree(rng, arena, depth - 1);
    return arena.make(label, left, right);
}

int main() {
    Arena arena;
    Node* tree = arena.make(5,
                            arena.make(3, arena.make(1, arena.make(0), nullptr), arena.make(4)),
                            arena.make(7, arena.make(6), arena.make(9, arena.make(8), nullptr)));
    std::vector<int32_t> result = bottomView(tree);
    check(1, result == std::vector<int32_t>{0, 1, 3, 6, 8, 9},
          "prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: " + fmt(result));

    std::vector<IntSet> acceptable = acceptableBottomViews(tree);
    bool ok = acceptable == std::vector<IntSet>{IntSet{0}, IntSet{1}, IntSet{3}, IntSet{4, 6}, IntSet{8}, IntSet{9}};
    check(2, ok, "the tie at distance 0 is between 4 and 6 (oracle) | Got: " + fmt(acceptable));

    check(3, bottomView(nullptr).empty(), "empty tree");
    check(4, bottomView(arena.make(1)) == std::vector<int32_t>{1}, "single node");

    Node* leftChain = arena.make(1, arena.make(2, arena.make(3), nullptr), nullptr);
    check(5, bottomView(leftChain) == std::vector<int32_t>{3, 2, 1},
          "left chain is one node per distance | Got: " + fmt(bottomView(leftChain)));

    // 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
    // all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
    Node* crossing = arena.make(1, arena.make(2, nullptr, arena.make(4)), arena.make(3, arena.make(5), nullptr));
    result = bottomView(crossing);
    check(6, result == std::vector<int32_t>{2, 5, 3},
          "deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: " + fmt(result));

    JavaRandom rng(38);
    int bad = 0;
    for (int round = 0; round < 300; ++round) {
        Arena roundArena;
        Node* root = randomTree(rng, roundArena, 5);
        std::vector<int32_t> view = bottomView(root);
        std::vector<IntSet> expectedSets = acceptableBottomViews(root);
        bool good = view.size() == expectedSets.size();
        for (std::size_t i = 0; good && i < view.size(); ++i) {
            good = expectedSets[i].contains(view[i]);
        }
        if (!good) {
            ++bad;
        }
    }
    check(7, bad == 0, std::format("300 seeded random trees: every distance holds a deepest node | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
