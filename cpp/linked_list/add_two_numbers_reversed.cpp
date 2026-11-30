/*
 * This problem was asked by Microsoft.
 *
 * Let's represent an integer in a linked list format by having each node
 * represent a digit in the number. The nodes make up the number in
 * reversed order.
 *
 * For example, the following linked list:
 *
 * 1 -> 2 -> 3 -> 4 -> 5
 *
 * is the number 54321.
 *
 * Given two linked lists in this format, return their sum in the same
 * linked list format.
 *
 * For example, given
 *
 * 9 -> 9
 * 5 -> 2
 *
 * return 124 (99 + 25) as:
 *
 * 4 -> 2 -> 1
 */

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
 * Because the least significant digit comes first, the lists can be added exactly like grade-school
 * addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
 * rest. Keep going while either list has digits left <em>or</em> a carry remains, so a final carry becomes a
 * new most-significant node. A list that runs out early just contributes 0. Inputs are not modified; the
 * result is built from fresh nodes (allocated in the given arena).
 *
 * <p>Time Complexity: O(max(n, m))
 * <p>Space Complexity: O(max(n, m)) for the result
 */
static ListNode* addTwoNumbers(NodeArena& arena, const ListNode* a, const ListNode* b) {
    ListNode* dummy = arena.make(0);
    ListNode* tail = dummy;
    int32_t carry = 0;

    while (a != nullptr || b != nullptr || carry != 0) {
        int32_t total = carry;
        if (a != nullptr) {
            total += a->val;
            a = a->next;
        }
        if (b != nullptr) {
            total += b->val;
            b = b->next;
        }
        carry = total / 10;
        const int32_t digit = total % 10;
        tail->next = arena.make(digit);
        tail = tail->next;
    }

    return dummy->next;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    NodeArena arena;
    const std::vector<std::vector<int32_t>> as = {{9, 9}, {1, 2, 3, 4, 5}, {5}, {9, 9, 9}, {0}, {}, {}};
    const std::vector<std::vector<int32_t>> bs = {{5, 2}, {0}, {5}, {1}, {0}, {}, {3, 4}};
    const std::vector<std::vector<int32_t>> expecteds = {
        {4, 2, 1},        // 99 + 25 = 124
        {1, 2, 3, 4, 5},  // 54321 + 0
        {0, 1},           // carry creates a new digit
        {0, 0, 0, 1},     // carry ripples past the shorter list
        {0},
        {},
        {3, 4},           // one empty list acts as 0
    };

    int number = 0;
    for (size_t i = 0; i < as.size(); i++) {
        number++;
        const std::vector<int32_t> result = toList(addTwoNumbers(arena, fromList(arena, as[i]), fromList(arena, bs[i])));
        const std::vector<int32_t> expected = toList(fromList(arena, expecteds[i]));
        check(number, result == expected,
              std::format("{} + {} | Expected: {}, Got: {}", fmt(as[i]), fmt(bs[i]), fmt(expected), fmt(result)));
    }

    number++;
    ListNode* a = fromList(arena, {9, 9});
    ListNode* b = fromList(arena, {5, 2});
    addTwoNumbers(arena, a, b);
    const bool ok = toList(a) == std::vector<int32_t>{9, 9} && toList(b) == std::vector<int32_t>{5, 2};
    check(number, ok, "input lists are not modified");

    return failures > 0 ? 1 : 0;
}
