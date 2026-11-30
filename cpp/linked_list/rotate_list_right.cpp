/*
 * This problem was asked by Airbnb.
 *
 * Given a linked list and a positive integer k, rotate the list to the
 * right by k places.
 *
 * For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
 * become 3 -> 5 -> 7 -> 7.
 *
 * Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
 * 3 -> 4 -> 5 -> 1 -> 2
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
 * One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so tie
 * the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the new tail, and cut
 * the ring just after it; the node after the cut is the new head. Nodes are relinked, not copied.
 *
 * k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
 * unchanged, as in the Python version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static ListNode* rotateRight(ListNode* head, int64_t k) {
    if (head == nullptr || head->next == nullptr || k <= 0) {
        return head;
    }

    int32_t length = 1;
    ListNode* tail = head;
    while (tail->next != nullptr) {
        tail = tail->next;
        ++length;
    }

    int32_t steps = static_cast<int32_t>(k % length);
    if (steps == 0) {
        return head;
    }

    tail->next = head;                      // close into a ring
    ListNode* newTail = head;
    for (int32_t i = 0; i < length - steps - 1; ++i) {
        newTail = newTail->next;
    }
    ListNode* newHead = newTail->next;
    newTail->next = nullptr;                // open the ring again
    return newHead;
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
    const std::vector<std::vector<int32_t>> inputs = {
        {7, 7, 3, 5}, {1, 2, 3, 4, 5}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1}, {}, {1, 2},
    };
    const std::vector<int32_t> ks = {2, 3, 0, 3, 4, 1, 5, 2, 7};
    const std::vector<std::vector<int32_t>> expecteds = {
        {3, 5, 7, 7}, {3, 4, 5, 1, 2}, {1, 2, 3}, {1, 2, 3}, {3, 1, 2}, {3, 1, 2}, {1}, {}, {2, 1},
    };
    // 3 = a full turn, 4 = k larger than the length wraps
    int number = 0;
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        OwnedList list = fromList(inputs[i]);
        std::vector<int32_t> result = toList(rotateRight(list.head, ks[i]));
        check(number, result == expecteds[i], fmt(inputs[i]) + ", k=" + std::format("{}", ks[i])
                + " | Expected: " + fmt(expecteds[i]) + ", Got: " + fmt(result));
    }

    ++number;
    OwnedList nodes = fromList({1, 2, 3, 4});
    ListNode* a = nodes.head;
    ListNode* c = nodes.head->next->next;
    ListNode* d = nodes.head->next->next->next;
    ListNode* newHead = rotateRight(nodes.head, 1);
    check(number, newHead == d && d->next == a && c->next == nullptr,
            "nodes are relinked (not copied) and the ring is reopened");

    return failures > 0 ? 1 : 0;
}
