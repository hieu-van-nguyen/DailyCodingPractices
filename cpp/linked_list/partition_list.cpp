/*
 * This problem was asked by LinkedIn.
 *
 * Given a linked list of numbers and a pivot k, partition the linked list
 * so that all nodes less than k come before nodes greater than or equal to
 * k.
 *
 * For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
 * solution could be 1 -> 0 -> 5 -> 8 -> 3
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <unordered_set>
#include <vector>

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
 * Build two chains while walking the list once: nodes with val < k go onto `before`, the rest onto
 * `after`, each appended at its tail, then the two chains are joined. Appending in order makes the
 * partition stable: nodes keep their original relative order inside each group, which gives exactly the
 * prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of `after` is cut so no
 * cycle is left behind.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static ListNode* partition(ListNode* head, int32_t k) {
    ListNode beforeHead(0);   // dummy heads
    ListNode afterHead(0);
    ListNode* before = &beforeHead;
    ListNode* after = &afterHead;

    ListNode* node = head;
    while (node != nullptr) {
        if (node->val < k) {
            before->next = node;
            before = node;
        } else {
            after->next = node;
            after = node;
        }
        node = node->next;
    }

    after->next = nullptr;
    before->next = afterHead.next;
    return beforeHead.next;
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

static std::vector<const ListNode*> nodes(const ListNode* head) {
    std::vector<const ListNode*> result;
    while (head != nullptr) {
        result.push_back(head);
        head = head->next;
    }
    return result;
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
    const std::vector<std::vector<int32_t>> inputs = {
        {5, 1, 8, 0, 3},
        {},
        {1, 2, 3},              // everything is smaller
        {4, 5, 6},              // nothing is smaller
        {3, 3, 3},              // equal to the pivot goes after
        {3, 1, 2},
        {1},
        {9, 1, 9, 1, 5, 0},     // stable within each group
    };
    const std::vector<int32_t> ks = {3, 3, 10, 1, 3, 3, 1, 5};
    const std::vector<std::vector<int32_t>> expecteds = {
        {1, 0, 5, 8, 3}, {}, {1, 2, 3}, {4, 5, 6}, {3, 3, 3}, {1, 2, 3}, {1}, {1, 1, 0, 9, 9, 5},
    };

    int number = 0;
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        OwnedList list = fromList(inputs[i]);
        std::vector<int32_t> result = toList(partition(list.head, ks[i]));
        const std::vector<int32_t>& expected = expecteds[i];
        check(number, result == expected, fmt(inputs[i]) + ", k=" + std::format("{}", ks[i])
                + " | Expected: " + fmt(expected) + ", Got: " + fmt(result));
    }

    ++number;
    OwnedList headList = fromList({5, 1, 8, 0, 3});
    std::vector<const ListNode*> originalNodes = nodes(headList.head);
    std::unordered_set<const ListNode*> originals(originalNodes.begin(), originalNodes.end());
    std::vector<const ListNode*> resultNodes = nodes(partition(headList.head, 3));
    std::unordered_set<const ListNode*> resultSet(resultNodes.begin(), resultNodes.end());
    bool identityOk = resultSet == originals && resultNodes.size() == 5;
    check(number, identityOk, "the same node objects are relinked, none lost or duplicated");

    ++number;
    JavaRandom rng(34);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; ++round) {
        std::vector<int32_t> values(static_cast<std::size_t>(rng.nextInt(11)));
        for (std::size_t i = 0; i < values.size(); ++i) {
            values[i] = rng.nextInt(10);
        }
        int32_t k = rng.nextInt(11);
        std::vector<int32_t> expected;   // stable oracle
        for (int32_t v : values) {
            if (v < k) {
                expected.push_back(v);
            }
        }
        for (int32_t v : values) {
            if (v >= k) {
                expected.push_back(v);
            }
        }
        OwnedList list = fromList(values);
        if (toList(partition(list.head, k)) != expected) {
            bad.push_back(fmt(values) + ", k=" + std::format("{}", k));
        }
    }
    std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(number, bad.empty(), "300 seeded random lists match the stable-partition oracle | Bad: " + fmt(badHead));

    return failures > 0 ? 1 : 0;
}
