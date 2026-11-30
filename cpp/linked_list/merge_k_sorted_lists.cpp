/*
 * This problem was asked by Google.
 *
 * Given k sorted singly linked lists, write a function to merge all the
 * lists into one sorted singly linked list.
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <queue>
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

/** Heap entry: (value, counter, node). The counter breaks ties between equal values deterministically. */
struct Entry {
    int32_t value;
    int32_t counter;
    ListNode* node;
};

/**
 * Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
 * successor (if any) back in. Heap entries are (value, counter, node) triples -- the counter is a tiebreaker
 * so that equal values are ordered deterministically (first pushed, first popped) instead of depending on
 * the heap's arbitrary choice between equal keys; ListNode itself has no ordering. Existing nodes are
 * relinked, not copied.
 *
 * <p>Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
 * of lists
 * <p>Space Complexity: O(k) for the heap
 */
static ListNode* mergeKLists(const std::vector<ListNode*>& lists) {
    // std::priority_queue is a max-heap: "greater" ordering yields the smallest (value, counter) on top.
    auto later = [](const Entry& x, const Entry& y) {
        return x.value != y.value ? x.value > y.value : x.counter > y.counter;
    };
    std::priority_queue<Entry, std::vector<Entry>, decltype(later)> heap(later);
    int32_t counter = 0;
    for (ListNode* head : lists) {
        if (head != nullptr) {
            heap.push(Entry{head->val, counter, head});
            counter++;
        }
    }

    ListNode dummy(0);
    ListNode* tail = &dummy;

    while (!heap.empty()) {
        const Entry entry = heap.top();
        heap.pop();
        ListNode* node = entry.node;
        tail->next = node;
        tail = node;
        if (node->next != nullptr) {
            heap.push(Entry{node->next->val, counter, node->next});
            counter++;
        }
    }

    return dummy.next;
}

static std::vector<int32_t> toList(const ListNode* head) {
    std::vector<int32_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

static ListNode* fromList(NodeArena& arena, const std::vector<int32_t>& values) {
    ListNode dummy(0);
    ListNode* tail = &dummy;
    for (int32_t v : values) {
        tail->next = arena.make(v);
        tail = tail->next;
    }
    return dummy.next;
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
    const std::vector<std::vector<std::vector<int32_t>>> listsValues = {
        {{1, 4, 5}, {1, 3, 4}, {2, 6}},
        {},
        {{}},
        {{1, 2, 3}},
        // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
        // tiebreaker in the heap entries.
        {{5, 5, 5}, {5, 5}, {5}},
    };
    const std::vector<std::vector<int32_t>> expecteds = {
        {1, 1, 2, 3, 4, 4, 5, 6},
        {},
        {},
        {1, 2, 3},
        {5, 5, 5, 5, 5, 5},
    };

    for (size_t i = 0; i < listsValues.size(); i++) {
        std::vector<ListNode*> lists;
        for (const std::vector<int32_t>& values : listsValues[i]) {
            lists.push_back(fromList(arena, values));
        }
        const std::vector<int32_t> result = toList(mergeKLists(lists));
        const std::vector<int32_t> expected = toList(fromList(arena, expecteds[i]));
        check(static_cast<int>(i) + 1, result == expected,
              std::format("lists={} | Expected: {}, Got: {}", fmt(listsValues[i]), fmt(expected), fmt(result)));
    }

    return failures > 0 ? 1 : 0;
}
