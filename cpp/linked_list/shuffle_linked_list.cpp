/*
 * This problem was asked by Apple.
 *
 * Given a linked list, uniformly shuffle the nodes. What if we want to
 * prioritize space over time?
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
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

/**
 * Time first: copy the node references into an array, run a Fisher-Yates shuffle (for i from the end, swap
 * with a uniformly random index 0..i), and relink the nodes in the new order. Every one of the n! orders is
 * equally likely. The nodes themselves are reused, not copied.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the array of nodes
 */
static ListNode* shuffleFast(ListNode* head, JavaRandom& rng) {
    std::vector<ListNode*> nodes;
    while (head != nullptr) {
        nodes.push_back(head);
        head = head->next;
    }
    for (std::size_t i = nodes.size(); i-- > 1;) {
        std::size_t j = static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(i) + 1));
        std::swap(nodes[i], nodes[j]);
    }
    for (std::size_t i = 0; i + 1 < nodes.size(); ++i) {
        nodes[i]->next = nodes[i + 1];
    }
    if (!nodes.empty()) {
        nodes.back()->next = nullptr;
    }
    return nodes.empty() ? nullptr : nodes.front();
}

static int32_t length(const ListNode* head) {
    int32_t count = 0;
    while (head != nullptr) {
        ++count;
        head = head->next;
    }
    return count;
}

/** Cuts the list after `count` nodes (count at least 1); returns the head of the remainder. */
static ListNode* split(ListNode* head, int32_t count) {
    for (int32_t i = 0; i < count - 1; ++i) {
        head = head->next;
    }
    ListNode* rest = head->next;
    head->next = nullptr;
    return rest;
}

/**
 * Interleaves two lists uniformly at random: take the next node from `a` with probability (nodes left
 * in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then equally
 * likely.
 */
static ListNode* randomMerge(ListNode* a, ListNode* b, int32_t lengthA, int32_t lengthB, JavaRandom& rng) {
    ListNode dummy(0);
    ListNode* tail = &dummy;
    while (lengthA > 0 && lengthB > 0) {
        if (rng.nextInt(lengthA + lengthB) < lengthA) {
            tail->next = a;
            a = a->next;
            --lengthA;
        } else {
            tail->next = b;
            b = b->next;
            --lengthB;
        }
        tail = tail->next;
    }
    tail->next = lengthA > 0 ? a : b;
    return dummy.next;
}

static ListNode* shuffleSized(ListNode* head, int32_t len, JavaRandom& rng) {
    if (len < 2) {
        return head;
    }
    int32_t half = len / 2;
    ListNode* rest = split(head, half);
    ListNode* left = shuffleSized(head, half, rng);
    ListNode* right = shuffleSized(rest, len - half, rng);
    return randomMerge(left, right, half, len - half, rng);
}

/**
 * Space first: no array. Shuffle like a merge sort, a "random riffle": split the list in half, shuffle each
 * half recursively, then merge the two halves by choosing the next node from the left half with probability
 * leftRemaining / (leftRemaining + rightRemaining). This is uniform: by induction each half is a uniformly
 * random order of its own nodes, the merge is a uniformly random interleaving, and every final order arises
 * from exactly one (split, orders, interleaving) combination, so all n! orders have equal probability.
 *
 * Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
 * at the price of O(n log n) time.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(log n) for the recursion
 */
static ListNode* shuffleLowSpace(ListNode* head, JavaRandom& rng) {
    return shuffleSized(head, length(head), rng);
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

static int64_t factorial(int32_t n) {
    int64_t result = 1;
    for (int32_t i = 2; i <= n; ++i) {
        result *= i;
    }
    return result;
}

static void permute(std::vector<int32_t>& current, std::vector<bool>& used, int32_t n,
                    std::set<std::vector<int32_t>>& out) {
    if (static_cast<int32_t>(current.size()) == n) {
        out.insert(current);
        return;
    }
    for (int32_t i = 0; i < n; ++i) {
        if (!used[static_cast<std::size_t>(i)]) {
            used[static_cast<std::size_t>(i)] = true;
            current.push_back(i);
            permute(current, used, n, out);
            current.pop_back();
            used[static_cast<std::size_t>(i)] = false;
        }
    }
}

int main() {
    const std::vector<std::string> names = {"fast", "low-space"};
    const std::vector<std::function<ListNode*(ListNode*, JavaRandom&)>> shuffles = {shuffleFast, shuffleLowSpace};

    for (std::size_t s = 0; s < 2; ++s) {
        JavaRandom rng(144);
        std::vector<int32_t> values(10);
        for (int32_t i = 0; i < 10; ++i) {
            values[static_cast<std::size_t>(i)] = i;
        }
        OwnedList list = fromList(values);
        std::unordered_set<const ListNode*> nodes;
        for (const ListNode* walker = list.head; walker != nullptr; walker = walker->next) {
            nodes.insert(walker);
        }
        ListNode* result = shuffles[s](list.head, rng);
        std::unordered_set<const ListNode*> shuffledNodes;
        const ListNode* last = nullptr;
        int32_t count = 0;
        for (const ListNode* walker = result; walker != nullptr; walker = walker->next) {
            shuffledNodes.insert(walker);
            last = walker;
            ++count;
        }
        std::vector<int32_t> sorted = toList(result);
        std::sort(sorted.begin(), sorted.end());
        bool ok = sorted == values && count == 10 && shuffledNodes == nodes && last != nullptr
                && last->next == nullptr;
        check(static_cast<int>(s) + 1, ok, names[s] + ": the same ten nodes come back, each exactly once, ending with null | Got: "
                + fmt(toList(result)));
    }

    int number = 2;
    for (std::size_t s = 0; s < 2; ++s) {
        ++number;
        JavaRandom emptyRng(1);
        JavaRandom singleRng(1);
        OwnedList single = fromList({7});
        bool ok = shuffles[s](nullptr, emptyRng) == nullptr
                && toList(shuffles[s](single.head, singleRng)) == std::vector<int32_t>({7});
        check(number, ok, names[s] + ": empty and single-node lists");
    }

    for (std::size_t s = 0; s < 2; ++s) {
        for (int32_t n = 3; n <= 5; ++n) {
            ++number;
            JavaRandom rng(145 + n);
            std::vector<int32_t> base(static_cast<std::size_t>(n));
            for (int32_t i = 0; i < n; ++i) {
                base[static_cast<std::size_t>(i)] = i;
            }
            int64_t fact = factorial(n);
            int64_t trials = 3000 * fact;
            std::map<std::vector<int32_t>, int32_t> counts;
            for (int64_t t = 0; t < trials; ++t) {
                OwnedList list = fromList(base);
                ++counts[toList(shuffles[s](list.head, rng))];
            }
            double expected = static_cast<double>(trials) / static_cast<double>(fact);
            double worst = 0;
            for (const auto& entry : counts) {
                worst = std::max(worst, std::abs(static_cast<double>(entry.second) - expected) / expected);
            }
            std::set<std::vector<int32_t>> permutations;
            std::vector<int32_t> current;
            std::vector<bool> used(static_cast<std::size_t>(n), false);
            permute(current, used, n, permutations);
            std::set<std::vector<int32_t>> keys;
            for (const auto& entry : counts) {
                keys.insert(entry.first);
            }
            bool ok = static_cast<int64_t>(counts.size()) == fact && keys == permutations && worst < 0.12;
            check(number, ok, names[s] + ": n = " + std::format("{}", n) + ", all " + std::format("{}", fact)
                    + " orders occur, each within 12% of " + std::format("{}", static_cast<int64_t>(expected))
                    + " of " + std::format("{}", trials) + " shuffles (worst deviation "
                    + std::format("{:.1f}%", worst * 100) + ")");
        }
    }

    ++number;
    std::vector<int32_t> bigValues(100000);
    for (std::size_t i = 0; i < bigValues.size(); ++i) {
        bigValues[i] = static_cast<int32_t>(i);
    }
    OwnedList bigList = fromList(bigValues);
    JavaRandom bigRng(1);
    ListNode* bigResult = shuffleLowSpace(bigList.head, bigRng);
    std::vector<int32_t> bigSorted = toList(bigResult);
    std::sort(bigSorted.begin(), bigSorted.end());
    bool bigOk = bigSorted.size() == bigValues.size();
    for (std::size_t i = 0; bigOk && i < bigValues.size(); ++i) {
        bigOk = bigSorted[i] == bigValues[i];
    }
    check(number, bigOk, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

    return failures > 0 ? 1 : 0;
}
