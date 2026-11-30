/*
 * This problem was asked by VMware.
 *
 * The skyline of a city is composed of several buildings of various widths
 * and heights, possibly overlapping one another when viewed from a distance.
 * We can represent the buildings using an array of (left, right, height)
 * tuples, which tell us where on an imaginary x-axis a building begins and
 * ends, and how tall it is. The skyline itself can be described by a list of
 * (x, height) tuples, giving the locations at which the height visible to a
 * distant observer changes, and each new height.
 *
 * Given an array of buildings as described above, create a function that
 * returns the skyline.
 *
 * For example, suppose the input consists of the buildings [(0, 15, 3), (4,
 * 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
 * that looks like the one below.
 *
 *      ______
 *     |      |        ___
 *  ___|      |___    |   |
 * |   |   B  |   |   | C |
 * | A |      | A |   |   |
 * |   |      |   |   |   |
 * ------------------------
 *
 * As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
 * (19, 4), (23, 0)]
 */

#include <algorithm>
#include <array>
#include <charconv>
#include <cmath>
#include <compare>
#include <cstddef>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <limits>
#include <queue>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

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

/** A building {left, right, height}. */
using Building = std::array<double, 3>;
/** A skyline point {x, height}. */
using SkyPoint = std::array<double, 2>;

namespace {

/** Java's Double.compare (total order, -0.0 below 0.0); no NaN reaches it because buildings are validated. */
bool doubleLess(double a, double b) {
    return std::strong_order(a, b) < 0;
}

template <size_t N>
std::string arrayToString(const std::array<double, N>& values);

/** Java's Double.toString: 2.0, 1.5, 1.0E10 (scientific outside [1e-3, 1e7)). */
std::string javaDouble(double value) {
    if (std::isnan(value)) {
        return "NaN";
    }
    if (std::isinf(value)) {
        return value > 0 ? "Infinity" : "-Infinity";
    }
    if (value == 0) {
        return std::signbit(value) ? "-0.0" : "0.0";
    }
    const double magnitude = std::fabs(value);
    if (magnitude >= 1e-3 && magnitude < 1e7) {
        std::string text = std::format("{}", value);
        if (text.find('.') == std::string::npos) {
            text += ".0";
        }
        return text;
    }
    char buffer[64];
    const auto result = std::to_chars(buffer, buffer + sizeof buffer, value, std::chars_format::scientific);
    const std::string text(buffer, result.ptr);
    const size_t e = text.find('e');
    std::string mantissa = text.substr(0, e);
    if (mantissa.find('.') == std::string::npos) {
        mantissa += ".0";
    }
    return mantissa + "E" + std::to_string(std::stoi(text.substr(e + 1)));
}

/** Java's Arrays.toString for double[]. */
template <size_t N>
std::string arrayToString(const std::array<double, N>& values) {
    std::string out = "[";
    for (size_t i = 0; i < N; i++) {
        if (i > 0) {
            out += ", ";
        }
        out += javaDouble(values[i]);
    }
    return out + "]";
}

/** Heap order: tallest first; among equal heights the one ending first. priority_queue keeps the "largest" on top. */
struct TallestFirstLess {
    bool operator()(const Building* lhs, const Building* rhs) const {
        const double lhsKey = -(*lhs)[2];
        const double rhsKey = -(*rhs)[2];
        if (doubleLess(lhsKey, rhsKey)) {
            return false;
        }
        if (doubleLess(rhsKey, lhsKey)) {
            return true;
        }
        return doubleLess((*rhs)[1], (*lhs)[1]);
    }
};

}  // namespace

/**
 * Sweep line from left to right over the x coordinates where something can change (every building's left and
 * right edge), keeping a max-heap of the buildings that have started. At each x:
 * <ol>
 * <li>add every building starting at or before x;</li>
 * <li>discard buildings from the top of the heap that have already ended (right <= x). Buildings buried below
 * the top are removed lazily, only when they surface;</li>
 * <li>the visible height is the top of the heap, or 0 if it is empty.</li>
 * </ol>
 * Emit {x, height} whenever the height differs from the previous one, so equal heights next to each other
 * (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
 * always ends with a point at height 0.
 *
 * <p>Buildings are {left, right, height} triples spanning [left, right) with left < right and height > 0
 * (otherwise std::invalid_argument; a NaN is rejected too); coordinates and heights are doubles, so
 * integer and floating-point inputs both work. The input is not modified.
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(n)
 */
static std::vector<SkyPoint> getSkyline(const std::vector<Building>& buildings) {
    for (const Building& building : buildings) {
        if (!(building[0] < building[1]) || !(building[2] > 0)) {
            throw std::invalid_argument("invalid building " + arrayToString(building));
        }
    }

    std::vector<Building> ordered = buildings;
    std::stable_sort(ordered.begin(), ordered.end(), [](const Building& lhs, const Building& rhs) {
        for (size_t i = 0; i < 3; i++) {
            if (doubleLess(lhs[i], rhs[i])) {
                return true;
            }
            if (doubleLess(rhs[i], lhs[i])) {
                return false;
            }
        }
        return false;
    });
    std::set<double> xs;
    for (const Building& building : ordered) {
        xs.insert(building[0] + 0.0);            // + 0.0 turns -0.0 into 0.0 so both zeros are one coordinate
        xs.insert(building[1] + 0.0);
    }

    std::vector<SkyPoint> skyline;
    std::priority_queue<const Building*, std::vector<const Building*>, TallestFirstLess> heap;
    size_t index = 0;
    double previous = 0;
    for (const double x : xs) {
        while (index < ordered.size() && ordered[index][0] <= x) {
            heap.push(&ordered[index]);
            index++;
        }
        while (!heap.empty() && (*heap.top())[1] <= x) {
            heap.pop();
        }
        const double current = heap.empty() ? 0 : (*heap.top())[2];
        if (current != previous) {
            skyline.push_back({x, current});
            previous = current;
        }
    }
    return skyline;
}

/**
 * Independent oracle for integer coordinates: compute the visible height of every unit column directly, then
 * list the columns where it changes.
 */
static std::vector<SkyPoint> getSkylineByColumns(const std::vector<Building>& buildings) {
    std::vector<SkyPoint> skyline;
    if (buildings.empty()) {
        return skyline;
    }
    int64_t low = std::numeric_limits<int64_t>::max();
    int64_t high = std::numeric_limits<int64_t>::min();
    for (const Building& building : buildings) {
        low = std::min(low, static_cast<int64_t>(building[0]));
        high = std::max(high, static_cast<int64_t>(building[1]));
    }
    double previous = 0;
    for (int64_t x = low; x <= high; x++) {
        const double column = static_cast<double>(x);
        double current = 0;
        for (const Building& building : buildings) {
            if (building[0] <= column && column < building[1]) {
                current = std::max(current, building[2]);
            }
        }
        if (current != previous) {
            skyline.push_back({column, current});
            previous = current;
        }
    }
    return skyline;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool same(const std::vector<SkyPoint>& actual, const std::vector<SkyPoint>& expected) {
    return actual == expected;
}

static std::string fmt(double v) {
    return v == std::rint(v) ? std::to_string(static_cast<int64_t>(v)) : javaDouble(v);
}

static std::string show(const std::vector<SkyPoint>& points) {
    std::string out = "[";
    for (size_t i = 0; i < points.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(points[i][0]) + " -> " + fmt(points[i][1]);
    }
    return out + "]";
}

static std::vector<Building> b(std::initializer_list<double> values) {
    const std::vector<double> flat(values);
    std::vector<Building> result(flat.size() / 3);
    for (size_t i = 0; i < result.size(); i++) {
        result[i] = {flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]};
    }
    return result;
}

static std::vector<SkyPoint> p(std::initializer_list<double> values) {
    const std::vector<double> flat(values);
    std::vector<SkyPoint> result(flat.size() / 2);
    for (size_t i = 0; i < result.size(); i++) {
        result[i] = {flat[2 * i], flat[2 * i + 1]};
    }
    return result;
}

int main() {
    const std::vector<Building> promptBuildings = b({0, 15, 3, 4, 11, 5, 19, 23, 4});
    const std::vector<SkyPoint> promptExpected = p({0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0});
    std::vector<SkyPoint> result = getSkyline(promptBuildings);
    check(1, same(result, promptExpected), "prompt example | Expected: " + show(promptExpected) + ", Got: " + show(result));

    struct Case {
        std::string name;
        std::vector<Building> buildings;
        std::vector<SkyPoint> expected;
    };
    const std::vector<Case> testCases = {
        {"no buildings", b({}), p({})},
        {"one building", b({2, 9, 6}), p({2, 6, 9, 0})},
        {"touching buildings of equal height merge", b({0, 3, 5, 3, 6, 5}), p({0, 5, 6, 0})},
        {"touching buildings of different height", b({0, 3, 5, 3, 6, 2}), p({0, 5, 3, 2, 6, 0})},
        {"same start, different heights", b({0, 4, 2, 0, 4, 7}), p({0, 7, 4, 0})},
        {"a tall building hides a short one entirely", b({0, 10, 9, 2, 5, 3}), p({0, 9, 10, 0})},
        {"overlapping with the shorter one ending later", b({0, 6, 4, 2, 9, 2}), p({0, 4, 6, 2, 9, 0})},
        {"tall building ends exactly where a short one starts", b({0, 5, 8, 5, 9, 1}), p({0, 8, 5, 1, 9, 0})},
        {"gap between buildings", b({0, 2, 3, 5, 7, 3}), p({0, 3, 2, 0, 5, 3, 7, 0})},
        {"a short building outlasts a tall one inside it", b({0, 8, 2, 3, 5, 6}), p({0, 2, 3, 6, 5, 2, 8, 0})},
        {"floating-point coordinates", b({0.5, 2.5, 1, 1.5, 3.5, 2}), p({0.5, 1, 1.5, 2, 3.5, 0})},
        {"unsorted input", b({19, 23, 4, 4, 11, 5, 0, 15, 3}), promptExpected},
    };
    int number = 1;
    for (const Case& testCase : testCases) {
        number++;
        result = getSkyline(testCase.buildings);
        check(number, same(result, testCase.expected), testCase.name + " | Expected: " + show(testCase.expected)
                                                           + ", Got: " + show(result));
    }

    number++;
    std::vector<std::string> errors;
    const double nan = std::numeric_limits<double>::quiet_NaN();
    const std::vector<Building> invalid = {{3, 3, 5}, {4, 2, 5}, {0, 5, 0}, {0, 5, -1}, {0, 5, nan}, {nan, 5, 1}};
    for (const Building& badBuilding : invalid) {
        try {
            getSkyline({badBuilding});
            errors.push_back(arrayToString(badBuilding));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    std::string accepted = "[";
    for (size_t i = 0; i < errors.size(); i++) {
        accepted += (i > 0 ? ", " : "") + errors[i];
    }
    accepted += "]";
    check(number, errors.empty(), "empty or inverted spans and non-positive (or NaN) heights raise "
                                  "IllegalArgumentException | Accepted: " + accepted);

    number++;
    const std::vector<Building> original = b({0, 15, 3, 4, 11, 5});
    const std::vector<Building> snapshot = {original[0], original[1]};
    getSkyline(original);
    check(number, original == snapshot, "the input array is not modified");

    number++;
    Random rng(108);
    int bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::vector<Building> data(static_cast<size_t>(rng.nextInt(9)));
        for (Building& building : data) {
            const int32_t left = rng.nextInt(13);
            const int32_t width = 1 + rng.nextInt(8);
            const int32_t height = 1 + rng.nextInt(6);
            building = {static_cast<double>(left), static_cast<double>(left + width), static_cast<double>(height)};
        }
        if (getSkyline(data) != getSkylineByColumns(data)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random city blocks match the column-by-column oracle | Mismatches: {}", bad));

    number++;
    std::vector<Building> big(20000);
    for (size_t i = 0; i < big.size(); i++) {
        const int32_t x = static_cast<int32_t>(i);
        big[i] = {static_cast<double>(x), static_cast<double>(x + 5), static_cast<double>((x * 7919) % 100 + 1)};
    }
    result = getSkyline(big);
    bool ok = result.back()[1] == 0;
    for (size_t i = 0; i + 1 < result.size(); i++) {
        ok = ok && result[i][1] != result[i + 1][1] && result[i][0] < result[i + 1][0];
    }
    check(number, ok, "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at "
                      "ground level");

    return failures > 0 ? 1 : 0;
}
