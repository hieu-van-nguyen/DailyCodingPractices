/*
 * This problem was asked by Google.
 *
 * Given a linked list, sort it in O(n log n) time and constant space.
 *
 * For example, the linked list 4 -> 1 -> -3 -> 99 should become
 * -3 -> 1 -> 4 -> 99
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

/** Singly linked list node. */
struct ListNode {
    int32_t val;
    ListNode* next;

    explicit ListNode(int32_t v, ListNode* n = nullptr) : val(v), next(n) {}
};

/** Cuts the list after {@code size} nodes and returns the head of the rest. */
static ListNode* split(ListNode* head, int32_t size) {
    for (int32_t i = 0; i < size - 1; i++) {
        if (head == nullptr) {
            break;
        }
        head = head->next;
    }
    if (head == nullptr) {
        return nullptr;
    }
    ListNode* rest = head->next;
    head->next = nullptr;
    return rest;
}

/** Merges sorted lists a and b onto {@code tail}; returns the new tail. */
static ListNode* merge(ListNode* a, ListNode* b, ListNode* tail) {
    while (a != nullptr && b != nullptr) {
        if (a->val <= b->val) {        // <= keeps equal values in their original order
            tail->next = a;
            a = a->next;
        } else {
            tail->next = b;
            b = b->next;
        }
        tail = tail->next;
    }
    tail->next = a != nullptr ? a : b;
    while (tail->next != nullptr) {
        tail = tail->next;
    }
    return tail;
}

/**
 * Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
 * length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
 * with genuinely O(1) extra space (a few pointers). The sort is stable, and nodes are relinked, not copied.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(1)
 */
static ListNode* sortList(ListNode* head) {
    if (head == nullptr || head->next == nullptr) {
        return head;
    }

    int32_t length = 0;
    ListNode* node = head;
    while (node != nullptr) {
        length++;
        node = node->next;
    }

    ListNode dummy(0, head);
    for (int32_t size = 1; size < length; size *= 2) {
        ListNode* current = dummy.next;
        ListNode* tail = &dummy;
        while (current != nullptr) {
            ListNode* left = current;
            ListNode* right = split(left, size);
            current = split(right, size);
            tail = merge(left, right, tail);
        }
    }
    return dummy.next;
}

/** A list built by fromList: the arena owns the nodes, head points into it. */
struct OwnedList {
    std::deque<ListNode> arena;
    ListNode* head = nullptr;
};

static OwnedList fromList(const std::vector<int32_t>& values) {
    OwnedList list;
    for (size_t i = values.size(); i-- > 0;) {
        list.arena.emplace_back(values[i], list.head);
        list.head = &list.arena.back();
    }
    return list;
}

static std::vector<int32_t> toList(const ListNode* head) {
    std::vector<int32_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <typename T>
    requires std::is_integral_v<T>
static std::string fmt(T value) {
    return std::to_string(value);
}

/** Java's List/Arrays.toString form: [1, 2, 3] (nested lists nest). */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

/** Java's java.util.Random: 48-bit LCG, so a given seed reproduces Java's exact stream. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                const auto wrapped = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (wrapped >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {4, 1, -3, 99}, {}, {5}, {2, 1}, {1, 2, 3, 4, 5}, {5, 4, 3, 2, 1}, {3, 3, 1, 1, 2},
        {7, 3, 9, 1, 8, 2, 6},   // not a power-of-two length
    };
    const std::vector<std::vector<int32_t>> expecteds = {
        {-3, 1, 4, 99}, {}, {5}, {1, 2}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 1, 2, 3, 3}, {1, 2, 3, 6, 7, 8, 9},
    };
    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const std::vector<int32_t> result = toList(sortList(fromList(inputs[i]).head));
        check(number, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    // Stable and relinking: equal values keep their original node order, and the same node objects come back.
    number++;
    std::deque<ListNode> pool;
    pool.emplace_back(1);
    pool.emplace_back(0);
    pool.emplace_back(1);
    ListNode* a = &pool[0];
    ListNode* b = &pool[1];
    ListNode* c = &pool[2];
    a->next = b;
    b->next = c;
    ListNode* sortedHead = sortList(a);
    std::vector<ListNode*> nodes;
    for (ListNode* node = sortedHead; node != nullptr; node = node->next) {
        nodes.push_back(node);
    }
    const bool ok = nodes.size() == 3 && nodes[0] == b && nodes[1] == a && nodes[2] == c;
    check(number, ok, "stable, and relinks the original node objects");

    number++;
    JavaRandom rng(11);
    std::vector<std::vector<int32_t>> mismatches;
    for (int round = 0; round < 200; round++) {
        std::vector<int32_t> values(static_cast<size_t>(rng.nextInt(41)));
        for (size_t i = 0; i < values.size(); i++) {
            values[i] = rng.nextInt(41) - 20;
        }
        std::vector<int32_t> expected = values;
        std::sort(expected.begin(), expected.end());
        if (toList(sortList(fromList(values).head)) != expected) {
            mismatches.push_back(values);
        }
    }
    const std::vector<std::vector<int32_t>> shown(
        mismatches.begin(), mismatches.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, mismatches.size())));
    check(number, mismatches.empty(),
          std::format("200 seeded random lists match sorted() | Mismatches: {}", fmt(shown)));

    return failures > 0 ? 1 : 0;
}
