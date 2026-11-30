/*
 * This problem was asked by LinkedIn.
 *
 * Given a list of points, a central point, and an integer k, find the
 * nearest k points from the central point.
 *
 * For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
 * central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <numeric>
#include <queue>
#include <stdexcept>
#include <string>
#include <vector>

using Point = std::vector<int32_t>;
using Points = std::vector<Point>;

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

namespace {

struct Keyed {
    int64_t distance;
    int32_t index;
    const Point* point;
};

/** priority_queue keeps the "largest" on top: the worst kept entry (largest distance, then latest index). */
struct KeyedLess {
    bool operator()(const Keyed& a, const Keyed& b) const {
        return a.distance != b.distance ? a.distance < b.distance : a.index < b.index;
    }
};

int64_t addExact(int64_t a, int64_t b) {
    int64_t out = 0;
    if (__builtin_add_overflow(a, b, &out)) {
        throw std::overflow_error("long overflow");
    }
    return out;
}

int64_t multiplyExact(int64_t a, int64_t b) {
    int64_t out = 0;
    if (__builtin_mul_overflow(a, b, &out)) {
        throw std::overflow_error("long overflow");
    }
    return out;
}

}  // namespace

/**
 * Squared Euclidean distance orders points identically to true distance, so no square roots are needed. A
 * bounded max-heap of size k (the k best seen so far, worst on top) is kept while scanning, which is faster
 * than a full sort when k is much smaller than n.
 *
 * <p>Tie rule: points at equal distance are ordered by their position in the input (the index is part of the
 * key), so the result is deterministic. Results come back nearest first. If k >= points.size() all points are
 * returned; k <= 0 returns an empty vector. Points and the center are {x, y} pairs; the input is not modified
 * (the returned vectors are copies of the input's points).
 *
 * <p>Coordinates are ints; distances are exact longs (the exact arithmetic throws std::overflow_error if a squared
 * distance would exceed the long range, which needs coordinates differing by more than about 2^31).
 *
 * <p>Time Complexity: O(n log k)
 * <p>Space Complexity: O(k)
 */
static Points kNearest(const Points& points, const Point& center, int32_t k) {
    if (k <= 0) {
        return {};
    }

    const int64_t cx = center[0];
    const int64_t cy = center[1];
    // Max-heap: the worst kept entry (largest distance, then latest index) is on top.
    std::priority_queue<Keyed, std::vector<Keyed>, KeyedLess> heap;
    for (size_t index = 0; index < points.size(); index++) {
        const int64_t dx = points[index][0] - cx;
        const int64_t dy = points[index][1] - cy;
        const int64_t distance = addExact(multiplyExact(dx, dx), multiplyExact(dy, dy));
        heap.push(Keyed{distance, static_cast<int32_t>(index), &points[index]});
        if (heap.size() > static_cast<size_t>(k)) {
            heap.pop();
        }
    }

    std::vector<Keyed> kept;
    while (!heap.empty()) {
        kept.push_back(heap.top());
        heap.pop();
    }
    std::stable_sort(kept.begin(), kept.end(), [](const Keyed& a, const Keyed& b) {
        return a.distance != b.distance ? a.distance < b.distance : a.index < b.index;
    });
    Points result;
    result.reserve(kept.size());
    for (const Keyed& entry : kept) {
        result.push_back(*entry.point);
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

/** Java's Arrays.toString: [1, 2, 3]. */
static std::string fmt(const Point& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/** Java's Arrays.deepToString: [[1, 2], [3, 4]]. */
static std::string fmt(const Points& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

struct TestCase {
    Points points;
    Point center;
    int32_t k;
    Points expected;
};

int main() {
    const int32_t maxInt = std::numeric_limits<int32_t>::max();
    const int32_t minInt = std::numeric_limits<int32_t>::min();

    const std::vector<TestCase> testCases = {
        {{{0, 0}, {5, 4}, {3, 1}}, {1, 2}, 2, {{0, 0}, {3, 1}}},
        {{{0, 0}, {5, 4}, {3, 1}}, {1, 2}, 1, {{0, 0}}},
        {{{0, 0}, {5, 4}, {3, 1}}, {1, 2}, 3, {{0, 0}, {3, 1}, {5, 4}}},
        {{{0, 0}, {5, 4}, {3, 1}}, {1, 2}, 10, {{0, 0}, {3, 1}, {5, 4}}},   // k larger than n
        {{{0, 0}, {5, 4}, {3, 1}}, {1, 2}, 0, {}},
        {{}, {0, 0}, 3, {}},
        {{{1, 0}, {0, 1}, {-1, 0}, {5, 5}}, {0, 0}, 2, {{1, 0}, {0, 1}}},
        {{{0, 0}, {0, 0}, {9, 9}}, {0, 0}, 2, {{0, 0}, {0, 0}}},            // duplicate points
        {{{-3, -4}, {3, 4}, {1, 1}}, {0, 0}, 1, {{1, 1}}},                  // negative coordinates
    };

    int number = 0;
    for (const TestCase& testCase : testCases) {
        number++;
        const Points snapshot = testCase.points;
        const Points result = kNearest(testCase.points, testCase.center, testCase.k);
        const bool ok = result == testCase.expected && testCase.points == snapshot;
        check(number, ok, "center=" + fmt(testCase.center) + ", k=" + std::to_string(testCase.k)
                              + ", points=" + fmt(testCase.points) + " | Expected: " + fmt(testCase.expected)
                              + ", Got: " + fmt(result));
    }

    number++;
    const Points extreme = {{maxInt, maxInt}, {minInt, 0}, {1, 1}};
    const Points nearest = kNearest(extreme, {0, 0}, 2);
    check(number, nearest == Points{{1, 1}, {minInt, 0}},
          "extreme int coordinates are handled with exact long distances | Got: " + fmt(nearest));

    number++;
    Random rng(77);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        Points points(static_cast<size_t>(rng.nextInt(30)));
        for (Point& point : points) {
            const int32_t x = rng.nextInt(11) - 5;
            const int32_t y = rng.nextInt(11) - 5;
            point = {x, y};
        }
        const int32_t centerX = rng.nextInt(11) - 5;
        const int32_t centerY = rng.nextInt(11) - 5;
        const Point center = {centerX, centerY};
        const int32_t k = rng.nextInt(35) - 2;
        // Oracle: stable full sort by squared distance.
        std::vector<size_t> order(points.size());
        std::iota(order.begin(), order.end(), size_t{0});
        const auto squaredDistance = [&](size_t i) {
            return static_cast<int64_t>(points[i][0] - center[0]) * (points[i][0] - center[0])
                   + static_cast<int64_t>(points[i][1] - center[1]) * (points[i][1] - center[1]);
        };
        std::stable_sort(order.begin(), order.end(),
                         [&](size_t a, size_t b) { return squaredDistance(a) < squaredDistance(b); });
        const size_t expectedSize = static_cast<size_t>(std::max(0, std::min(k, static_cast<int32_t>(points.size()))));
        Points expected;
        for (size_t i = 0; i < expectedSize; i++) {
            expected.push_back(points[order[i]]);
        }
        if (kNearest(points, center, k) != expected) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("500 seeded random point sets match a stable full sort | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
