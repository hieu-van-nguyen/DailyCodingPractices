/*
 * This problem was asked by Google.
 *
 * Given a set of points (x, y) on a 2D cartesian plane, find the two closest
 * points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
 * (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
 */

#include <algorithm>
#include <array>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** A point with integer coordinates; natural order is by x, then by y (like Python tuples). */
struct Point {
    int64_t x;
    int64_t y;

    bool operator==(const Point& other) const {
        return x == other.x && y == other.y;
    }

    bool operator<(const Point& other) const {
        return x != other.x ? x < other.x : y < other.y;
    }

    std::string toString() const {
        return "(" + std::to_string(x) + ", " + std::to_string(y) + ")";
    }
};

namespace {

/** Squared distance, computed with exact arithmetic (overflow throws, like Java's ArithmeticException). */
int64_t squared(const Point& p, const Point& q) {
    int64_t dx = 0;
    int64_t dy = 0;
    int64_t dx2 = 0;
    int64_t dy2 = 0;
    int64_t sum = 0;
    if (__builtin_sub_overflow(p.x, q.x, &dx) || __builtin_sub_overflow(p.y, q.y, &dy)
        || __builtin_mul_overflow(dx, dx, &dx2) || __builtin_mul_overflow(dy, dy, &dy2)
        || __builtin_add_overflow(dx2, dy2, &sum)) {
        throw std::overflow_error("long overflow");
    }
    return sum;
}

int64_t squaredOf(int64_t d) {
    int64_t r = 0;
    if (__builtin_mul_overflow(d, d, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

/** Result of solving a range: best squared distance, the pair, and the range's points sorted by y. */
struct Solution {
    int64_t best;
    Point p;
    Point q;
    std::vector<Point> byY;
};

bool byYThenXLess(const Point& a, const Point& b) {
    return a.y != b.y ? a.y < b.y : a.x < b.x;
}

Solution solve(const std::vector<Point>& byX, size_t lo, size_t hi) {
    if (hi - lo <= 3) {
        std::vector<Point> chunk(byX.begin() + static_cast<std::ptrdiff_t>(lo),
                                 byX.begin() + static_cast<std::ptrdiff_t>(hi));
        int64_t best = std::numeric_limits<int64_t>::max();
        bool have = false;
        Point bp{0, 0};
        Point bq{0, 0};
        for (size_t i = 0; i < chunk.size(); i++) {
            for (size_t j = i + 1; j < chunk.size(); j++) {
                int64_t d = squared(chunk[i], chunk[j]);
                if (!have || d < best) {
                    have = true;
                    best = d;
                    bp = chunk[i];
                    bq = chunk[j];
                }
            }
        }
        std::stable_sort(chunk.begin(), chunk.end(), byYThenXLess);
        return Solution{best, bp, bq, std::move(chunk)};
    }
    size_t mid = static_cast<size_t>((static_cast<uint32_t>(lo) + static_cast<uint32_t>(hi)) >> 1);
    int64_t line = byX[mid].x;
    Solution left = solve(byX, lo, mid);
    Solution right = solve(byX, mid, hi);
    int64_t best = 0;
    Point p{0, 0};
    Point q{0, 0};
    if (left.best <= right.best) {
        best = left.best;
        p = left.p;
        q = left.q;
    } else {
        best = right.best;
        p = right.p;
        q = right.q;
    }
    const std::vector<Point>& yLeft = left.byY;
    const std::vector<Point>& yRight = right.byY;
    std::vector<Point> merged;   // merge the two halves by y
    merged.reserve(yLeft.size() + yRight.size());
    size_t i = 0;
    size_t j = 0;
    while (i < yLeft.size() && j < yRight.size()) {
        // compare(yLeft[i], yRight[j]) <= 0  <=>  !(yRight[j] < yLeft[i])
        if (!byYThenXLess(yRight[j], yLeft[i])) {
            merged.push_back(yLeft[i++]);
        } else {
            merged.push_back(yRight[j++]);
        }
    }
    merged.insert(merged.end(), yLeft.begin() + static_cast<std::ptrdiff_t>(i), yLeft.end());
    merged.insert(merged.end(), yRight.begin() + static_cast<std::ptrdiff_t>(j), yRight.end());

    std::vector<Point> strip;
    for (const Point& point : merged) {
        int64_t dx = point.x - line;
        if (squaredOf(dx) < best) {
            strip.push_back(point);
        }
    }
    for (size_t a = 0; a < strip.size(); a++) {
        for (size_t b = a + 1; b < strip.size(); b++) {
            int64_t dy = strip[b].y - strip[a].y;
            if (squaredOf(dy) >= best) {
                break;
            }
            int64_t d = squared(strip[a], strip[b]);
            if (d < best) {
                best = d;
                p = strip[a];
                q = strip[b];
            }
        }
    }
    return Solution{best, p, q, std::move(merged)};
}

}  // namespace

/**
 * Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
 * recursively. The best pair could still straddle the dividing line, but only points within delta (the best
 * distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
 * the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
 * pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
 * O(n^2) for trying every pair.
 *
 * Distances are compared squared, so integer coordinates stay exact (computed with overflow-checked arithmetic:
 * coordinates within +-1.5e9 are always safe in an int64_t). Returns the pair as an array [p, q] with p <= q (the
 * prompt's example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned. Duplicate points
 * are distance 0 apart and are returned if present. At least two points are needed (std::invalid_argument
 * otherwise). The input list is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
std::array<Point, 2> closestPair(const std::vector<Point>& points) {
    if (points.size() < 2) {
        throw std::invalid_argument("need at least two points");
    }
    std::vector<Point> byX(points);
    std::stable_sort(byX.begin(), byX.end());
    Solution result = solve(byX, 0, byX.size());
    std::array<Point, 2> pair = {result.p, result.q};
    std::stable_sort(pair.begin(), pair.end());
    return pair;
}

/** Independent oracle: the smallest squared distance over every pair. */
int64_t closestDistanceByBruteForce(const std::vector<Point>& points) {
    int64_t best = std::numeric_limits<int64_t>::max();
    for (size_t i = 0; i < points.size(); i++) {
        for (size_t j = i + 1; j < points.size(); j++) {
            best = std::min(best, squared(points[i], points[j]));
        }
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Exact port of java.util.Random (48-bit LCG) so the seeded streams match Java. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps), done on uint32_t
                uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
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

static std::vector<Point> pts(std::initializer_list<int64_t> coordinates) {
    std::vector<Point> list;
    std::vector<int64_t> c(coordinates);
    for (size_t i = 0; i < c.size(); i += 2) {
        list.push_back(Point{c[i], c[i + 1]});
    }
    return list;
}

static int count(const std::vector<Point>& list, const Point& p) {
    return static_cast<int>(std::count(list.begin(), list.end(), p));
}

static std::string fmt(const std::array<Point, 2>& pair) {
    return "[" + pair[0].toString() + ", " + pair[1].toString() + "]";
}

static bool pairEquals(const std::array<Point, 2>& pair, const Point& a, const Point& b) {
    return pair[0] == a && pair[1] == b;
}

int main() {
    std::vector<Point> points = pts({1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3});
    std::array<Point, 2> result = closestPair(points);
    check(1, pairEquals(result, Point{-1, -1}, Point{1, 1}),
          "prompt example | Expected: [(-1, -1), (1, 1)], Got: " + fmt(result));

    check(2, pairEquals(closestPair(pts({0, 0, 3, 4})), Point{0, 0}, Point{3, 4}), "exactly two points");
    check(3, pairEquals(closestPair(pts({2, 2, 9, 9, 2, 2, 0, 5})), Point{2, 2}, Point{2, 2}),
          "duplicate points are at distance 0");

    result = closestPair(pts({0, 0, 10, 0, 5, 1, 5, -1, 20, 20}));
    check(4, pairEquals(result, Point{5, -1}, Point{5, 1}),
          "a close pair that straddles the middle | Got: " + fmt(result));

    int errors = 0;
    for (const std::vector<Point>& bad : {pts({}), pts({1, 1})}) {
        try {
            closestPair(bad);
            errors++;
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(5, errors == 0, "fewer than two points raises IllegalArgumentException");

    std::vector<Point> original(points);
    closestPair(points);
    const std::vector<Point>& readOnly = points;
    closestPair(readOnly);
    check(6, points == original, "the input list is not reordered (an unmodifiable list works too)");

    JavaRandom rng(147);
    int bad = 0;
    const int32_t spans[] = {3, 10, 1000};
    for (int round = 0; round < 1500; round++) {
        int32_t span = spans[rng.nextInt(3)];
        std::vector<Point> list;
        int32_t size = 2 + rng.nextInt(39);
        for (int32_t i = 0; i < size; i++) {
            int64_t px = rng.nextInt(2 * span + 1) - span;
            int64_t py = rng.nextInt(2 * span + 1) - span;
            list.push_back(Point{px, py});
        }
        std::array<Point, 2> pair = closestPair(list);
        Point p = pair[0];
        Point q = pair[1];
        int64_t dx = p.x - q.x;
        int64_t dy = p.y - q.y;
        if (dx * dx + dy * dy != closestDistanceByBruteForce(list) || count(list, p) < 1 || count(list, q) < 1
            || (p == q && count(list, p) < 2)) {
            bad++;
        }
    }
    check(7, bad == 0,
          std::format("1500 seeded random point sets: the pair returned is at the true minimum distance and "
                      "really comes from the input (dense and sparse sets) | Bad: {}",
                      bad));

    const int32_t n = 50'000;
    std::vector<Point> big;
    for (int32_t i = 0; i < n; i++) {
        int64_t px = static_cast<int64_t>(rng.nextInt(2'000'000'001)) - 1'000'000'000;
        int64_t py = static_cast<int64_t>(rng.nextInt(2'000'000'001)) - 1'000'000'000;
        big.push_back(Point{px, py});
    }
    std::array<Point, 2> pair = closestPair(big);
    std::vector<Point> sample(big);
    std::stable_sort(sample.begin(), sample.end());
    int64_t neighbourBest = std::numeric_limits<int64_t>::max();
    for (size_t i = 0; i + 1 < sample.size(); i++) {
        neighbourBest = std::min(neighbourBest, squared(sample[i], sample[i + 1]));
    }
    check(8, squared(pair[0], pair[1]) <= neighbourBest,
          "50000 points in O(n log n): never worse than the best of the x-sorted neighbours");

    std::vector<Point> line;
    for (int64_t i = 0; i < 30'000; i++) {
        line.push_back(Point{i * 7919 % 100'003, 5});
    }
    pair = closestPair(line);
    std::vector<int64_t> xs;
    for (const Point& p : line) {
        xs.push_back(p.x);
    }
    std::sort(xs.begin(), xs.end());
    int64_t smallestGap = std::numeric_limits<int64_t>::max();   // on a line the closest pair is adjacent in order
    for (size_t i = 0; i + 1 < xs.size(); i++) {
        smallestGap = std::min(smallestGap, xs[i + 1] - xs[i]);
    }
    int64_t gap = pair[0].x - pair[1].x;
    if (gap < 0) {
        gap = -gap;
    }
    check(9, gap == smallestGap,
          std::format("30000 collinear points (every strip point shares a y): the smallest gap {} is found",
                      smallestGap));

    return failures > 0 ? 1 : 0;
}
