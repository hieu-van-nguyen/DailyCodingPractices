/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, reverse it in-place.
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/** Singly linked list node. */
struct ListNode {
    int32_t val;
    ListNode* next;

    explicit ListNode(int32_t v, ListNode* n = nullptr) : val(v), next(n) {}
};

// Owning list: nodes live in an arena (std::deque keeps addresses stable), `head` points into it.
struct OwnedList {
    std::deque<ListNode> arena;
    ListNode* head = nullptr;
};

/**
 * Walk the list once, at each step redirecting the current node's `next` pointer back to the previous
 * node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
 * before it's followed. Returns the new head (the old tail), or nullptr for an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* current = head;

    while (current != nullptr) {
        ListNode* nextNode = current->next;
        current->next = prev;
        prev = current;
        current = nextNode;
    }

    return prev;
}

static std::vector<int32_t> toList(const ListNode* head) {
    std::vector<int32_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

static OwnedList fromList(const std::vector<int32_t>& values) {
    OwnedList list;
    ListNode* tail = nullptr;
    for (int32_t v : values) {
        list.arena.emplace_back(v);
        ListNode* node = &list.arena.back();
        if (tail == nullptr) {
            list.head = node;
        } else {
            tail->next = node;
        }
        tail = node;
    }
    return list;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Formats a vector the way Java's List/Arrays.toString does: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{1, 2, 3, 4, 5}, {1}, {}, {1, 2}};
    const std::vector<std::vector<int32_t>> expecteds = {{5, 4, 3, 2, 1}, {1}, {}, {2, 1}};
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        OwnedList list = fromList(inputs[i]);
        ListNode* reversedHead = reverseList(list.head);
        std::vector<int32_t> result = toList(reversedHead);
        const std::vector<int32_t>& expected = expecteds[i];
        check(static_cast<int>(i) + 1, result == expected, "Input: " + fmt(inputs[i]) + " | Expected: "
                + fmt(expected) + ", Got: " + fmt(result));
    }

    return failures > 0 ? 1 : 0;
}
