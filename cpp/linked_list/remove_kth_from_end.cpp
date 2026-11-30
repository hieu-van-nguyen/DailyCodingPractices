/*
 * This problem was asked by Google.
 *
 * Given a singly linked list and an integer k, remove the kth last element
 * from the list. k is guaranteed to be smaller than the length of the list.
 *
 * The list is very long, so making more than one pass is prohibitively
 * expensive.
 *
 * Do this in constant space and in one pass.
 *
 * This problem was asked by Amazon.
 *
 * Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
 *
 * k is guaranteed to be smaller than the length of the list.
 *
 * Do this in one pass.
 *
 * (The second prompt guarantees k is smaller than the length, so the head is never removed there, but removeKthFromEnd also handles k equal to the length.)
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

struct Node {
    int32_t val;
    Node* next;

    explicit Node(int32_t v, Node* n = nullptr) : val(v), next(n) {}
};

// Owning list: nodes live in an arena (std::deque keeps addresses stable), `head` points into it.
struct OwnedList {
    std::deque<Node> arena;
    Node* head = nullptr;
};

/**
 * Two pointers separated by a k-node gap: advance `fast` k steps ahead first, then move `fast`
 * and `slow` together until `fast` falls off the end. `slow` then sits just before the node
 * to remove. A dummy node in front of `head` lets this handle removing the head itself (k equal to the
 * list length) without a special case. Precondition (as in the prompts): 1 <= k <= length; otherwise
 * a std::invalid_argument results (Java's NullPointerException, like the AttributeError in the Python version).
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1)
 */
static Node* removeKthFromEnd(Node* head, int32_t k) {
    Node dummy(0, head);
    Node* fast = &dummy;

    for (int32_t i = 0; i < k; ++i) {
        if (fast == nullptr) {
            throw std::invalid_argument("k is larger than the list length");
        }
        fast = fast->next;
    }
    if (fast == nullptr) {
        throw std::invalid_argument("k is larger than the list length");
    }

    Node* slow = &dummy;
    while (fast->next != nullptr) {
        fast = fast->next;
        slow = slow->next;
    }

    if (slow->next == nullptr) {
        throw std::invalid_argument("k must be at least 1");
    }
    slow->next = slow->next->next;
    return dummy.next;
}

static std::vector<int32_t> toList(const Node* head) {
    std::vector<int32_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

static OwnedList fromList(const std::vector<int32_t>& values) {
    OwnedList list;
    Node* tail = nullptr;
    for (int32_t v : values) {
        list.arena.emplace_back(v);
        Node* node = &list.arena.back();
        if (tail == nullptr) {
            list.head = node;
        } else {
            tail->next = node;
        }
        tail = node;
    }
    return list;
}

/** Independent oracle: copy the values to a list, delete the element k from the end, and rebuild. */
static OwnedList removeKthFromEndByListing(const Node* head, int32_t k) {
    std::vector<int32_t> values = toList(head);
    values.erase(values.begin() + (static_cast<std::ptrdiff_t>(values.size()) - k));
    return fromList(values);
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

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

// Java's java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        // Rejection loop; the Java overflow check `u - r + m < 0` relies on int wrap-around, done unsigned here.
        for (int32_t u = r;
             static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                  + static_cast<uint32_t>(m)) < 0;
             u = next(31)) {
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1}, {1, 2}};
    const std::vector<int32_t> ks = {2, 1, 5, 1, 2};
    const std::vector<std::vector<int32_t>> expecteds = {
        {1, 2, 3, 5},   // remove 4 (2nd from end)
        {1, 2, 3, 4},   // remove tail
        {2, 3, 4, 5},   // remove head
        {},             // remove the only node
        {2},            // remove head of a 2-node list
    };

    for (std::size_t i = 0; i < inputs.size(); ++i) {
        OwnedList list = fromList(inputs[i]);
        Node* resultHead = removeKthFromEnd(list.head, ks[i]);
        std::vector<int32_t> result = toList(resultHead);
        const std::vector<int32_t>& expected = expecteds[i];
        check(static_cast<int>(i) + 1, result == expected, "Input: " + fmt(inputs[i]) + ", k="
                + std::format("{}", ks[i]) + " | Expected: " + fmt(expected) + ", Got: " + fmt(result));
    }

    // --- second prompt: return the head after removing the k-th node from the end ---
    OwnedList secondList = fromList({1, 2, 3, 4, 5});
    Node* head = secondList.head;
    Node* newHead = removeKthFromEnd(head, 3);
    check(6, toList(newHead) == std::vector<int32_t>({1, 2, 4, 5}) && newHead == head,
            "second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: "
                    + fmt(toList(newHead)));

    JavaRandom rng(398);
    std::vector<std::string> bad;
    for (int round = 0; round < 1000; ++round) {
        std::vector<int32_t> values(static_cast<std::size_t>(2 + rng.nextInt(11)));
        for (std::size_t i = 0; i < values.size(); ++i) {
            values[i] = rng.nextInt(10);
        }
        // smaller than the length, as the second prompt guarantees
        int32_t k = 1 + rng.nextInt(static_cast<int32_t>(values.size()) - 1);
        OwnedList actualList = fromList(values);
        OwnedList oracleList = fromList(values);
        OwnedList expectedList = removeKthFromEndByListing(oracleList.head, k);
        if (toList(removeKthFromEnd(actualList.head, k)) != toList(expectedList.head)) {
            bad.push_back(fmt(values) + ", k=" + std::format("{}", k));
        }
    }
    std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(1, bad.size())));
    check(7, bad.empty(), "1000 seeded random lists and k values match deleting from a list | Bad: " + fmt(badHead));

    return failures > 0 ? 1 : 0;
}
