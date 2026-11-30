/*
 * This problem was asked by Jane Street.
 *
 * Generate a finite, but an arbitrarily large binary tree quickly in O(1).
 *
 * That is, generate() should return a tree whose size is unbounded but
 * finite.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <random>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * A node that knows only its remaining height and creates its children the first time they are accessed.
 * Nothing below a node exists until someone walks there, which is what lets generate() return in O(1)
 * regardless of how large the tree is going to be. A node owns the children it has materialized.
 */
class LazyNode {
public:
    explicit LazyNode(int32_t height) : height_(height) {
        ++created_;
    }

    /** Number of nodes materialized so far (the Python class attribute LazyNode.created). */
    static int64_t created() {
        return created_;
    }

    static void resetCreated() {
        created_ = 0;
    }

    int32_t height() const {
        return height_;
    }

    /** The left child (created and cached on first access), or nullptr for a height-0 leaf. */
    LazyNode* left() {
        if (height_ > 0 && left_ == nullptr) {
            left_ = std::make_unique<LazyNode>(height_ - 1);
        }
        return left_.get();
    }

    /** The right child (created and cached on first access), or nullptr for a height-0 leaf. */
    LazyNode* right() {
        if (height_ > 0 && right_ == nullptr) {
            right_ = std::make_unique<LazyNode>(height_ - 1);
        }
        return right_.get();
    }

private:
    static inline int64_t created_ = 0;    // how many nodes have actually been materialized

    int32_t height_;
    std::unique_ptr<LazyNode> left_;
    std::unique_ptr<LazyNode> right_;
};

/**
 * Chooses the tree's height by counting consecutive heads from a fair coin, then returns only the root; the
 * tree is a complete binary tree of that height whose nodes are built on demand.
 *
 * Every outcome is a finite integer height, so every tree returned is finite (size 2^(height + 1) - 1),
 * yet no height is impossible, so the size is unbounded. The number of coin flips is geometric, so the
 * expected setup cost is O(1) and independent of the tree's size.
 *
 * Note: the expected size of the tree is infinite (a heavy tail), so fully traversing a tree from
 * the default coin is not safe in general; tests inject a seeded coin.
 *
 * coin is a zero-argument supplier returning true for heads.
 *
 * Time Complexity: O(1) expected, independent of the tree's size
 * Space Complexity: O(1) until nodes are accessed
 */
static std::unique_ptr<LazyNode> generate(const std::function<bool()>& coin) {
    int32_t height = 0;
    while (coin()) {
        ++height;
    }
    return std::make_unique<LazyNode>(height);
}

/** generate() with the default fair coin. */
[[maybe_unused]] static std::unique_ptr<LazyNode> generate() {
    std::mt19937_64 engine{std::random_device{}()};
    return generate([&engine] { return (engine() >> 63) != 0; });
}

/**
 * Counts the nodes of a (small enough) tree with an explicit stack, materializing them as it goes.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h)
 */
static int64_t countNodes(LazyNode* root) {
    int64_t count = 0;
    std::vector<LazyNode*> stack;
    stack.push_back(root);
    while (!stack.empty()) {
        LazyNode* node = stack.back();
        stack.pop_back();
        ++count;
        LazyNode* left = node->left();
        if (left != nullptr) {
            stack.push_back(left);
        }
        LazyNode* right = node->right();
        if (right != nullptr) {
            stack.push_back(right);
        }
    }
    return count;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** java.util.Random: the exact 48-bit LCG, so the seeded streams match Java's. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    double nextDouble() {
        const uint64_t high = static_cast<uint64_t>(next(26)) << 27;
        const uint64_t low = static_cast<uint64_t>(next(27));
        return static_cast<double>(high + low) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** A scripted coin; like Python's next(iterator) it fails once the flips run out. */
static std::function<bool()> coinFrom(std::vector<bool> flips) {
    return [flips = std::move(flips), position = static_cast<std::size_t>(0)]() mutable {
        if (position >= flips.size()) {
            throw NoSuchElementException("coin script exhausted");
        }
        return static_cast<bool>(flips[position++]);
    };
}

int main() {
    // Height 3: three heads, then a tail.
    LazyNode::resetCreated();
    std::unique_ptr<LazyNode> root = generate(coinFrom({true, true, true, false}));
    check(1, LazyNode::created() == 1,
          std::format("generate() materializes only the root | Expected: 1, Got: {}", LazyNode::created()));

    LazyNode* left = root->left();
    LazyNode* sameAgain = root->left();
    check(2, LazyNode::created() == 2 && left == sameAgain,
          std::format("children appear on first access and are cached | Expected: created=2, Got: {}",
                      LazyNode::created()));

    int64_t total = countNodes(root.get());
    check(3, total == 15 && LazyNode::created() == 15,
          std::format("full traversal of a height-3 tree | Expected: 15 nodes, Got: {} (created {})", total,
                      LazyNode::created()));

    LazyNode::resetCreated();
    std::unique_ptr<LazyNode> leaf = generate(coinFrom({false}));
    check(4, leaf->left() == nullptr && leaf->right() == nullptr && countNodes(leaf.get()) == 1,
          "height 0 gives a single leaf");

    // Arbitrarily large: 1000 heads in a row still returns instantly with one node, and the tree is exactly
    // 1000 levels deep when walked.
    LazyNode::resetCreated();
    std::vector<bool> flips(1001, false);
    for (std::size_t i = 0; i < 1000; ++i) {
        flips[i] = true;
    }
    std::unique_ptr<LazyNode> deep = generate(coinFrom(flips));
    int64_t createdAtStart = LazyNode::created();
    int32_t depth = 0;
    LazyNode* node = deep.get();
    while (node->left() != nullptr) {
        node = node->left();
        ++depth;
    }
    check(5, createdAtStart == 1 && depth == 1000 && LazyNode::created() == 1001,
          std::format("height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start={}, depth={}",
                      createdAtStart, depth));

    // Live generator path with a seeded coin (deterministic, bounded): every tree must be finite and complete,
    // i.e. size + 1 is a power of two.
    JavaRandom rng(7);
    bool allComplete = true;
    std::set<int64_t> sizes;
    for (int i = 0; i < 50; ++i) {
        int64_t size = countNodes(generate([&rng] { return rng.nextDouble() < 0.5; }).get());
        sizes.insert(size);
        allComplete = allComplete && ((size + 1) & size) == 0;
    }
    std::string sizeText = "[";
    bool first = true;
    for (int64_t size : sizes) {
        sizeText += (first ? "" : ", ") + std::to_string(size);
        first = false;
    }
    sizeText += "]";
    check(6, allComplete, "50 seeded trees are all finite complete trees | sizes: " + sizeText);

    return failures > 0 ? 1 : 0;
}
