/*
 * This problem was asked by Google.
 *
 * Given two rectangles on a 2D graph, return the area of their
 * intersection. If the rectangles don't intersect, return 0.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * }
 *
 * and
 *
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3) # width, height
 * }
 *
 * return 6.
 *
 * (In C++ a rectangle is Rect{x, y, width, height}, where (x, y) is the top_left corner.)
 */

#include <array>
#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>

/** A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward. */
struct Rect {
    double x;
    double y;
    double width;
    double height;
};

/** {left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner. */
static std::array<double, 4> bounds(const Rect& rect) {
    if (std::isnan(rect.width) || std::isnan(rect.height) || std::isnan(rect.x) || std::isnan(rect.y)) {
        throw std::invalid_argument("rectangle values must not be NaN");
    }
    if (rect.width < 0 || rect.height < 0) {
        throw std::invalid_argument("dimensions must be non-negative");
    }
    return {rect.x, rect.y - rect.height, rect.x + rect.width, rect.y};
}

/**
 * Two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along each axis the
 * overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the rectangles are
 * disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is width * height of
 * the overlap.
 *
 * <p>Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
 * values) raise std::invalid_argument.
 *
 * <p>Time Complexity: O(1)
 * <p>Space Complexity: O(1)
 */
double intersectionArea(const Rect& a, const Rect& b) {
    const std::array<double, 4> boxA = bounds(a);
    const std::array<double, 4> boxB = bounds(b);

    const double overlapWidth = std::fmin(boxA[2], boxB[2]) - std::fmax(boxA[0], boxB[0]);
    const double overlapHeight = std::fmin(boxA[3], boxB[3]) - std::fmax(boxA[1], boxB[1]);
    if (overlapWidth <= 0 || overlapHeight <= 0) {
        return 0;
    }
    return overlapWidth * overlapHeight;
}

// The unit cell (x, y) packed into one key like Java's (x << 32) ^ (y & 0xffffffffL).
static std::unordered_set<int64_t> cells(const Rect& rect) {
    const std::array<double, 4> box = bounds(rect);
    if (box[0] != std::rint(box[0]) || box[1] != std::rint(box[1]) || box[2] != std::rint(box[2])
        || box[3] != std::rint(box[3])) {
        throw std::invalid_argument("the cell oracle needs integer rectangles");
    }
    std::unordered_set<int64_t> result;
    for (int64_t x = static_cast<int64_t>(box[0]); x < static_cast<int64_t>(box[2]); x++) {
        for (int64_t y = static_cast<int64_t>(box[1]); y < static_cast<int64_t>(box[3]); y++) {
            result.insert(static_cast<int64_t>((static_cast<uint64_t>(x) << 32)
                                               ^ (static_cast<uint64_t>(y) & 0xffffffffULL)));
        }
    }
    return result;
}

/** Independent oracle for integer rectangles: count the unit cells covered by both. */
int64_t intersectionAreaByCells(const Rect& a, const Rect& b) {
    const std::unordered_set<int64_t> cellsA = cells(a);
    const std::unordered_set<int64_t> cellsB = cells(b);
    int64_t count = 0;
    for (int64_t cell : cellsA) {
        if (cellsB.contains(cell)) {
            count++;
        }
    }
    return count;
}

// --- Test Suite ---

// Java's java.util.Random (48-bit LCG), so the seeded streams match the Java tests exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits - val) + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Double.toString for the values printed here (1 or 2 digits, e.g. "6.0", "0.75").
static std::string jd(double value) {
    if (std::isfinite(value) && value == std::floor(value) && std::fabs(value) < 1e7) {
        return std::format("{:.1f}", value);
    }
    return std::format("{}", value);
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

static Rect rect(double x, double y, double w, double h) {
    return Rect{x, y, w, h};
}

int main() {
    const Rect a = rect(1, 4, 3, 3);
    const Rect b = rect(0, 5, 4, 3);
    double result = intersectionArea(a, b);
    check(1, result == 6, "prompt example | Expected: 6, Got: " + jd(result));
    check(2, intersectionArea(b, a) == 6, "argument order does not matter");

    result = intersectionArea(rect(0, 2, 2, 2), rect(5, 9, 1, 1));
    check(3, result == 0, "far apart | Expected: 0, Got: " + jd(result));

    result = intersectionArea(rect(0, 2, 2, 2), rect(2, 2, 2, 2));
    check(4, result == 0, "sharing only an edge | Expected: 0, Got: " + jd(result));

    result = intersectionArea(rect(0, 2, 2, 2), rect(2, 4, 2, 2));
    check(5, result == 0, "touching at a corner | Expected: 0, Got: " + jd(result));

    result = intersectionArea(rect(0, 10, 10, 10), rect(2, 8, 3, 2));
    check(6, result == 6, "one fully inside the other: area of the inner one | Expected: 6, Got: " + jd(result));

    result = intersectionArea(rect(3, 3, 4, 2), rect(3, 3, 4, 2));
    check(7, result == 8, "identical rectangles | Expected: 8, Got: " + jd(result));

    result = intersectionArea(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1));
    check(8, std::fabs(result - 0.75) < 1e-9, "non-integer sizes | Expected: 0.75, Got: " + jd(result));

    bool threw = throwsAs<std::invalid_argument>([&] { intersectionArea(rect(0, 0, -1, 2), a); });
    check(9, threw, "negative width raises IllegalArgumentException");

    JavaRandom rng(3);
    int mismatches = 0;
    for (int round = 0; round < 500; round++) {
        // Java evaluates the constructor arguments left to right, so draw them one by one.
        const double x1 = rng.nextInt(9) - 4;
        const double y1 = rng.nextInt(9) - 4;
        const double w1 = rng.nextInt(6);
        const double h1 = rng.nextInt(6);
        const Rect r1 = rect(x1, y1, w1, h1);
        const double x2 = rng.nextInt(9) - 4;
        const double y2 = rng.nextInt(9) - 4;
        const double w2 = rng.nextInt(6);
        const double h2 = rng.nextInt(6);
        const Rect r2 = rect(x2, y2, w2, h2);
        if (intersectionArea(r1, r2) != static_cast<double>(intersectionAreaByCells(r1, r2))) {
            mismatches++;
        }
    }
    check(10, mismatches == 0,
          std::format("500 seeded random integer pairs match the unit-cell count | Mismatches: {}", mismatches));

    threw = throwsAs<std::invalid_argument>([&] { intersectionArea(rect(0, 0, std::nan(""), 2), a); });
    check(11, threw, "a NaN dimension raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
