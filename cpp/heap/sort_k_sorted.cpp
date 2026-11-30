/*
 * This problem was asked by Palantir.
 *
 * You are given a list of N numbers, in which each number is located at most
 * k places away from its sorted position. For example, if k = 1, a given
 * element at index 4 might end up at indices 3, 4, or 5.
 *
 * Come up with an algorithm that sorts this list in O(N log k) time.
 */

#include <algorithm>
#include <cmath>
#include <concepts>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <queue>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
 * i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
 * is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
 * than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
 * minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
 * minimum), then drain the heap at the end.
 *
 * A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
 * O(N log N) for an ordinary sort (and O(N) when k = 0).
 *
 * Returns a new sorted list. If the input is NOT k-sorted the output is not guaranteed to be sorted.
 * Throws std::invalid_argument for k < 0.
 *
 * Time Complexity: O(N log k)
 * Space Complexity: O(k)
 */
template <typename T>
    requires requires(const T& a, const T& b) {
        { a < b } -> std::convertible_to<bool>;
    }
std::vector<T> sortKSorted(const std::vector<T>& values, int32_t k) {
    if (k < 0) {
        throw std::invalid_argument("k must not be negative");
    }
    const auto windowSize = static_cast<size_t>(
        std::min(static_cast<int64_t>(values.size()), static_cast<int64_t>(k) + 1));
    // std::priority_queue is a max-heap; the reversed comparator makes it a min-heap.
    auto later = [](const T& a, const T& b) { return b < a; };
    std::priority_queue<T, std::vector<T>, decltype(later)> window(
        later, std::vector<T>(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(windowSize)));
    std::vector<T> result;
    result.reserve(values.size());
    for (size_t i = windowSize; i < values.size(); i++) {
        const T& value = values[i];
        if (window.empty() || !(window.top() < value)) {   // peek().compareTo(value) >= 0
            result.push_back(value);               // the new value is no larger than the window's minimum
        } else {
            result.push_back(window.top());
            window.pop();
            window.push(value);
        }
    }
    while (!window.empty()) {
        result.push_back(window.top());
        window.pop();
    }
    return result;
}

/** Convenience overload for int arrays; returns a new sorted array. */
static std::vector<int32_t> sortKSorted(const std::vector<int32_t>& values, int32_t k) {
    return sortKSorted<int32_t>(values, k);
}

/**
 * The smallest k for which `values` is k-sorted: how far an element must travel to reach its place,
 * taking equal elements in their original order (a stable sort decides each element's sorted position).
 */
static int32_t maxDisplacement(const std::vector<int32_t>& values) {
    std::vector<int32_t> order(values.size());
    for (size_t i = 0; i < order.size(); i++) {
        order[i] = static_cast<int32_t>(i);
    }
    // stable: ties keep original order
    std::stable_sort(order.begin(), order.end(), [&values](int32_t a, int32_t b) {
        return values[static_cast<size_t>(a)] < values[static_cast<size_t>(b)];
    });
    int32_t max = 0;
    for (size_t target = 0; target < order.size(); target++) {
        max = std::max(max, std::abs(static_cast<int32_t>(target) - order[target]));
    }
    return max;
}

// --- Test Suite ---

/** A number that counts every comparison made on it. */
struct Counted {
    inline static int64_t comparisons = 0;
    int32_t value;

    explicit Counted(int32_t v) : value(v) {}

    bool operator<(const Counted& other) const {
        comparisons++;
        return value < other.value;
    }
};

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test in unsigned.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const auto sum = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

    /** Collections.shuffle(list, this). */
    template <typename T>
    void shuffle(std::vector<T>& list) {
        for (size_t i = list.size(); i > 1; i--) {
            std::swap(list[i - 1], list[static_cast<size_t>(nextInt(static_cast<int32_t>(i)))]);
        }
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString / List.toString: [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", items[i]);
    }
    return out + "]";
}

static JavaRandom RNG(121);

static std::vector<int32_t> kSortedList(int32_t n, int32_t k, bool distinct) {
    std::vector<int32_t> pool;
    if (distinct) {
        std::set<int32_t> chosen;
        while (static_cast<int32_t>(chosen.size()) < n) {
            chosen.insert(RNG.nextInt(10 * n + 10));
        }
        pool.assign(chosen.begin(), chosen.end());
    } else {
        for (int32_t i = 0; i < n; i++) {
            pool.push_back(RNG.nextInt(n / 3 + 2));
        }
        std::sort(pool.begin(), pool.end());
    }
    std::vector<int32_t> shuffled;
    shuffled.reserve(static_cast<size_t>(n));
    for (int32_t start = 0; start < n; start += k + 1) {
        std::vector<int32_t> block(pool.begin() + start, pool.begin() + std::min(n, start + k + 1));
        RNG.shuffle(block);     // within a block of k + 1, nobody moves more than k places
        for (int32_t v : block) {
            shuffled.push_back(v);
        }
    }
    return shuffled;
}

int main() {
    std::vector<int32_t> result = sortKSorted(std::vector<int32_t>{2, 1, 4, 3, 6, 5}, 1);
    check(1, result == std::vector<int32_t>{1, 2, 3, 4, 5, 6},
          "the prompt's k = 1 case (each element one place off) | Got: " + fmt(result));

    struct TestCase {
        std::vector<int32_t> values;
        int32_t k;
        std::vector<int32_t> expected;
    };
    const std::vector<TestCase> testCases = {
        {{}, 3, {}},
        {{5}, 0, {5}},
        {{1, 2, 3}, 0, {1, 2, 3}},
        {{3, 1, 2}, 2, {1, 2, 3}},
        {{3, 2, 1}, 5, {1, 2, 3}},                  // k larger than the list: still a full sort
        {{2, 1, 2, 1, 3, 3}, 1, {1, 1, 2, 2, 3, 3}},
        {{-1, -3, -2, 0, 5, 4}, 1, {-3, -2, -1, 0, 4, 5}},
    };
    int number = 1;
    for (const TestCase& testCase : testCases) {
        number++;
        result = sortKSorted(testCase.values, testCase.k);
        check(number, result == testCase.expected,
              "values=" + fmt(testCase.values) + ", k=" + std::to_string(testCase.k) + " | Expected: "
                  + fmt(testCase.expected) + ", Got: " + fmt(result));
    }

    number++;
    {
        const std::vector<int32_t> original = {2, 1, 4, 3};
        sortKSorted(original, 1);
        check(number, original == std::vector<int32_t>{2, 1, 4, 3}, "the input array is not modified");
    }

    number++;
    try {
        sortKSorted(std::vector<int32_t>{1, 2}, -1);
        check(number, false, "k = -1 | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "negative k raises IllegalArgumentException");
    }

    number++;
    {
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            const int32_t n = RNG.nextInt(41);
            const int32_t k = RNG.nextInt(7);
            const std::vector<int32_t> values = kSortedList(n, k, RNG.nextDouble() < 0.5);
            std::vector<int32_t> expected = values;
            std::sort(expected.begin(), expected.end());
            if (maxDisplacement(values) > k || sortKSorted(values, k) != expected) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random k-sorted lists (with and without duplicates) come out exactly "
                                "sorted | Bad: " + std::to_string(bad));
    }

    number++;
    {
        const int32_t n = 20'000;
        const int32_t k = 3;
        const std::vector<int32_t> raw = kSortedList(n, k, true);
        std::vector<Counted> values;
        for (int32_t v : raw) {
            values.emplace_back(v);
        }
        Counted::comparisons = 0;
        const std::vector<Counted> sortedCounted = sortKSorted(values, k);
        const int64_t used = Counted::comparisons;
        const double fullSortBound = n * (std::log(n) / std::log(2.0));
        std::vector<int32_t> expected = raw;
        std::sort(expected.begin(), expected.end());
        bool sortedOk = static_cast<int32_t>(sortedCounted.size()) == n;
        for (size_t i = 0; sortedOk && i < static_cast<size_t>(n); i++) {
            sortedOk = sortedCounted[i].value == expected[i];
        }
        const bool ok = sortedOk
            && static_cast<double>(used) < 5 * n * (std::log(k + 1) / std::log(2.0)) + 10 * n
            && static_cast<double>(used) < fullSortBound / 2;
        check(number, ok, std::format("N = {}, k = {}: {} comparisons, well under the ~{} an N log N sort needs",
                                      n, k, used, static_cast<int64_t>(fullSortBound)));
    }

    number++;
    {
        const std::vector<std::string> words = sortKSorted(std::vector<std::string>{"b", "a", "d", "c"}, 1);
        check(number,
              words == std::vector<std::string>{"a", "b", "c", "d"}
                  && sortKSorted(std::vector<int32_t>{2, 1}, std::numeric_limits<int32_t>::max())[0] == 1,
              "generic overload sorts strings, and a huge k does not overflow | Got: " + fmt(words));
    }

    return failures > 0 ? 1 : 0;
}
