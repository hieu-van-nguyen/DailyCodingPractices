/*
 * This problem was asked by Oracle.
 *
 * Given a binary search tree, find the floor and ceiling of a given integer.
 * The floor is the highest element in the tree less than or equal to an
 * integer, while the ceiling is the lowest element in the tree greater than
 * or equal to an integer.
 *
 * If either value does not exist, return std::nullopt.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

struct TreeNode {
    int32_t val;
    TreeNode* left;
    TreeNode* right;

    explicit TreeNode(int32_t v, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

/** Owns every TreeNode created through it (nodes are linked with raw non-owning pointers). */
class Arena {
public:
    TreeNode* make(int32_t val, TreeNode* left = nullptr, TreeNode* right = nullptr) {
        nodes_.push_back(std::make_unique<TreeNode>(val, left, right));
        return nodes_.back().get();
    }

private:
    std::vector<std::unique_ptr<TreeNode>> nodes_;
};

/** The (floor, ceiling) pair; either component is std::nullopt if no such element exists. */
struct FloorCeiling {
    std::optional<int32_t> floor;
    std::optional<int32_t> ceiling;

    bool operator==(const FloorCeiling& other) const = default;
};

/**
 * Walk down from the root once, remembering the best candidate seen. For the floor (the largest value
 * <= x): at a node with val <= x, the node is a candidate, and anything better must be larger, so go
 * right; at a node with val > x, the node is too big, so go left. The ceiling is the mirror image. Both
 * searches share the same descent, so one pass finds both, and an exact match ends it early
 * (floor = ceiling = x).
 *
 * Returns (floor, ceiling); either is std::nullopt if no such element exists. The query may be any double (the
 * tree holds ints, so a non-integral x simply has no exact match).
 *
 * Time Complexity: O(h), h = height of the tree
 * Space Complexity: O(1)
 */
static FloorCeiling floorAndCeiling(const TreeNode* root, double x) {
    std::optional<int32_t> floorValue;
    std::optional<int32_t> ceilingValue;
    const TreeNode* node = root;
    while (node != nullptr) {
        if (node->val == x) {
            return FloorCeiling{node->val, node->val};
        }
        if (node->val < x) {
            floorValue = node->val;
            node = node->right;
        } else {
            ceilingValue = node->val;
            node = node->left;
        }
    }
    return FloorCeiling{floorValue, ceilingValue};
}

/** Plain BST insertion (used to build test trees); duplicates are ignored. */
static TreeNode* insert(Arena& arena, TreeNode* root, int32_t value) {
    if (root == nullptr) {
        return arena.make(value);
    }
    TreeNode* node = root;
    while (true) {
        if (value == node->val) {
            return root;
        }
        if (value < node->val) {
            if (node->left == nullptr) {
                node->left = arena.make(value);
                return root;
            }
            node = node->left;
        } else {
            if (node->right == nullptr) {
                node->right = arena.make(value);
                return root;
            }
            node = node->right;
        }
    }
}

/** Independent oracle: flatten the tree in order and scan the sorted values. */
static FloorCeiling floorAndCeilingBySorting(const TreeNode* root, double x) {
    std::vector<int32_t> values;
    std::vector<const TreeNode*> stack;
    const TreeNode* node = root;
    while (!stack.empty() || node != nullptr) {
        while (node != nullptr) {
            stack.push_back(node);
            node = node->left;
        }
        node = stack.back();
        stack.pop_back();
        values.push_back(node->val);
        node = node->right;
    }
    std::optional<int32_t> below;
    std::optional<int32_t> above;
    for (int32_t v : values) {
        if (v <= x && (!below.has_value() || v > *below)) {
            below = v;
        }
        if (v >= x && (!above.has_value() || v < *above)) {
            above = v;
        }
    }
    return FloorCeiling{below, above};
}

// --- Test Suite ---

/** java.util.Random's exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" overflow test, evaluated with wrap-around on the unsigned type.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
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

/** Collections.shuffle(list, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rng) {
    for (std::size_t i = list.size(); i > 1; --i) {
        std::swap(list[i - 1], list[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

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

static std::string fmt(const std::optional<int32_t>& value) {
    return value.has_value() ? std::to_string(*value) : "null";
}

/** Java record toString form: FloorCeiling[floor=8, ceiling=8]. */
static std::string fmt(const FloorCeiling& fc) {
    return "FloorCeiling[floor=" + fmt(fc.floor) + ", ceiling=" + fmt(fc.ceiling) + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static FloorCeiling fc(std::optional<int32_t> floorValue, std::optional<int32_t> ceilingValue) {
    return FloorCeiling{floorValue, ceilingValue};
}

int main() {
    Arena arena;
    TreeNode* root = nullptr;
    for (int32_t value : {8, 3, 10, 1, 6, 14, 4, 7, 13}) {
        root = insert(arena, root, value);
    }

    const std::vector<int32_t> xs = {8, 5, 2, 0, 15, 11, 14, 1, -100, 9};
    const std::vector<FloorCeiling> expecteds = {
        fc(8, 8),              // exact match
        fc(4, 6),
        fc(1, 3),
        fc(std::nullopt, 1),   // below everything: no floor
        fc(14, std::nullopt),  // above everything: no ceiling
        fc(10, 13),
        fc(14, 14),
        fc(1, 1),
        fc(std::nullopt, 1),
        fc(8, 10),
    };
    int testNumber = 0;
    for (std::size_t i = 0; i < xs.size(); ++i) {
        ++testNumber;
        FloorCeiling result = floorAndCeiling(root, xs[i]);
        check(testNumber, result == expecteds[i],
              std::format("x={} | Expected: {}, Got: {}", xs[i], fmt(expecteds[i]), fmt(result)));
    }

    ++testNumber;
    check(testNumber, floorAndCeiling(nullptr, 5) == fc(std::nullopt, std::nullopt), "empty tree");
    ++testNumber;
    TreeNode* single = arena.make(5);
    bool ok = floorAndCeiling(single, 5) == fc(5, 5) && floorAndCeiling(single, 4) == fc(std::nullopt, 5) &&
              floorAndCeiling(single, 6) == fc(5, std::nullopt);
    check(testNumber, ok, "single-node tree");

    ++testNumber;
    JavaRandom rng(122);
    std::vector<int32_t> bad;
    for (int round = 0; round < 300; ++round) {
        Arena roundArena;
        TreeNode* tree = nullptr;
        std::vector<int32_t> pool;
        for (int32_t v = -20; v < 40; ++v) {
            pool.push_back(v);
        }
        shuffle(pool, rng);
        int32_t count = rng.nextInt(16);
        for (int32_t i = 0; i < count; ++i) {
            tree = insert(roundArena, tree, pool[static_cast<std::size_t>(i)]);
        }
        for (int32_t x = -23; x < 43; ++x) {
            if (!(floorAndCeiling(tree, x) == floorAndCeilingBySorting(tree, x))) {
                bad.push_back(x);
            }
        }
    }
    std::vector<int32_t> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())));
    check(testNumber, bad.empty(),
          "300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: " +
              fmt(badHead));

    ++testNumber;
    Arena deepArena;
    TreeNode* deep = deepArena.make(0);
    TreeNode* node = deep;
    for (int32_t value = 1; value < 100'000; ++value) {
        node->right = deepArena.make(value);
        node = node->right;
    }
    check(testNumber, floorAndCeiling(deep, 77'777.5) == fc(77'777, 77'778),
          "a 100000-node degenerate (linked-list shaped) tree is searched without recursion");

    return failures > 0 ? 1 : 0;
}
