/*
 * This problem was asked by Nvidia.
 *
 * You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
 * representing a polygon. You can assume these points are given in order;
 * that is, you can construct the polygon by connecting point 1 to point 2,
 * point 2 to point 3, and so on, finally looping around to connect point N
 * to point 1.
 *
 * Determine if a new point p lies inside this polygon. (If p is on the
 * boundary of the polygon, you should return False)
 *
 * (In C++ a point is a std::array<double, 2> {x, y} and a polygon is a std::vector of such points; "False" is false.)
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <numbers>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

using Point = std::array<double, 2>;
using Polygon = std::vector<Point>;

// Exact arithmetic without BigDecimal. Every finite double is mantissa * 2^exponent, so a small signed
// big integer (base 2^32, in-file, only add / subtract / multiply / shift / sign) plus a binary exponent
// reproduces what Java's new BigDecimal(double) gives: exact differences, products and comparisons.
class BigInt {
public:
    BigInt() = default;

    static BigInt fromU64(uint64_t value, bool negative) {
        BigInt result;
        while (value != 0) {
            result.mag_.push_back(static_cast<uint32_t>(value & 0xffffffffULL));
            value >>= 32;
        }
        result.neg_ = negative && !result.mag_.empty();
        return result;
    }

    int signum() const {
        return mag_.empty() ? 0 : (neg_ ? -1 : 1);
    }

    BigInt negated() const {
        BigInt result = *this;
        result.neg_ = !neg_ && !mag_.empty();
        return result;
    }

    BigInt shiftedLeft(uint32_t bits) const {
        if (mag_.empty()) {
            return *this;
        }
        const size_t words = bits / 32;
        const uint32_t rem = bits % 32;
        BigInt result;
        result.neg_ = neg_;
        result.mag_.assign(words, 0);
        uint32_t carry = 0;
        for (uint32_t limb : mag_) {
            if (rem == 0) {
                result.mag_.push_back(limb);
            } else {
                result.mag_.push_back(static_cast<uint32_t>((limb << rem) | carry));
                carry = limb >> (32 - rem);
            }
        }
        if (carry != 0) {
            result.mag_.push_back(carry);
        }
        return result;
    }

    friend BigInt operator+(const BigInt& a, const BigInt& b) {
        BigInt result;
        if (a.neg_ == b.neg_) {
            result.mag_ = addMag(a.mag_, b.mag_);
            result.neg_ = a.neg_;
        } else {
            const int c = cmpMag(a.mag_, b.mag_);
            if (c == 0) {
                return result;
            }
            if (c > 0) {
                result.mag_ = subMag(a.mag_, b.mag_);
                result.neg_ = a.neg_;
            } else {
                result.mag_ = subMag(b.mag_, a.mag_);
                result.neg_ = b.neg_;
            }
        }
        result.neg_ = result.neg_ && !result.mag_.empty();
        return result;
    }

    friend BigInt operator-(const BigInt& a, const BigInt& b) {
        return a + b.negated();
    }

    friend BigInt operator*(const BigInt& a, const BigInt& b) {
        BigInt result;
        if (a.mag_.empty() || b.mag_.empty()) {
            return result;
        }
        result.mag_.assign(a.mag_.size() + b.mag_.size(), 0);
        for (size_t i = 0; i < a.mag_.size(); i++) {
            uint64_t carry = 0;
            for (size_t j = 0; j < b.mag_.size(); j++) {
                const uint64_t cur = result.mag_[i + j] + static_cast<uint64_t>(a.mag_[i]) * b.mag_[j] + carry;
                result.mag_[i + j] = static_cast<uint32_t>(cur & 0xffffffffULL);
                carry = cur >> 32;
            }
            result.mag_[i + b.mag_.size()] = static_cast<uint32_t>(carry);
        }
        trim(result.mag_);
        result.neg_ = a.neg_ != b.neg_;
        return result;
    }

private:
    static void trim(std::vector<uint32_t>& mag) {
        while (!mag.empty() && mag.back() == 0) {
            mag.pop_back();
        }
    }

    static int cmpMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        if (a.size() != b.size()) {
            return a.size() < b.size() ? -1 : 1;
        }
        for (size_t i = a.size(); i-- > 0;) {
            if (a[i] != b[i]) {
                return a[i] < b[i] ? -1 : 1;
            }
        }
        return 0;
    }

    static std::vector<uint32_t> addMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        std::vector<uint32_t> result;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(a.size(), b.size()); i++) {
            const uint64_t sum = carry + (i < a.size() ? a[i] : 0U) + (i < b.size() ? b[i] : 0U);
            result.push_back(static_cast<uint32_t>(sum & 0xffffffffULL));
            carry = sum >> 32;
        }
        if (carry != 0) {
            result.push_back(static_cast<uint32_t>(carry));
        }
        return result;
    }

    // Requires |a| >= |b|.
    static std::vector<uint32_t> subMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        std::vector<uint32_t> result;
        int64_t borrow = 0;
        for (size_t i = 0; i < a.size(); i++) {
            int64_t diff = static_cast<int64_t>(a[i]) - (i < b.size() ? static_cast<int64_t>(b[i]) : 0) - borrow;
            borrow = diff < 0 ? 1 : 0;
            if (diff < 0) {
                diff += static_cast<int64_t>(1) << 32;
            }
            result.push_back(static_cast<uint32_t>(diff));
        }
        trim(result);
        return result;
    }

    bool neg_ = false;
    std::vector<uint32_t> mag_;    // little-endian limbs, no trailing zero limbs
};

// value = mantissa * 2^exponent, exactly (a stand-in for BigDecimal over doubles).
struct Exact {
    BigInt mantissa;
    int32_t exponent = 0;
};

static Exact operator-(const Exact& a, const Exact& b) {
    const int32_t e = std::min(a.exponent, b.exponent);
    return Exact{a.mantissa.shiftedLeft(static_cast<uint32_t>(a.exponent - e))
                     - b.mantissa.shiftedLeft(static_cast<uint32_t>(b.exponent - e)),
                 e};
}

static Exact operator*(const Exact& a, const Exact& b) {
    return Exact{a.mantissa * b.mantissa, a.exponent + b.exponent};
}

static int compare(const Exact& a, const Exact& b) {
    return (a - b).mantissa.signum();
}

static int signum(const Exact& a) {
    return a.mantissa.signum();
}

using ExactPoint = std::array<Exact, 2>;

static Exact exact(double value) {
    if (std::isnan(value) || std::isinf(value)) {
        throw std::invalid_argument("coordinates must be finite numbers");
    }
    const uint64_t bits = std::bit_cast<uint64_t>(value);
    const bool negative = (bits >> 63) != 0;
    const int32_t biased = static_cast<int32_t>((bits >> 52) & 0x7ff);
    uint64_t mantissa = bits & ((1ULL << 52) - 1);
    int32_t exponent = -1074;
    if (biased != 0) {
        mantissa |= 1ULL << 52;
        exponent = biased - 1075;
    }
    if (mantissa == 0) {
        return Exact{};
    }
    const int tz = std::countr_zero(mantissa);          // normalise to an odd mantissa to keep numbers small
    return Exact{BigInt::fromU64(mantissa >> tz, negative), exponent + tz};
}

static ExactPoint exact(const Point& point) {
    return {exact(point[0]), exact(point[1])};
}

static std::vector<ExactPoint> exact(const Polygon& points) {
    std::vector<ExactPoint> result;
    for (const Point& point : points) {
        result.push_back(exact(point));
    }
    return result;
}

static const Exact& minOf(const Exact& a, const Exact& b) {
    return compare(a, b) <= 0 ? a : b;
}

static const Exact& maxOf(const Exact& a, const Exact& b) {
    return compare(a, b) >= 0 ? a : b;
}

static bool onSegment(const ExactPoint& a, const ExactPoint& b, const ExactPoint& p) {
    const Exact cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (signum(cross) != 0) {
        return false;                                // not on the line through a and b
    }
    return compare(minOf(a[0], b[0]), p[0]) <= 0 && compare(p[0], maxOf(a[0], b[0])) <= 0
           && compare(minOf(a[1], b[1]), p[1]) <= 0 && compare(p[1], maxOf(a[1], b[1])) <= 0;
}

/**
 * Ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it crosses; an odd count
 * means inside. Two details make it robust:
 * <ul>
 * <li>Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
 * ((a.y > p.y) != (b.y > p.y)). A vertex lying exactly on the ray is then counted once or twice
 * consistently, and horizontal edges are never counted.</li>
 * <li>Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
 * no division. Python used exact ints/Fractions; here every double is converted exactly (mantissa * 2^exponent
 * with an in-file big integer, the C++ stand-in for Java's BigDecimal(double)) and all products and
 * differences are exact, so the answers are exact for any finite double coordinates (no rounding in the
 * cross product).</li>
 * </ul>
 * The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
 * boundary).
 *
 * <p>The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
 * (std::invalid_argument otherwise, as is any non-finite coordinate). A point is always exactly two
 * coordinates here (std::array), so Java's "exactly two coordinates" check is enforced by the type.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
 */
bool pointStrictlyInside(const Polygon& polygon, const Point& p) {
    if (polygon.size() < 3) {
        throw std::invalid_argument("a polygon needs at least 3 points");
    }
    const std::vector<ExactPoint> poly = exact(polygon);
    const ExactPoint pt = exact(p);
    const size_t n = poly.size();

    for (size_t i = 0; i < n; i++) {
        if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
            return false;
        }
    }

    bool inside = false;
    for (size_t i = 0; i < n; i++) {
        const ExactPoint& a = poly[i];
        const ExactPoint& b = poly[(i + 1) % n];
        const bool aAbove = compare(a[1], pt[1]) > 0;
        const bool bAbove = compare(b[1], pt[1]) > 0;
        if (aAbove != bAbove) {
            const Exact cross = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
            const bool crossPositive = signum(cross) > 0;
            const bool goesUp = compare(b[1], a[1]) > 0;
            if (crossPositive == goesUp) {          // the crossing lies to the right of p
                inside = !inside;
            }
        }
    }
    return inside;
}

/**
 * Independent oracle: the winding number (Sunday's version). Walk the edges and add +1 for each upward edge
 * with p on its left, -1 for each downward edge with p on its right; a non-zero total is inside. Boundary
 * points are screened out the same way as above.
 */
bool windingNumberInside(const Polygon& polygon, const Point& p) {
    const std::vector<ExactPoint> poly = exact(polygon);
    const ExactPoint pt = exact(p);
    const size_t n = poly.size();
    for (size_t i = 0; i < n; i++) {
        if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
            return false;
        }
    }
    int winding = 0;
    for (size_t i = 0; i < n; i++) {
        const ExactPoint& a = poly[i];
        const ExactPoint& b = poly[(i + 1) % n];
        const Exact side = (b[0] - a[0]) * (pt[1] - a[1]) - (pt[0] - a[0]) * (b[1] - a[1]);
        if (compare(a[1], pt[1]) <= 0 && compare(pt[1], b[1]) < 0 && signum(side) > 0) {
            winding++;
        } else if (compare(b[1], pt[1]) <= 0 && compare(pt[1], a[1]) < 0 && signum(side) < 0) {
            winding--;
        }
    }
    return winding != 0;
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

    // ((long) next(26) << 27) + next(27)) * 2^-53
    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        const int64_t low = next(27);
        return static_cast<double>(high + low) * 0x1.0p-53;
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

// Java's Double.toString for the values printed here ("2.0", "-1.0", "0.5").
static std::string jd(double value) {
    if (std::isfinite(value) && value == std::floor(value) && std::fabs(value) < 1e7) {
        return std::format("{:.1f}", value);
    }
    return std::format("{}", value);
}

// Java's Math.round (floor(x + 0.5), computed exactly), returned as a double.
static double javaRound(double x) {
    const double r = std::floor(x);
    return (x - r >= 0.5 ? r + 1 : r) + 0.0;
}

int main() {
    const Polygon square = {{0, 0}, {4, 0}, {4, 4}, {0, 4}};
    // A concave "L": the notch is the square from (2, 2) to (4, 4).
    const Polygon lShape = {{0, 0}, {4, 0}, {4, 2}, {2, 2}, {2, 4}, {0, 4}};
    const Polygon reversedSquare = {{0, 4}, {4, 4}, {4, 0}, {0, 0}};
    const Polygon triangle = {{0, 0}, {6, 0}, {3, 6}};
    const Polygon unitSquare = {{0, 0}, {1, 0}, {1, 1}, {0, 1}};

    const std::vector<std::string> names = {
        "square: centre", "square: outside", "square: on an edge", "square: on the left edge", "square: on a vertex",
        "square: just inside a corner", "square: level with the top edge but outside",
        "square: below the polygon, ray misses",
        "L-shape: inside the vertical arm", "L-shape: inside the horizontal arm", "L-shape: in the notch, outside",
        "L-shape: ray runs along the notch's horizontal edge", "L-shape: on the inner corner",
        "L-shape: ray passes through vertices, outside to the left", "clockwise square: centre", "triangle: inside",
        "triangle: outside, same height as the apex", "rational coordinates",
    };
    const std::vector<const Polygon*> polygons = {
        &square, &square, &square, &square, &square, &square, &square, &square,
        &lShape, &lShape, &lShape, &lShape, &lShape, &lShape, &reversedSquare, &triangle, &triangle, &unitSquare,
    };
    const std::vector<Point> points = {
        {2, 2}, {5, 2}, {4, 2}, {0, 3}, {0, 0}, {1, 1}, {6, 4}, {2, -1},
        {1, 3}, {3, 1}, {3, 3}, {1, 2}, {2, 2}, {-1, 2}, {2, 2}, {3, 2}, {7, 6}, {0.5, 0.5},
    };
    const std::vector<bool> expected = {
        true, false, false, false, false, true, false, false,
        true, true, false, true, false, false, true, true, false, true,
    };

    int number = 0;
    for (size_t i = 0; i < names.size(); i++) {
        number++;
        const bool result = pointStrictlyInside(*polygons[i], points[i]);
        check(number, result == expected[i],
              std::format("{} ({}, {}) | Expected: {}, Got: {}", names[i], jd(points[i][0]), jd(points[i][1]),
                          expected[i], result));
    }

    number++;
    bool threw = throwsAs<std::invalid_argument>([] { pointStrictlyInside({{0, 0}, {1, 1}}, {0, 0}); });
    check(number, threw, "fewer than 3 points raises IllegalArgumentException");

    number++;
    JavaRandom rng(55);
    int bad = 0;
    int insideSeen = 0;
    int outsideSeen = 0;
    for (int round = 0; round < 300; round++) {
        // A star-shaped (hence simple) polygon: points at increasing angles, random radii.
        const int32_t count = rng.nextInt(7) + 3;
        std::vector<double> angles(static_cast<size_t>(count));
        for (size_t i = 0; i < angles.size(); i++) {
            angles[i] = rng.nextDouble() * 2 * std::numbers::pi;
        }
        std::sort(angles.begin(), angles.end());
        Polygon polygon;
        std::set<std::pair<double, double>> distinct;
        for (size_t i = 0; i < angles.size(); i++) {
            const int32_t r = rng.nextInt(8) + 2;
            polygon.push_back(Point{javaRound(std::cos(angles[i]) * r), javaRound(std::sin(angles[i]) * r)});
            distinct.insert({polygon[i][0], polygon[i][1]});
        }
        if (distinct.size() < 3) {
            continue;
        }
        for (int j = 0; j < 20; j++) {
            const double px = rng.nextInt(21) - 10;
            const double py = rng.nextInt(21) - 10;
            const Point point = {px, py};
            const bool result = pointStrictlyInside(polygon, point);
            if (result) {
                insideSeen++;
            } else {
                outsideSeen++;
            }
            if (result != windingNumberInside(polygon, point)) {
                bad++;
            }
        }
    }
    const bool ok = bad == 0 && insideSeen > 100 && outsideSeen > 100;
    check(number, ok,
          std::format("random polygons: ray casting equals the winding-number oracle ({} inside, {} outside) | Bad: {}",
                      insideSeen, outsideSeen, bad));

    number++;
    const double big = 1e18;
    const Polygon huge = {{0, 0}, {big, 0}, {big, big}, {0, big}};
    bool hugeOk = pointStrictlyInside(huge, {big / 2, big / 2})
                  && !pointStrictlyInside(huge, {big, big / 2})
                  && !pointStrictlyInside(huge, {big + 128, big / 2});
    // A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
    const Polygon sliver = {{0, 0}, {big, 1}, {0, 1}};
    hugeOk = hugeOk && !pointStrictlyInside(sliver, {big / 2, 0.5}) && pointStrictlyInside(sliver, {1, 0.9});
    check(number, hugeOk, "very large coordinates are handled exactly");

    number++;
    threw = throwsAs<std::invalid_argument>([&] { pointStrictlyInside(square, {std::nan(""), 1}); });
    check(number, threw, "a NaN coordinate raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
