/*
 * This problem was asked by Google.
 *
 * Given the sequence of keys visited by a postorder traversal of a binary
 * search tree, reconstruct the tree.
 *
 * For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
 * the following tree:
 *
 *     5
 *    / \
 *   3   7
 *  / \   \
 * 2   4   8
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <limits>
#include <memory>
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

/** A tree built by a function: the arena owns the nodes, `root` points into it (nullptr for an empty tree). */
struct BuiltTree {
    Arena arena;
    Node* root = nullptr;
};

// low and high are exclusive bounds; int64 min / max stand in for -infinity / +infinity.
static Node* build(Arena& arena, const std::vector<int32_t>& postorder, int32_t& index, int64_t low, int64_t high) {
    if (index < 0 || !(low < postorder[static_cast<std::size_t>(index)] &&
                       postorder[static_cast<std::size_t>(index)] < high)) {
        return nullptr;
    }
    Node* node = arena.make(postorder[static_cast<std::size_t>(index)]);
    --index;
    node->right = build(arena, postorder, index, node->val, high);
    node->left = build(arena, postorder, index, low, node->val);
    return node;
}

/**
 * Postorder is left, right, root, so the LAST key is the root. Read the sequence backwards (root, then right
 * subtree, then left subtree) and keep an open interval (low, high) that the next key must fall in: a key
 * outside it belongs to some ancestor's other side, so the current subtree ends there. Going right first is
 * essential, because reversed postorder visits the right subtree before the left one.
 *
 * Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
 * over, or a key repeats), std::invalid_argument is thrown. An empty sequence returns an empty tree (nullptr root).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion, h up to n for a skewed tree
 */
static BuiltTree buildBstFromPostorder(const std::vector<int32_t>& postorder) {
    BuiltTree built;
    int32_t index = static_cast<int32_t>(postorder.size()) - 1;
    built.root = build(built.arena, postorder, index, std::numeric_limits<int64_t>::min(),
                       std::numeric_limits<int64_t>::max());
    if (index != -1) {
        throw std::invalid_argument("sequence is not the postorder traversal of a BST");
    }
    return built;
}

static void collectPostorder(const Node* node, std::vector<int32_t>& out) {
    if (node == nullptr) {
        return;
    }
    collectPostorder(node->left, out);
    collectPostorder(node->right, out);
    out.push_back(node->val);
}

static std::vector<int32_t> postorderOf(const Node* node) {
    std::vector<int32_t> result;
    collectPostorder(node, result);
    return result;
}

/** Structure as (val, left, right) tuples, None for an empty child (rendered as a string). */
static std::string toTuple(const Node* node) {
    if (node == nullptr) {
        return "None";
    }
    return "(" + std::to_string(node->val) + ", " + toTuple(node->left) + ", " + toTuple(node->right) + ")";
}

static Node* insert(Arena& arena, Node* root, int32_t val) {
    if (root == nullptr) {
        return arena.make(val);
    }
    if (val < root->val) {
        root->left = insert(arena, root->left, val);
    } else {
        root->right = insert(arena, root->right, val);
    }
    return root;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

static bool throwsIllegalArgument(const std::vector<int32_t>& bad) {
    return throwsAs<std::invalid_argument>([&bad] { buildBstFromPostorder(bad); });
}

int main() {
    std::string result = toTuple(buildBstFromPostorder({2, 4, 3, 8, 7, 5}).root);
    std::string expected = "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))";
    check(1, result == expected, "prompt example | Expected: " + expected + ", Got: " + result);

    check(2, buildBstFromPostorder({}).root == nullptr, "empty sequence -> None");

    result = toTuple(buildBstFromPostorder({7}).root);
    check(3, result == "(7, None, None)", "single key | Got: " + result);

    result = toTuple(buildBstFromPostorder({1, 2, 3}).root);
    expected = "(3, (2, (1, None, None), None), None)";
    check(4, result == expected, "left-skewed chain | Got: " + result);

    result = toTuple(buildBstFromPostorder({3, 2, 1}).root);
    expected = "(1, None, (2, None, (3, None, None)))";
    check(5, result == expected, "right-skewed chain | Got: " + result);

    // Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
    // and compare structure.
    JavaRandom rng(11);
    std::vector<std::string> mismatches;
    for (int round = 0; round < 300; ++round) {
        std::vector<int32_t> pool;
        for (int32_t i = 0; i < 100; ++i) {
            pool.push_back(i);
        }
        shuffle(pool, rng);
        int32_t count = 1 + rng.nextInt(12);
        std::vector<int32_t> keys(pool.begin(), pool.begin() + count);
        Arena originalArena;
        Node* original = nullptr;
        for (int32_t key : keys) {
            original = insert(originalArena, original, key);
        }
        std::vector<int32_t> post = postorderOf(original);
        BuiltTree rebuilt = buildBstFromPostorder(post);
        if (toTuple(rebuilt.root) != toTuple(original)) {
            mismatches.push_back(fmt(keys));
        }
    }
    std::vector<std::string> mismatchHead(
        mismatches.begin(), mismatches.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, mismatches.size())));
    check(6, mismatches.empty(),
          "300 seeded random BSTs round-trip with identical structure | Mismatches: " + fmt(mismatchHead));

    const std::vector<std::vector<int32_t>> bads = {{3, 1, 2}, {1, 1}};
    const std::vector<std::string> names = {"not a BST postorder", "duplicate key"};
    for (std::size_t i = 0; i < bads.size(); ++i) {
        check(7 + static_cast<int>(i), throwsIllegalArgument(bads[i]),
              names[i] + " " + fmt(bads[i]) + " raises IllegalArgumentException");
    }

    const std::vector<int32_t> sequence = {2, 4, 3, 8, 7, 5};
    bool ok = postorderOf(buildBstFromPostorder(sequence).root) == std::vector<int32_t>{2, 4, 3, 8, 7, 5};
    check(9, ok, "the rebuilt tree's postorder is the input");

    return failures > 0 ? 1 : 0;
}
