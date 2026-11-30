/*
 * This problem was asked by Amazon.
 *
 * Given a linked list, remove all consecutive nodes that sum to zero. Print
 * out the remaining nodes.
 *
 * For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
 * In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
 * only 5
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/** Singly linked list node. */
struct ListNode {
    int64_t val;
    ListNode* next;

    explicit ListNode(int64_t v, ListNode* n = nullptr) : val(v), next(n) {}
};

// Owning list: nodes live in an arena (std::deque keeps addresses stable), `head` points into it.
struct OwnedList {
    std::deque<ListNode> arena;
    ListNode* head = nullptr;
};

static OwnedList fromList(const std::vector<int64_t>& values) {
    OwnedList list;
    ListNode* tail = nullptr;
    for (int64_t v : values) {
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

static std::vector<int64_t> toList(const ListNode* head) {
    std::vector<int64_t> values;
    while (head != nullptr) {
        values.push_back(head->val);
        head = head->next;
    }
    return values;
}

// Java long addition wraps on overflow; do it on the unsigned type so it is well defined here too.
static int64_t addWrap(int64_t a, int64_t b) {
    return static_cast<int64_t>(static_cast<uint64_t>(a) + static_cast<uint64_t>(b));
}

/**
 * Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
 * zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
 * - Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
 *   occurrences overwrite earlier ones).
 * - Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
 *   whose sum was s, which skips everything between.
 *
 * Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
 * only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
 * the original node objects, in their original order.
 *
 * The result contains no run of consecutive nodes that sums to zero. (When several different removal
 * orders are possible, the one chosen here is the leftmost-longest.) Running sums use int64_t and are
 * exact as long as the total of absolute values fits in an int64_t.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static ListNode* removeZeroSumSublists(ListNode* head) {
    ListNode dummy(0, head);
    std::unordered_map<int64_t, ListNode*> lastWithSum;
    int64_t running = 0;
    ListNode* node = &dummy;
    while (node != nullptr) {
        running = addWrap(running, node->val);
        lastWithSum[running] = node;
        node = node->next;
    }

    running = 0;
    node = &dummy;
    while (node != nullptr) {
        running = addWrap(running, node->val);
        node->next = lastWithSum.at(running)->next;
        node = node->next;
    }
    return dummy.next;
}

/** Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left. */
static std::string remainingText(const ListNode* head) {
    std::vector<int64_t> values = toList(head);
    if (values.empty()) {
        return "(empty)";
    }
    std::string text;
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            text += " -> ";
        }
        text += std::format("{}", values[i]);
    }
    return text;
}

/** Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left (to `out`, stdout by default). */
static void printRemaining(const ListNode* head, std::ostream& out = std::cout) {
    out << remainingText(head) << '\n';
}

static bool hasZeroSumRun(const std::vector<int64_t>& values) {
    for (std::size_t i = 0; i < values.size(); ++i) {
        int64_t sum = 0;
        for (std::size_t j = i; j < values.size(); ++j) {
            sum = addWrap(sum, values[j]);
            if (sum == 0) {
                return true;
            }
        }
    }
    return false;
}

/**
 * Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
 * zero, until no such run remains. (Different deletion orders can end in different lists.)
 */
static std::set<std::vector<int64_t>> reachableResults(const std::vector<int64_t>& values) {
    std::set<std::vector<int64_t>> seen;
    std::set<std::vector<int64_t>> finals;
    std::vector<std::vector<int64_t>> stack;
    stack.push_back(values);
    while (!stack.empty()) {
        std::vector<int64_t> current = std::move(stack.back());
        stack.pop_back();
        if (!seen.insert(current).second) {
            continue;
        }
        bool anyMove = false;
        for (std::size_t i = 0; i < current.size(); ++i) {
            int64_t sum = 0;
            for (std::size_t j = i; j < current.size(); ++j) {
                sum = addWrap(sum, current[j]);
                if (sum == 0) {
                    anyMove = true;
                    std::vector<int64_t> next(current.begin(), current.begin() + static_cast<std::ptrdiff_t>(i));
                    next.insert(next.end(), current.begin() + static_cast<std::ptrdiff_t>(j) + 1, current.end());
                    stack.push_back(std::move(next));
                }
            }
        }
        if (!anyMove) {
            finals.insert(current);
        }
    }
    return finals;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Formats a vector the way Java's List/Arrays.toString does: [1, 2, 3], nested too: [[1], [2, 3]].
static std::string fmt(const std::vector<int64_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::vector<int64_t>>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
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
    OwnedList promptList = fromList({3, 4, -7, 5, -6, 6});
    std::vector<int64_t> first = toList(removeZeroSumSublists(promptList.head));
    check(1, first == std::vector<int64_t>({5}), "prompt example | Expected: [5], Got: " + fmt(first));

    const std::vector<std::vector<int64_t>> inputs = {
        {}, {0}, {1}, {1, -1}, {1, 2, 3}, {1, 2, -3, 3, 1}, {1, 2, 3, -3, 4}, {1, 2, 3, -3, -2}, {0, 0, 0},
        {5, -5, 7, -7, 9},
    };
    const std::vector<std::vector<int64_t>> expecteds = {
        {}, {}, {1}, {}, {1, 2, 3}, {3, 1}, {1, 2, 4}, {1}, {}, {9},
    };
    int number = 1;
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        OwnedList list = fromList(inputs[i]);
        std::vector<int64_t> result = toList(removeZeroSumSublists(list.head));
        bool ok = result == expecteds[i] && reachableResults(inputs[i]).contains(result);
        check(number, ok, fmt(inputs[i]) + " | Expected: " + fmt(expecteds[i]) + ", Got: " + fmt(result));
    }

    ++number;
    // System.out capture: the ostream overload of printRemaining writes into a buffer instead of stdout.
    std::ostringstream buffer;
    OwnedList printList1 = fromList({3, 4, -7, 5, -6, 6, 2});
    printRemaining(removeZeroSumSublists(printList1.head), buffer);
    OwnedList printList2 = fromList({1, -1});
    printRemaining(removeZeroSumSublists(printList2.head), buffer);
    std::string printed = buffer.str();
    std::string printedEscaped;
    for (char ch : printed) {
        if (ch == '\n') {
            printedEscaped += "\\n";
        } else {
            printedEscaped += ch;
        }
    }
    check(number, printed == "5 -> 2\n(empty)\n", "the remaining nodes are printed with arrows | Got: \""
            + printedEscaped + "\"");

    ++number;
    OwnedList identityList = fromList({1, 2, -3, 4, 5});
    std::vector<const ListNode*> nodes;
    for (const ListNode* walker = identityList.head; walker != nullptr; walker = walker->next) {
        nodes.push_back(walker);
    }
    const ListNode* kept = removeZeroSumSublists(identityList.head);
    std::vector<const ListNode*> keptNodes;
    for (; kept != nullptr; kept = kept->next) {
        keptNodes.push_back(kept);
    }
    check(number, keptNodes.size() == 2 && keptNodes[0] == nodes[3] && keptNodes[1] == nodes[4],
            "the surviving nodes are the original node objects, in order");

    ++number;
    JavaRandom rng(120);
    std::vector<std::vector<int64_t>> bad;
    int shrunk = 0;
    for (int round = 0; round < 1500; ++round) {
        std::vector<int64_t> values(static_cast<std::size_t>(rng.nextInt(10)));
        for (std::size_t i = 0; i < values.size(); ++i) {
            values[i] = rng.nextInt(7) - 3;
        }
        OwnedList list = fromList(values);
        std::vector<int64_t> result = toList(removeZeroSumSublists(list.head));
        if (result.size() < values.size()) {
            ++shrunk;
        }
        if (hasZeroSumRun(result) || !reachableResults(values).contains(result)) {
            bad.push_back(values);
        }
    }
    std::vector<std::vector<int64_t>> badHead(
            bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(number, bad.empty() && shrunk > 300, "1500 seeded random lists: no zero-sum run remains, and the result "
            "is one a sequence of removals can reach (" + std::format("{}", shrunk) + " lists shrank) | Bad: "
            + fmt(badHead));

    ++number;
    std::vector<int64_t> bigValues(100001);
    for (std::size_t i = 0; i < 50000; ++i) {
        bigValues[i] = 1;
        bigValues[50000 + i] = -1;
    }
    bigValues[100000] = 7;
    OwnedList bigList = fromList(bigValues);
    check(number, toList(removeZeroSumSublists(bigList.head)) == std::vector<int64_t>({7}),
            "100001 nodes handled without recursion");

    return failures > 0 ? 1 : 0;
}
