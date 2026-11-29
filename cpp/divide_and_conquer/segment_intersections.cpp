/*
 * This problem was asked by Facebook.
 *
 * Suppose you are given two lists of n points, one list p1, p2, ..., pn on
 * the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
 * Imagine a set of n line segments connecting each point pi to qi. Write an
 * algorithm to determine how many pairs of the line segments intersect.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

/** Sorts values[from, to) using buffer as scratch space and returns the number of strict inversions inside it. */
int64_t sortAndCount(std::vector<int32_t>& values, std::vector<int32_t>& buffer, size_t from, size_t to) {
    if (to - from <= 1) {
        return 0;
    }
    const size_t mid = from + (to - from) / 2;
    int64_t crossings = sortAndCount(values, buffer, from, mid) + sortAndCount(values, buffer, mid, to);
    size_t i = from;
    size_t j = mid;
    size_t k = from;
    while (i < mid && j < to) {
        if (values[i] <= values[j]) {
            buffer[k++] = values[i++];
        } else {
            buffer[k++] = values[j++];
            crossings += static_cast<int64_t>(mid - i);  // values[j] is below every remaining left value
        }
    }
    while (i < mid) {
        buffer[k++] = values[i++];
    }
    while (j < to) {
        buffer[k++] = values[j++];
    }
    for (size_t x = from; x < to; ++x) {
        values[x] = buffer[x];
    }
    return crossings;
}

int signum(int64_t v) {
    return (v > 0) - (v < 0);
}

}  // namespace

/**
 * Segments i and j cross exactly when their endpoints are in opposite order on the two lines:
 * (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort the segments by their bottom point p; then a crossing pair is
 * precisely a pair whose top points q appear out of order, i.e. an inversion in the resulting q sequence.
 * Count inversions with merge sort (the same technique as count_inversions.cpp in this folder).
 *
 * Segments that share an endpoint (equal p or equal q) touch at that point; this is not counted as a
 * crossing. Ties in p are sorted by q so they never register as inversions, and the inversion count is
 * strict, so equal q's are not inversions either.
 *
 * Throws std::invalid_argument if the arrays have different lengths.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
int64_t countIntersections(const std::vector<int32_t>& p, const std::vector<int32_t>& q) {
    if (p.size() != q.size()) {
        throw std::invalid_argument("p and q must have the same length");
    }
    const size_t n = p.size();
    std::vector<std::pair<int64_t, int64_t>> segments(n);
    for (size_t i = 0; i < n; ++i) {
        segments[i] = {p[i], q[i]};
    }
    // Equal (p, q) pairs are indistinguishable, so an unstable sort is unobservable here.
    std::sort(segments.begin(), segments.end());
    std::vector<int32_t> tops(n);
    for (size_t i = 0; i < n; ++i) {
        tops[i] = static_cast<int32_t>(segments[i].second);
    }
    std::vector<int32_t> buffer(n);
    return sortAndCount(tops, buffer, 0, n);
}

/** Independent oracle: test every pair of segments with the opposite-order condition (computed in 64 bits). */
int64_t countIntersectionsBruteForce(const std::vector<int32_t>& p, const std::vector<int32_t>& q) {
    const size_t n = p.size();
    int64_t count = 0;
    for (size_t i = 0; i < n; ++i) {
        for (size_t j = i + 1; j < n; ++j) {
            // Compare signs: the 64-bit product of two int differences can overflow.
            if (signum(static_cast<int64_t>(p[i]) - p[j]) * signum(static_cast<int64_t>(q[i]) - q[j]) < 0) {
                ++count;
            }
        }
    }
    return count;
}

// --- Test Suite ---

namespace {

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    // p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
    int64_t result = countIntersections({1, 2, 3}, {3, 2, 1});
    check(1, result == 3, std::format("fully reversed, all 3 pairs cross | Expected: 3, Got: {}", result));

    result = countIntersections({1, 2, 3}, {1, 2, 3});
    check(2, result == 0, std::format("parallel segments | Expected: 0, Got: {}", result));

    result = countIntersections({1, 2}, {2, 1});
    check(3, result == 1, std::format("a single X | Expected: 1, Got: {}", result));

    // Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
    // Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
    result = countIntersections({3, 1, 2}, {1, 2, 3});
    check(4, result == 2, std::format("unsorted bottom points | Expected: 2, Got: {}", result));

    check(5, countIntersections({}, {}) == 0 && countIntersections({4}, {9}) == 0,
          "zero or one segment | Expected: 0");

    // Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
    result = countIntersections({1, 1, 2}, {5, 7, 7});
    check(6, result == 0,
          std::format("segments that only meet at a shared endpoint do not count | Expected: 0, Got: {}", result));

    bool threw = false;
    try {
        countIntersections({1, 2}, {1});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(7, threw, "mismatched lengths raise IllegalArgumentException");

    Random rng(14);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        const size_t n = static_cast<size_t>(rng.nextInt(13));
        std::vector<int32_t> p(n);
        std::vector<int32_t> q(n);
        for (size_t i = 0; i < n; ++i) {
            p[i] = rng.nextInt(10);
        }
        for (size_t i = 0; i < n; ++i) {
            q[i] = rng.nextInt(10);
        }
        if (countIntersections(p, q) != countIntersectionsBruteForce(p, q)) {
            ++bad;
        }
    }
    check(8, bad == 0, std::format("500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: {}", bad));

    // Java-only: extreme int values must not overflow the pair comparison or the sort.
    constexpr int32_t lowest = std::numeric_limits<int32_t>::min();
    constexpr int32_t highest = std::numeric_limits<int32_t>::max();
    const int64_t extreme = countIntersections({lowest, highest, 0}, {highest, lowest, 0});
    check(9, extreme == 3 && extreme == countIntersectionsBruteForce({lowest, highest, 0}, {highest, lowest, 0}),
          std::format("extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: {}", extreme));

    return failures > 0 ? 1 : 0;
}
