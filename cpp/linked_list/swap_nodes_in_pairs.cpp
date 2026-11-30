/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, swap every two nodes and return
 * its head.
 *
 * For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>

/** Singly linked list node. */
struct ListNode {
    int32_t val;
    ListNode* next;

    explicit ListNode(int32_t v, ListNode* n = nullptr) : val(v), next(n) {}
};

/**
 * Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
 * predecessor. For each pair (first, second) after {@code prev}: point prev at second, first at the node
 * after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
 * trailing unpaired node is left as is.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static ListNode* swapPairs(ListNode* head) {
    ListNode dummy(0, head);
    ListNode* prev = &dummy;

    while (prev->next != nullptr && prev->next->next != nullptr) {
        ListNode* first = prev->next;
        ListNode* second = first->next;
        first->next = second->next;
        second->next = first;
        prev->next = second;
        prev = first;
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

/** Java's List/Arrays.toString form: [1, 2, 3]. */
template <typename T>
    requires std::is_integral_v<T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{1, 2, 3, 4}, {1, 2, 3}, {1}, {}, {1, 2}, {1, 2, 3, 4, 5, 6, 7}};
    const std::vector<std::vector<int32_t>> expecteds = {
        {2, 1, 4, 3}, {2, 1, 3}, {1}, {}, {2, 1}, {2, 1, 4, 3, 6, 5, 7}};   // {1,2,3}: odd length, last node stays
    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const std::vector<int32_t> result = toList(swapPairs(fromList(inputs[i]).head));
        check(number, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
    // just change position.
    number++;
    OwnedList nodes = fromList({1, 2, 3, 4});
    ListNode* first = nodes.head;
    ListNode* second = nodes.head->next;
    ListNode* newHead = swapPairs(nodes.head);
    check(number, newHead == second && second->next == first && first->val == 1 && second->val == 2,
          "node objects are relinked, values untouched");

    return failures > 0 ? 1 : 0;
}
