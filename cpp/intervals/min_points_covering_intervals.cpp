/*
 * This problem was asked by Google.
 *
 * Given a set of closed intervals, find the smallest set of numbers that
 * covers all the intervals. If there are multiple smallest sets, return
 * any of them.
 *
 * For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
 * of numbers that covers all these intervals is {3, 6}
 *
 * This problem was asked by Microsoft.
 *
 * Let X be a set of n intervals on the real line. We say that a set of
 * points P "stabs" X if every interval in X contains at least one point in
 * P. Compute the smallest set of points that stabs X.
 *
 * For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
 * should return [4, 9]
 *
 * (Same problem as above, so the same function solves it. Here the answer
 * is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
 * (9, 12) share only the point 9.)
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <type_traits>
#include <vector>

using Interval = std::array<int64_t, 2>;
using Intervals = std::vector<Interval>;

/**
 * Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
 * covered by the last chosen point, choose that interval's <em>end</em>. The end is the furthest-right point
 * that still covers the current interval, so it covers as many of the following intervals as any choice
 * could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
 *
 * <p>Each interval is a {start, end} pair. Returns a sorted vector of points. The input is not modified. Any
 * smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(n)
 */
static std::vector<int64_t> minCoverPoints(const Intervals& intervals) {
    Intervals sorted = intervals;
    std::stable_sort(sorted.begin(), sorted.end(), [](const Interval& a, const Interval& b) { return a[1] < b[1]; });
    std::vector<int64_t> points;
    for (const Interval& interval : sorted) {
        if (points.empty() || interval[0] > points.back()) {
            points.push_back(interval[1]);
        }
    }
    return points;
}

/** Independent validity check: does every interval contain some point? */
static bool covers(const std::vector<int64_t>& points, const Intervals& intervals) {
    for (const Interval& interval : intervals) {
        bool hit = false;
        for (int64_t p : points) {
            if (interval[0] <= p && p <= interval[1]) {
                hit = true;
                break;
            }
        }
        if (!hit) {
            return false;
        }
    }
    return true;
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
    const std::vector<std::string> names = {"prompt example", "disjoint intervals need one point each",
                                            "nested intervals", "single interval", "empty input",
                                            "all share a common point", "closed intervals touching at an endpoint"};
    const std::vector<Intervals> inputs = {
        {{0, 3}, {2, 6}, {3, 4}, {6, 9}},
        {{1, 2}, {3, 4}, {5, 6}},
        {{1, 10}, {2, 3}, {4, 5}},
        {{4, 8}},
        {},
        {{1, 5}, {2, 6}, {3, 7}},
        {{1, 2}, {2, 3}},
    };
    const std::vector<int32_t> expectedSizes = {2, 3, 2, 1, 0, 1, 1};
    const int count = static_cast<int>(names.size());
    for (int i = 0; i < count; i++) {
        const auto idx = static_cast<size_t>(i);
        const Intervals snapshot = inputs[idx];
        const std::vector<int64_t> points = minCoverPoints(inputs[idx]);
        const bool ok = static_cast<int32_t>(points.size()) == expectedSizes[idx] && covers(points, inputs[idx])
                        && inputs[idx] == snapshot;
        check(i + 1, ok,
              std::format("{} | Expected size: {}, Got: {}", names[idx], expectedSizes[idx], fmt(points)));
    }

    const Intervals stabbing = {{1, 4}, {4, 5}, {7, 9}, {9, 12}};
    const std::vector<int64_t> points = minCoverPoints(stabbing);
    check(count + 1, points == std::vector<int64_t>{4, 9} && covers(points, stabbing),
          std::format("stabbing prompt example | Expected: [4, 9], Got: {}", fmt(points)));

    // Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
    JavaRandom rng(30);
    std::vector<Intervals> bad;
    for (int round = 0; round < 300; round++) {
        Intervals intervals(static_cast<size_t>(rng.nextInt(7)));
        for (Interval& interval : intervals) {
            const int64_t start = rng.nextInt(9);
            interval = {start, start + rng.nextInt(5)};
        }
        int smallest = INT32_MAX;
        for (int32_t mask = 0; mask < (1 << 13); mask++) {
            const int size = std::popcount(static_cast<uint32_t>(mask));
            if (size >= smallest) {
                continue;
            }
            std::vector<int64_t> combo;
            for (int p = 0; p < 13; p++) {
                if ((mask >> p & 1) != 0) {
                    combo.push_back(p);
                }
            }
            if (covers(combo, intervals)) {
                smallest = size;
            }
        }
        if (static_cast<int>(minCoverPoints(intervals).size()) != smallest) {
            bad.push_back(intervals);
        }
    }
    check(count + 2, bad.empty(),
          std::format("300 seeded random sets: size equals the exhaustive minimum | Bad: {}",
                      bad.empty() ? std::string("[]") : fmt(bad.front())));

    return failures > 0 ? 1 : 0;
}
