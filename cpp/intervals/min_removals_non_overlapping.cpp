/*
 * This problem was asked by Stripe.
 *
 * Given a collection of intervals, find the minimum number of intervals you
 * need to remove to make the rest of the intervals non-overlapping.
 *
 * Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
 * considered overlapping.
 *
 * For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
 * last interval can be removed and the first two won't overlap.
 *
 * The intervals are not necessarily sorted in any order.
 */

#include <algorithm>
#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <string>
#include <type_traits>
#include <vector>

using Interval = std::array<int64_t, 2>;
using Intervals = std::vector<Interval>;

/**
 * Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
 * removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
 * of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
 * exactly where the last one ended just touches it and is kept. Answer = total - kept.
 *
 * <p>Each interval is a {start, end} pair. The input is not modified. Duplicates count as overlapping each
 * other.
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(n) for the sorted copy
 */
static int32_t minRemovals(const Intervals& intervals) {
    Intervals sorted = intervals;
    std::stable_sort(sorted.begin(), sorted.end(), [](const Interval& a, const Interval& b) { return a[1] < b[1]; });
    int32_t kept = 0;
    int64_t lastEnd = std::numeric_limits<int64_t>::min();
    for (const Interval& interval : sorted) {
        if (interval[0] >= lastEnd) {
            kept++;
            lastEnd = interval[1];
        }
    }
    return static_cast<int32_t>(intervals.size()) - kept;
}

/** Independent oracle: find the largest subset (by bitmask) with no overlapping pair. */
static int32_t minRemovalsBruteForce(const Intervals& intervals) {
    const int32_t n = static_cast<int32_t>(intervals.size());
    int32_t bestKept = 0;
    for (int32_t mask = 0; mask < (1 << n); mask++) {
        Intervals chosen;
        for (int32_t i = 0; i < n; i++) {
            if ((mask >> i & 1) != 0) {
                chosen.push_back(intervals[static_cast<size_t>(i)]);
            }
        }
        bool disjoint = true;
        for (size_t i = 0; i < chosen.size() && disjoint; i++) {
            for (size_t j = i + 1; j < chosen.size(); j++) {
                const Interval& a = chosen[i];
                const Interval& b = chosen[j];
                if (!(a[1] <= b[0] || b[1] <= a[0])) {
                    disjoint = false;
                    break;
                }
            }
        }
        if (disjoint) {
            bestKept = std::max(bestKept, static_cast<int32_t>(chosen.size()));
        }
    }
    return n - bestKept;
}

// --- java.util.Random (exact 48-bit LCG) ---

class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;
             static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                  + static_cast<uint32_t>(m)) < 0;
             u = next(31)) {
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

// --- Test Suite ---

template <typename T>
static std::string fmt(const T& v) {
    if constexpr (std::is_arithmetic_v<T>) {
        return std::to_string(v);
    } else {
        std::string s = "[";
        bool first = true;
        for (const auto& e : v) {
            if (!first) {
                s += ", ";
            }
            first = false;
            s += fmt(e);
        }
        return s + "]";
    }
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<Intervals> inputs = {
        {{7, 9}, {2, 4}, {5, 8}},
        {},
        {{1, 5}},
        {{0, 1}, {1, 2}, {2, 3}},           // touching intervals are fine
        {{1, 3}, {1, 3}, {1, 3}},           // identical intervals
        {{1, 10}, {2, 3}, {4, 5}, {6, 7}},  // drop the long one, keep three
        {{1, 4}, {2, 5}, {3, 6}},
        {{1, 2}, {2, 3}, {3, 4}, {1, 3}},
        {{5, 6}, {1, 2}, {3, 4}},           // unsorted but already disjoint
    };
    const std::vector<int32_t> expecteds = {1, 0, 0, 0, 2, 1, 2, 1, 0};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        const int32_t result = minRemovals(inputs[i]);
        check(testNumber, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    testNumber++;
    const Intervals original = {{7, 9}, {2, 4}, {5, 8}};
    const Intervals snapshot = {{7, 9}, {2, 4}, {5, 8}};
    minRemovals(original);
    check(testNumber, original == snapshot, "input is not modified");

    testNumber++;
    JavaRandom rng(10);
    std::vector<Intervals> bad;
    for (int round = 0; round < 400; round++) {
        Intervals intervals(static_cast<size_t>(rng.nextInt(9)));
        for (Interval& interval : intervals) {
            const int64_t start = rng.nextInt(9);
            interval = {start, start + rng.nextInt(4) + 1};
        }
        if (minRemovals(intervals) != minRemovalsBruteForce(intervals)) {
            bad.push_back(intervals);
        }
    }
    check(testNumber, bad.empty(),
          std::format("400 seeded random sets match the subset oracle | Bad: {}",
                      bad.empty() ? std::string("[]") : fmt(bad.front())));

    return failures > 0 ? 1 : 0;
}
