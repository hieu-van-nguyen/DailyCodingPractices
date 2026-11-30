/*
 * This problem was asked by Amazon.
 *
 * A tree is symmetric if its data and shape remain unchanged when it is
 * reflected about the root node. The following tree is an example:
 *
 *         4
 *       / | \
 *     3   5   3
 *   /           \
 * 9              9
 *
 * Given a k-ary tree, determine whether it is symmetric
 */

#include <cstdint>
#include <deque>
#include <format>
#include <initializer_list>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/** A k-ary tree node: a value and an ordered list of children (non-owning links; nodes live in a TreeArena). */
struct Node {
    int32_t val;
    std::vector<Node*> children;

    explicit Node(int32_t v, std::vector<Node*> kids = {}) : val(v), children(std::move(kids)) {}
};

/** Owns every node created through it (pointers stay valid because std::deque never relocates elements). */
class TreeArena {
public:
    Node* make(int32_t val, std::vector<Node*> kids = {}) {
        nodes_.emplace_back(val, std::move(kids));
        return &nodes_.back();
    }

private:
    std::deque<Node> nodes_;
};

/**
 * Reflecting a tree reverses the order of every node's children, at every level. The tree is symmetric when
 * that reflection gives back an equal tree, which means: the first child's subtree mirrors the last child's,
 * the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk matching pairs of
 * nodes with a stack: a pair must have the same value and the same number of children, and then child i of one
 * pairs with child (m - 1 - i) of the other. The root is paired with itself.
 *
 * A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
 * (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
 * (nullptr) is symmetric.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) worst case for the stack
 */
static bool isSymmetric(const Node* root) {
    if (root == nullptr) {
        return true;
    }

    std::vector<std::pair<const Node*, const Node*>> stack;
    stack.emplace_back(root, root);
    while (!stack.empty()) {
        auto [a, b] = stack.back();
        stack.pop_back();
        if (a->val != b->val || a->children.size() != b->children.size()) {
            return false;
        }
        size_t count = a->children.size();
        for (size_t i = 0; i < count; ++i) {
            stack.emplace_back(a->children[i], b->children[count - 1 - i]);
        }
    }
    return true;
}

/** Independent oracle: the reflected tree as a string, value(children reflected in reverse order). */
static std::string mirrorShape(const Node* node) {
    if (node == nullptr) {
        return "None";
    }
    std::string sb;
    sb += '(';
    sb += std::to_string(node->val);
    sb += ", (";
    for (size_t i = node->children.size(); i > 0; --i) {
        sb += mirrorShape(node->children[i - 1]);
        sb += ',';
    }
    sb += "))";
    return sb;
}

static std::string plainShape(const Node* node) {
    if (node == nullptr) {
        return "None";
    }
    std::string sb;
    sb += '(';
    sb += std::to_string(node->val);
    sb += ", (";
    for (const Node* child : node->children) {
        sb += plainShape(child);
        sb += ',';
    }
    sb += "))";
    return sb;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {  // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps in Java.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                uint32_t wrapped = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(wrapped) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    double nextDouble() {
        int64_t hi = static_cast<int64_t>(next(26)) << 27;
        int64_t lo = next(27);
        return static_cast<double>(hi + lo) * 0x1.0p-53;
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

static TreeArena arena;

static Node* n(int32_t val, std::initializer_list<Node*> kids = {}) {
    return arena.make(val, std::vector<Node*>(kids));
}

static Node* reflect(const Node* node) {
    std::vector<Node*> kids;
    for (size_t i = node->children.size(); i > 0; --i) {
        kids.push_back(reflect(node->children[i - 1]));
    }
    return arena.make(node->val, std::move(kids));
}

static Node* randomTree(JavaRandom& rng, int depth, bool symmetric) {
    int32_t count = depth > 0 ? rng.nextInt(4) : 0;
    std::vector<Node*> kids;
    for (int32_t i = 0; i < count; ++i) {
        kids.push_back(randomTree(rng, depth - 1, false));
    }
    if (symmetric && !kids.empty()) {
        std::vector<Node*> half(kids.begin(), kids.begin() + static_cast<std::ptrdiff_t>(kids.size() / 2));
        std::vector<Node*> combined = half;
        if (kids.size() % 2 == 1) {
            int32_t middle = rng.nextInt(3);
            combined.push_back(arena.make(middle));
        }
        for (size_t i = half.size(); i > 0; --i) {
            combined.push_back(reflect(half[i - 1]));
        }
        kids = std::move(combined);
    }
    int32_t val = rng.nextInt(3);
    return arena.make(val, std::move(kids));
}

int main() {
    Node* promptTree = n(4, {n(3, {n(9)}), n(5), n(3, {n(9)})});
    check(1, isSymmetric(promptTree), "prompt example | Expected: true");

    check(2, isSymmetric(nullptr) && isSymmetric(n(1)), "empty tree and a single node");

    Node* differentValue = n(4, {n(3, {n(9)}), n(5), n(3, {n(8)})});
    check(3, !isSymmetric(differentValue), "mirrored positions hold different data | Expected: false");

    Node* differentShape = n(4, {n(3, {n(9)}), n(5), n(3)});
    check(4, !isSymmetric(differentShape), "mirrored nodes have different shapes | Expected: false");

    bool ok = isSymmetric(n(4, {n(3), n(5, {n(1), n(1)}), n(3)})) &&
              !isSymmetric(n(4, {n(3), n(5, {n(1), n(2)}), n(3)}));
    check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)");

    check(6, !isSymmetric(n(1, {n(2), n(3)})), "children 2 and 3 do not mirror each other | Expected: false");
    check(7, isSymmetric(n(1, {n(2), n(2), n(2), n(2)})), "four equal children | Expected: true");

    Node* chain = n(0);
    Node* node = chain;
    for (int32_t i = 1; i < 5000; ++i) {
        Node* child = n(i);
        node->children.push_back(child);
        node = child;
    }
    check(8, isSymmetric(chain), "a 5000-deep chain of single children needs no recursion");

    JavaRandom rng(56);
    std::vector<std::string> bad;
    bool sawTrue = false;
    bool sawFalse = false;
    for (int round = 0; round < 400; ++round) {
        bool wantSymmetric = rng.nextDouble() < 0.5;
        Node* tree = randomTree(rng, 3, wantSymmetric);
        bool result = isSymmetric(tree);
        (result ? sawTrue : sawFalse) = true;
        if (result != (mirrorShape(tree) == plainShape(tree))) {
            bad.push_back(plainShape(tree));
        }
    }
    ok = bad.empty() && sawTrue && sawFalse;
    std::string badText = "[";
    if (!bad.empty()) {
        badText += bad.front();
    }
    badText += "]";
    check(9, ok,
          "400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: " +
              badText);

    return failures > 0 ? 1 : 0;
}
