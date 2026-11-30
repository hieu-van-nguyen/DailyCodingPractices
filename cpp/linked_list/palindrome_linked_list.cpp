/*
 * This problem was asked by Google.
 *
 * Determine whether a doubly linked list is a palindrome. What if it's
 * singly linked?
 *
 * For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
 * False
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <vector>

struct DNode {
    int32_t val;
    DNode* prev = nullptr;
    DNode* next = nullptr;

    explicit DNode(int32_t v) : val(v) {}
};

struct SNode {
    int32_t val;
    SNode* next;

    explicit SNode(int32_t v, SNode* n = nullptr) : val(v), next(n) {}
};

// Owning lists: nodes live in an arena (std::deque keeps addresses stable), `head` points into it.
struct DList {
    std::deque<DNode> arena;
    DNode* head = nullptr;
};

struct SList {
    std::deque<SNode> arena;
    SNode* head = nullptr;
};

/**
 * Walk to the tail, then move one pointer inward from each end, comparing values. Stop when the pointers
 * meet (odd length) or when the front pointer's next is the back pointer (even length).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static bool isPalindromeDoubly(DNode* head) {
    if (head == nullptr) {
        return true;
    }

    DNode* tail = head;
    while (tail->next != nullptr) {
        tail = tail->next;
    }

    DNode* lo = head;
    DNode* hi = tail;
    while (lo != hi) {
        if (lo->val != hi->val) {
            return false;
        }
        if (lo->next == hi) {
            break;
        }
        lo = lo->next;
        hi = hi->prev;
    }
    return true;
}

static SNode* reverse(SNode* head) {
    SNode* prev = nullptr;
    while (head != nullptr) {
        SNode* next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}

/**
 * No backward pointers, so find the middle with slow/fast pointers, reverse the second half in place,
 * compare it against the first half, then reverse it back so the caller's list is left exactly as found.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static bool isPalindromeSingly(SNode* head) {
    if (head == nullptr) {
        return true;
    }

    SNode* slow = head;
    SNode* fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
    }

    // Odd length: `fast` stops on the last node and `slow` on the middle, which is skipped. Even length:
    // `fast` is null and `slow` is the first node of the second half.
    SNode* secondStart = fast != nullptr ? slow->next : slow;
    SNode* reversedHead = reverse(secondStart);

    SNode* first = head;
    SNode* second = reversedHead;
    bool result = true;
    while (second != nullptr) {
        if (first->val != second->val) {
            result = false;
            break;
        }
        first = first->next;
        second = second->next;
    }

    reverse(reversedHead);   // restore the second half
    return result;
}

static SList buildSingly(const std::vector<int32_t>& values) {
    SList list;
    SNode* tail = nullptr;
    for (int32_t v : values) {
        list.arena.emplace_back(v);
        SNode* node = &list.arena.back();
        if (tail == nullptr) {
            list.head = node;
        } else {
            tail->next = node;
        }
        tail = node;
    }
    return list;
}

static DList buildDoubly(const std::vector<int32_t>& values) {
    DList list;
    DNode* tail = nullptr;
    for (int32_t v : values) {
        list.arena.emplace_back(v);
        DNode* node = &list.arena.back();
        node->prev = tail;
        if (tail == nullptr) {
            list.head = node;
        } else {
            tail->next = node;
        }
        tail = node;
    }
    return list;
}

static std::vector<int32_t> singlyToList(const SNode* head) {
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
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> valueSets = {{1, 4, 3, 4, 1}, {1, 4}, {}, {7}, {1, 2, 2, 1}, {1, 2, 3, 1}};
    const std::vector<bool> expecteds = {true, false, true, true, true, false};

    int number = 0;
    for (std::size_t i = 0; i < valueSets.size(); ++i) {
        const std::vector<int32_t>& values = valueSets[i];
        ++number;
        DList doublyList = buildDoubly(values);
        bool doubly = isPalindromeDoubly(doublyList.head);
        check(number, doubly == expecteds[i], "doubly " + fmt(values) + " | Expected: "
                + fmt(static_cast<bool>(expecteds[i])) + ", Got: " + fmt(doubly));
        ++number;
        SList singlyList = buildSingly(values);
        bool singly = isPalindromeSingly(singlyList.head);
        check(number, singly == expecteds[i], "singly " + fmt(values) + " | Expected: "
                + fmt(static_cast<bool>(expecteds[i])) + ", Got: " + fmt(singly));
    }

    // The singly-linked check temporarily reverses half the list; the caller's list must come back intact
    // for both outcomes.
    const std::vector<std::vector<int32_t>> restoreSets = {{1, 2, 3, 2, 1}, {1, 2, 3, 4}};
    for (const std::vector<int32_t>& values : restoreSets) {
        ++number;
        SList list = buildSingly(values);
        isPalindromeSingly(list.head);
        std::vector<int32_t> restored = singlyToList(list.head);
        SList reference = buildSingly(values);
        std::vector<int32_t> expected = singlyToList(reference.head);
        check(number, restored == expected, "singly list restored after check | Expected: " + fmt(expected)
                + ", Got: " + fmt(restored));
    }

    return failures > 0 ? 1 : 0;
}
