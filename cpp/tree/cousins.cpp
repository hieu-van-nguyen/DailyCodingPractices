/*
 * This problem was asked by Yext.
 *
 * Two nodes in a binary tree can be called cousins if they are on the same
 * level of the tree but have different parents. For example, in the
 * following diagram 4 and 6 are cousins.
 *
 *     1
 *    / \
 *   2   3
 *  / \   \
 * 4   5   6
 *
 * Given a binary tree and a particular node, find all cousins of that node.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

struct TreeNode {
    const int32_t val;
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int32_t v, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every TreeNode created through it; nodes link to each other with raw non-owning pointers. */
class Arena {
public:
    TreeNode* make(int32_t val, TreeNode* left = nullptr, TreeNode* right = nullptr) {
        nodes_.push_back(std::make_unique<TreeNode>(val, left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<TreeNode>> nodes_;
};

/**
 * Level-order (breadth-first) search that remembers each node's parent. Process the tree one level at a time;
 * when the level containing {@code target} is reached, its cousins are all the other nodes of that level whose
 * parent is not target's parent. The search stops as soon as that level is complete, so deeper levels are
 * never visited.
 *
 * {@code target} is a node of the tree, matched by identity (so equal values elsewhere in the tree are not
 * confused with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are
 * returned left to right. Throws std::invalid_argument if the node is not in the tree.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), w = the widest level
 */
static std::vector<TreeNode*> findCousins(TreeNode* root, const TreeNode* target) {
    std::vector<TreeNode*> level;
    std::vector<TreeNode*> parents;
    if (root != nullptr) {
        level.push_back(root);
        parents.push_back(nullptr);
    }
    while (!level.empty()) {
        TreeNode* targetParent = nullptr;
        bool found = false;
        for (size_t i = 0; i < level.size(); i++) {
            if (level[i] == target) {
                found = true;
                targetParent = parents[i];
                break;
            }
        }
        if (found) {
            std::vector<TreeNode*> cousins;
            for (size_t i = 0; i < level.size(); i++) {
                if (level[i] != target && parents[i] != targetParent) {
                    cousins.push_back(level[i]);
                }
            }
            return cousins;
        }
        std::vector<TreeNode*> nextLevel;
        std::vector<TreeNode*> nextParents;
        for (TreeNode* node : level) {
            for (TreeNode* child : {node->left, node->right}) {
                if (child != nullptr) {
                    nextLevel.push_back(child);
                    nextParents.push_back(node);
                }
            }
        }
        level = std::move(nextLevel);
        parents = std::move(nextParents);
    }
    throw std::invalid_argument("target is not in the tree");
}

struct Info {
    const TreeNode* parent;
    int32_t depth;
};

static void walk(TreeNode* node, const TreeNode* parent, int32_t depth,
                 std::unordered_map<const TreeNode*, Info>& info) {
    if (node == nullptr) {
        return;
    }
    info.emplace(node, Info{parent, depth});
    walk(node->left, node, depth + 1, info);
    walk(node->right, node, depth + 1, info);
}

/** Independent oracle: record every node's depth and parent with a recursive walk, then filter. */
static std::vector<TreeNode*> findCousinsByDepthMap(TreeNode* root, const TreeNode* target) {
    std::unordered_map<const TreeNode*, Info> info;
    walk(root, nullptr, 0, info);
    auto targetIt = info.find(target);
    if (targetIt == info.end()) {
        throw std::invalid_argument("target is not in the tree");
    }
    const Info targetInfo = targetIt->second;
    std::vector<TreeNode*> result;
    for (const auto& [node, other] : info) {
        if (other.depth == targetInfo.depth && other.parent != targetInfo.parent && node != target) {
            result.push_back(const_cast<TreeNode*>(node));
        }
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's exact java.util.Random 48-bit LCG. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits;
        int32_t val;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val)
                                      + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Sorted node values. */
static std::vector<int32_t> values(const std::vector<TreeNode*>& nodes) {
    std::vector<int32_t> out;
    for (const TreeNode* node : nodes) {
        out.push_back(node->val);
    }
    std::sort(out.begin(), out.end());
    return out;
}

static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        out += (i > 0 ? ", " : "") + std::to_string(items[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        out += (i > 0 ? ", " : "") + items[i];
    }
    return out + "]";
}

static std::unordered_set<const TreeNode*> identitySet(const std::vector<TreeNode*>& nodes) {
    return {nodes.begin(), nodes.end()};
}

int main() {
    Arena arena;
    TreeNode* n4 = arena.make(4);
    TreeNode* n5 = arena.make(5);
    TreeNode* n6 = arena.make(6);
    TreeNode* n2 = arena.make(2, n4, n5);
    TreeNode* n3 = arena.make(3, nullptr, n6);
    TreeNode* root = arena.make(1, n2, n3);

    check(1, values(findCousins(root, n4)) == std::vector<int32_t>{6},
          "prompt example: 4 and 6 are cousins | Got: " + fmt(values(findCousins(root, n4))));
    check(2, values(findCousins(root, n6)) == std::vector<int32_t>{4, 5}, "6's cousins are 4 and 5");
    check(3, values(findCousins(root, n5)) == std::vector<int32_t>{6}, "5's cousin is 6; its sibling 4 is not");
    check(4, findCousins(root, n2).empty() && findCousins(root, n3).empty(), "2 and 3 are siblings, not cousins");
    check(5, findCousins(root, root).empty(), "the root has no cousins");
    {
        std::vector<int32_t> leftToRight;
        for (const TreeNode* node : findCousins(root, n6)) {
            leftToRight.push_back(node->val);
        }
        check(6, leftToRight == std::vector<int32_t>{4, 5}, "cousins come out left to right");
    }

    TreeNode* leaf = arena.make(1);
    check(7, findCousins(leaf, leaf).empty(), "single-node tree");

    TreeNode* stranger = arena.make(4);
    std::vector<std::string> errors;
    for (TreeNode* tree : {root, static_cast<TreeNode*>(nullptr)}) {
        try {
            findCousins(tree, stranger);
            errors.push_back("accepted");
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(8, errors.empty(),
          "a node that is not in the tree (even one with an equal value) raises IllegalArgumentException");

    TreeNode* a = arena.make(7);
    TreeNode* b = arena.make(7);
    TreeNode* twinRoot = arena.make(0, arena.make(1, a, nullptr), arena.make(2, b, nullptr));
    std::vector<TreeNode*> forA = findCousins(twinRoot, a);
    std::vector<TreeNode*> forB = findCousins(twinRoot, b);
    bool ok = forA.size() == 1 && forA[0] == b && forB.size() == 1 && forB[0] == a;
    check(9, ok, "nodes with equal values are told apart by identity");

    JavaRandom rng(106);
    std::vector<std::string> bad;
    int nonempty = 0;
    for (int round = 0; round < 400; round++) {
        Arena roundArena;
        int32_t size = 1 + rng.nextInt(14);
        std::vector<TreeNode*> nodes;
        TreeNode* treeRoot = nullptr;
        for (int32_t value = 0; value < size; value++) {
            TreeNode* node = roundArena.make(value);
            nodes.push_back(node);
            if (treeRoot == nullptr) {
                treeRoot = node;
                continue;
            }
            while (true) {
                TreeNode* parent = nodes[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(nodes.size()) - 1))];
                bool left = rng.nextBoolean();
                if ((left ? parent->left : parent->right) == nullptr) {
                    if (left) {
                        parent->left = node;
                    } else {
                        parent->right = node;
                    }
                    break;
                }
            }
        }
        for (TreeNode* node : nodes) {
            std::vector<TreeNode*> found = findCousins(treeRoot, node);
            if (!found.empty()) {
                nonempty++;
            }
            std::vector<TreeNode*> oracle = findCousinsByDepthMap(treeRoot, node);
            if (found.size() != oracle.size() || identitySet(found) != identitySet(oracle)) {
                bad.push_back(std::to_string(node->val) + "->" + fmt(values(found)));
            }
        }
    }
    ok = bad.empty() && nonempty > 200;
    check(10, ok,
          std::format("every node of 400 seeded random trees matches the depth-map oracle ({} non-empty answers)"
                      " | Bad: {}",
                      nonempty, fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size()))))));

    return failures > 0 ? 1 : 0;
}
