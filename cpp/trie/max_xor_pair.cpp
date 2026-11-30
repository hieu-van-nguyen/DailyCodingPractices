/*
 * This problem was asked by Salesforce.
 *
 * Given an array of integers, find the maximum XOR of any two elements
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Trie node with a child for bit 0 and one for bit 1 (non-owning links into an arena). */
struct Node {
    std::array<Node*, 2> child{nullptr, nullptr};
};

void insert(std::deque<Node>& arena, Node* root, int64_t x, int bits) {
    Node* node = root;
    for (int shift = bits - 1; shift >= 0; shift--) {
        const auto bit = static_cast<size_t>((x >> shift) & 1);
        if (node->child[bit] == nullptr) {
            arena.emplace_back();
            node->child[bit] = &arena.back();
        }
        node = node->child[bit];
    }
}

int64_t bestPartnerXor(const Node* root, int64_t x, int bits) {
    const Node* node = root;
    int64_t result = 0;
    for (int shift = bits - 1; shift >= 0; shift--) {
        const auto bit = static_cast<size_t>((x >> shift) & 1);
        if (node->child[1 - bit] != nullptr) {
            result |= int64_t{1} << shift;
            node = node->child[1 - bit];
        } else {
            node = node->child[bit];
        }
    }
    return result;
}

}  // namespace

/**
 * Binary trie. Insert every number as a fixed-width string of bits, most significant bit first. To find the
 * best partner for x, walk down the trie and at each level prefer the child holding the OPPOSITE bit (it makes
 * that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the same bit only when the
 * opposite one doesn't exist. The best XOR over all x is the answer.
 *
 * The two elements must be different positions of the array (equal values at two positions XOR to 0).
 * Fewer than two elements (an empty or one-element vector), or a negative number, throw std::invalid_argument.
 * Values are int64_t (non-negative, so at most 63 bits and the answer always fits in an int64_t).
 *
 * Time Complexity: O(n * b) for b bits per number
 * Space Complexity: O(n * b)
 */
int64_t maxXorPair(const std::vector<int64_t>& nums) {
    if (nums.size() < 2) {
        throw std::invalid_argument("need at least two elements");
    }
    int64_t largest = 0;
    for (int64_t x : nums) {
        if (x < 0) {
            throw std::invalid_argument("numbers must be non-negative");
        }
        largest = std::max(largest, x);
    }

    const int bits = std::max(64 - std::countl_zero(static_cast<uint64_t>(largest)), 1);
    std::deque<Node> arena;
    arena.emplace_back();
    Node* root = &arena.back();
    int64_t best = 0;

    insert(arena, root, nums[0], bits);
    for (size_t i = 1; i < nums.size(); i++) {  // compare against earlier elements only: distinct positions
        best = std::max(best, bestPartnerXor(root, nums[i], bits));
        insert(arena, root, nums[i], bits);
    }
    return best;
}

/** Independent oracle: every pair of positions. Requires at least two elements. */
int64_t maxXorPairBruteForce(const std::vector<int64_t>& nums) {
    if (nums.size() < 2) {
        throw std::invalid_argument("need at least two elements");
    }
    int64_t best = std::numeric_limits<int64_t>::min();
    for (size_t i = 0; i < nums.size(); i++) {
        for (size_t j = i + 1; j < nums.size(); j++) {
            best = std::max(best, nums[i] ^ nums[j]);
        }
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for longs: [1, 2, 3]. */
static std::string fmt(const std::vector<int64_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int64_t>> inputs = {
        {3, 10, 5, 25, 2, 8},  // 5 ^ 25
        {1, 2},
        {5, 5},
        {0, 0},
        {7, 7, 7},
        {8, 1},
        {14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70},
        {1, 2, 4, 8, 16},  // 8 ^ 16
        {int64_t{1} << 40, 1},
    };
    const std::vector<int64_t> expecteds = {28, 3, 0, 0, 0, 9, 127, 24, (int64_t{1} << 40) + 1};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const int64_t result = maxXorPair(inputs[i]);
        check(number, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    number++;
    JavaRandom rng(68);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        std::vector<int64_t> nums(static_cast<size_t>(2 + rng.nextInt(14)));
        const int exponent = 1 + rng.nextInt(12);
        for (auto& value : nums) {
            value = rng.nextInt((1 << exponent) + 1);
        }
        if (maxXorPair(nums) != maxXorPairBruteForce(nums)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("500 seeded random arrays match the all-pairs scan | Bad: {}", bad));

    number++;
    std::vector<int64_t> big(20000);
    for (auto& value : big) {
        value = rng.nextInt(1 << 30);
    }
    const int64_t result = maxXorPair(big);
    int64_t bestWithFirst = 0;
    for (size_t i = 1; i < big.size(); i++) {
        bestWithFirst = std::max(bestWithFirst, big[0] ^ big[i]);
    }
    const bool ok = result >= bestWithFirst && result < (int64_t{1} << 30);
    check(number, ok,
          std::format("20000 thirty-bit numbers handled quickly and the answer is at least the best pair "
                      "involving the first element | Got: {}",
                      result));

    const std::vector<std::vector<int64_t>> badInputs = {{5}, {}, {1, -2}};
    for (const auto& badInput : badInputs) {
        number++;
        bool raised = false;
        try {
            maxXorPair(badInput);
        } catch (const std::invalid_argument&) {
            raised = true;
        }
        check(number, raised, fmt(badInput) + " raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
