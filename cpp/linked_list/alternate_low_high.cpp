/*
 * This problem was asked by Fitbit.
 *
 * Given a linked list, rearrange the node values such that they appear in
 * alternating low -> high -> low -> high ... form. For example, given
 * 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <vector>

struct ListNode {
    int32_t val;
    ListNode* next;

    explicit ListNode(int32_t v, ListNode* n = nullptr) : val(v), next(n) {}
};

/** Owns every node allocated through it; nodes keep stable addresses (deque), links are raw non-owning pointers. */
class NodeArena {
public:
    ListNode* make(int32_t val, ListNode* next = nullptr) {
        nodes_.emplace_back(val, next);
        return &nodes_.back();
    }

private:
    std::deque<ListNode> nodes_;
};

/**
 * One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
 * must be &lt;= their successor, nodes at odd positions &gt;= their successor. When a pair is the wrong way
 * round, swap the two values. A swap never breaks the pair before it: if position i is odd and was &lt;= its
 * successor but we swap them, the new value at i is the larger one, still &gt;= the node before it (that
 * node, at an even position, was &lt;= the old value, and the new value is larger still). Only the node
 * values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
 *
 * <p>For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
 * allowed (non-strict).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
static ListNode* alternateLowHigh(ListNode* head) {
    ListNode* node = head;
    int32_t position = 0;
    while (node != nullptr && node->next != nullptr) {
        const bool outOfOrder = position % 2 == 0 ? node->val > node->next->val : node->val < node->next->val;
        if (outOfOrder) {
            std::swap(node->val, node->next->val);
        }
        node = node->next;
        position++;
    }
    return head;
}

static ListNode* fromList(NodeArena& arena, const std::vector<int32_t>& values) {
    ListNode* head = nullptr;
    for (size_t i = values.size(); i > 0; i--) {
        head = arena.make(values[i - 1], head);
    }
    return head;
}

static std::vector<int32_t> toList(const ListNode* head) {
    std::vector<int32_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

static bool isAlternating(const std::vector<int32_t>& values) {
    for (size_t i = 0; i + 1 < values.size(); i++) {
        const int32_t a = values[i];
        const int32_t b = values[i + 1];
        if (i % 2 == 0 ? a > b : a < b) {
            return false;
        }
    }
    return true;
}

static std::vector<int32_t> sorted(const std::vector<int32_t>& values) {
    std::vector<int32_t> copy = values;
    std::sort(copy.begin(), copy.end());
    return copy;
}

// --- java.util.Random (exact 48-bit LCG) ---

class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;
             static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                  + static_cast<uint32_t>(m)) < 0;
             u = next(31)) {
        }
        return r;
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

// --- Test Suite ---

static std::string fmt(const std::vector<int32_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

static std::string fmt(const std::vector<std::vector<int32_t>>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += fmt(v[i]);
    }
    return s + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    NodeArena arena;
    ListNode* head = fromList(arena, {1, 2, 3, 4, 5});
    std::vector<int32_t> result = toList(alternateLowHigh(head));
    check(1, result == std::vector<int32_t>{1, 3, 2, 5, 4},
          std::format("prompt example | Expected: [1, 3, 2, 5, 4], Got: {}", fmt(result)));

    head = fromList(arena, {});
    check(2, alternateLowHigh(head) == nullptr, "empty list");
    check(3, toList(alternateLowHigh(fromList(arena, {7}))) == std::vector<int32_t>{7}, "single node");

    result = toList(alternateLowHigh(fromList(arena, {5, 4, 3, 2, 1})));
    check(4, isAlternating(result) && sorted(result) == std::vector<int32_t>{1, 2, 3, 4, 5},
          std::format("descending input | Got: {}", fmt(result)));

    result = toList(alternateLowHigh(fromList(arena, {2, 2, 2, 2})));
    check(5, result == std::vector<int32_t>{2, 2, 2, 2}, std::format("equal values are fine | Got: {}", fmt(result)));

    head = fromList(arena, {3, 1, 2});
    const ListNode* nodesBefore[] = {head, head->next, head->next->next};
    ListNode* returned = alternateLowHigh(head);
    const ListNode* nodesAfter[] = {returned, returned->next, returned->next->next};
    const bool ok = returned == head && nodesBefore[0] == nodesAfter[0] && nodesBefore[1] == nodesAfter[1]
                    && nodesBefore[2] == nodesAfter[2] && isAlternating(toList(returned));
    check(6, ok,
          std::format("only values move: same head and same node objects in the same order | Got: {}",
                      fmt(toList(returned))));

    JavaRandom rng(75);
    std::vector<std::vector<int32_t>> bad;
    for (int round = 0; round < 500; round++) {
        std::vector<int32_t> values(static_cast<size_t>(rng.nextInt(13)));
        for (int32_t& value : values) {
            value = rng.nextInt(10);
        }
        const std::vector<int32_t> original = toList(fromList(arena, values));
        const std::vector<int32_t> out = toList(alternateLowHigh(fromList(arena, values)));
        if (!isAlternating(out) || sorted(out) != sorted(original)) {
            bad.push_back(original);
        }
    }
    const std::vector<std::vector<int32_t>> badPrefix(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(7, bad.empty(),
          std::format("500 seeded random lists end low-high-low-high with the same values | Bad: {}",
                      fmt(badPrefix)));

    return failures > 0 ? 1 : 0;
}
