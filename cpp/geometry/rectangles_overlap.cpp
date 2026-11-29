/*
 * This problem was asked by Google.
 *
 * You are given given a list of rectangles represented by min and max x-
 * and y-coordinates. Compute whether or not a pair of rectangles overlap
 * each other. If one rectangle completely covers another, it is considered
 * overlapping.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * },
 * {
 *     "top_left": (-1, 3),
 *     "dimensions": (2, 1)
 * },
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3)
 * }
 *
 * return true as the first and third rectangle overlap each other
 *
 * (In C++ a rectangle is Rect{x, y, width, height}, where (x, y) is the top_left corner.)
 */

#include <algorithm>
#include <array>
#include <cmath>
#include <compare>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/** A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward. */
struct Rect {
    double x;
    double y;
    double width;
    double height;
};

using Box = std::array<double, 4>;
using IndexPair = std::array<int32_t, 2>;

/** {left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner. */
static Box bounds(const Rect& rect) {
    if (std::isnan(rect.width) || std::isnan(rect.height) || std::isnan(rect.x) || std::isnan(rect.y)) {
        throw std::invalid_argument("rectangle values must not be NaN");
    }
    if (rect.width < 0 || rect.height < 0) {
        throw std::invalid_argument("dimensions must be non-negative");
    }
    return {rect.x, rect.y - rect.height, rect.x + rect.width, rect.y};
}

/** True if the two {left, bottom, right, top} boxes share positive area. */
static bool overlap(const Box& a, const Box& b) {
    return std::fmin(a[2], b[2]) - std::fmax(a[0], b[0]) > 0
           && std::fmin(a[3], b[3]) - std::fmax(a[1], b[1]) > 0;
}

/**
 * Every pair (i, j), i < j, of rectangles that overlap, as {i, j}. Checks all pairs directly.
 *
 * <p>Overlap means a region of positive area in common, which includes one rectangle covering another.
 * Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
 * which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
 *
 * <p>Time Complexity: O(n^2)
 * <p>Space Complexity: O(k) for k overlapping pairs
 */
std::vector<IndexPair> overlappingPairs(const std::vector<Rect>& rects) {
    std::vector<Box> boxes;
    for (const Rect& r : rects) {
        boxes.push_back(bounds(r));
    }
    std::vector<IndexPair> pairs;
    for (size_t i = 0; i < boxes.size(); i++) {
        for (size_t j = i + 1; j < boxes.size(); j++) {
            if (overlap(boxes[i], boxes[j])) {
                pairs.push_back(IndexPair{static_cast<int32_t>(i), static_cast<int32_t>(j)});
            }
        }
    }
    return pairs;
}

struct Entry {
    Box box;
    int32_t index;
};

/**
 * Returns indices {i, j}, i < j, of some overlapping pair, or std::nullopt.
 *
 * <p>Sweep over x: process rectangles by increasing left edge and keep an active list of those whose
 * right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
 * active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
 * active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
 *
 * <p>Time Complexity: O(n log n) to sort, plus O(n * active)
 * <p>Space Complexity: O(n)
 */
std::optional<IndexPair> findOverlappingPair(const std::vector<Rect>& rects) {
    std::vector<Entry> boxes;
    for (size_t i = 0; i < rects.size(); i++) {
        const Box box = bounds(rects[i]);
        if (box[2] > box[0] && box[3] > box[1]) {          // skip zero-area
            boxes.push_back(Entry{box, static_cast<int32_t>(i)});
        }
    }
    // Java's List.sort is stable, so use std::stable_sort; strong_order mirrors Double.compare.
    std::stable_sort(boxes.begin(), boxes.end(), [](const Entry& l, const Entry& r) {
        return std::strong_order(l.box[0], r.box[0]) < 0;
    });

    std::vector<Entry> active;
    for (const Entry& entry : boxes) {
        std::vector<Entry> stillActive;
        for (const Entry& e : active) {
            if (e.box[2] > entry.box[0]) {
                stillActive.push_back(e);
            }
        }
        active = std::move(stillActive);
        for (const Entry& other : active) {
            if (overlap(entry.box, other.box)) {
                return IndexPair{std::min(entry.index, other.index), std::max(entry.index, other.index)};
            }
        }
        active.push_back(entry);
    }
    return std::nullopt;
}

bool hasOverlap(const std::vector<Rect>& rects) {
    return findOverlappingPair(rects).has_value();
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

static std::string show(const std::vector<IndexPair>& pairs) {
    std::string out = "[";
    for (const IndexPair& p : pairs) {
        out += out.size() > 1 ? ", " : "";
        out += std::format("({}, {})", p[0], p[1]);
    }
    return out + "]";
}

// The unit cell (x, y) packed into one key like Java's (x << 32) ^ (y & 0xffffffffL).
static std::unordered_set<int64_t> cells(const Rect& r) {
    const Box box = bounds(r);
    std::unordered_set<int64_t> result;
    for (int64_t x = static_cast<int64_t>(box[0]); x < static_cast<int64_t>(box[2]); x++) {
        for (int64_t y = static_cast<int64_t>(box[1]); y < static_cast<int64_t>(box[3]); y++) {
            result.insert(static_cast<int64_t>((static_cast<uint64_t>(x) << 32)
                                               ^ (static_cast<uint64_t>(y) & 0xffffffffULL)));
        }
    }
    return result;
}

static bool cellsIntersect(const Rect& r1, const Rect& r2) {
    const std::unordered_set<int64_t> other = cells(r2);
    for (int64_t cell : cells(r1)) {
        if (other.contains(cell)) {
            return true;
        }
    }
    return false;
}

int main() {
    const std::vector<Rect> prompt = {rect(1, 4, 3, 3), rect(-1, 3, 2, 1), rect(0, 5, 4, 3)};
    check(1, hasOverlap(prompt), "prompt example | Expected: true");

    // Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
    // rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
    // (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
    const std::vector<IndexPair> pairs = overlappingPairs(prompt);
    check(2, pairs.size() == 2 && pairs[0] == IndexPair{0, 2} && pairs[1] == IndexPair{1, 2},
          "all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: " + show(pairs));

    const std::optional<IndexPair> pair = findOverlappingPair(prompt);
    check(3, pair.has_value() && (*pair == IndexPair{0, 2} || *pair == IndexPair{1, 2}),
          "the sweep returns a genuinely overlapping pair | Got: "
              + (pair.has_value() ? std::format("[{}, {}]", (*pair)[0], (*pair)[1]) : std::string("null")));

    check(4, !hasOverlap(std::vector<Rect>(prompt.begin(), prompt.begin() + 2)),
          "rectangles that only touch do not overlap | Expected: false");
    check(5, hasOverlap({rect(0, 10, 10, 10), rect(2, 8, 3, 2)}), "one completely covers another | Expected: true");
    check(6, !hasOverlap({rect(0, 2, 2, 2), rect(5, 9, 1, 1)}), "far apart | Expected: false");
    check(7, !hasOverlap({}) && !hasOverlap({rect(0, 1, 1, 1)}), "fewer than two rectangles | Expected: false");
    check(8, !hasOverlap({rect(0, 5, 5, 5), rect(2, 3, 0, 2)}),
          "a zero-width rectangle has no area to overlap | Expected: false");

    // x ranges overlap but y ranges don't: the sweep must still check y.
    check(9, !hasOverlap({rect(0, 2, 5, 2), rect(1, 10, 5, 2)}), "x ranges overlap, y ranges do not | Expected: false");

    JavaRandom rng(21);
    int mismatches = 0;
    for (int round = 0; round < 500; round++) {
        std::vector<Rect> rects;
        const int32_t count = rng.nextInt(6);
        for (int32_t i = 0; i < count; i++) {
            // Java evaluates the arguments left to right, so draw them one by one.
            const double x = rng.nextInt(7) - 3;
            const double y = rng.nextInt(7) - 3;
            const double w = rng.nextInt(5);
            const double h = rng.nextInt(5);
            rects.push_back(rect(x, y, w, h));
        }
        bool expected = false;
        for (size_t i = 0; i < rects.size(); i++) {
            for (size_t j = i + 1; j < rects.size(); j++) {
                expected |= cellsIntersect(rects[i], rects[j]);
            }
        }
        const std::optional<IndexPair> found = findOverlappingPair(rects);
        const bool validPair = !found.has_value()
                               || ((*found)[0] < (*found)[1]
                                   && cellsIntersect(rects[static_cast<size_t>((*found)[0])],
                                                     rects[static_cast<size_t>((*found)[1])]));
        if (found.has_value() != expected || !validPair) {
            mismatches++;
        }
    }
    check(10, mismatches == 0,
          std::format("500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | "
                      "Mismatches: {}", mismatches));

    const bool threw = throwsAs<std::invalid_argument>([&] { hasOverlap({rect(0, 0, -1, 1), rect(0, 0, 1, 1)}); });
    check(11, threw, "negative dimensions raise IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
