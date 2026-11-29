/*
 * This problem was asked by Airbnb.
 *
 * You are given an array X of floating-point numbers x1, x2, ... xn. These can
 * be rounded up or down to create a corresponding array Y of integers y1, y2,
 * ... yn.
 *
 * Write an algorithm that finds an appropriate Y array with the following
 * properties:
 *
 * The rounded sums of both arrays should be equal.
 * The absolute pairwise difference between elements is minimized. In other
 * words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
 * For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
 * do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
 * |2.3 - 2| + |4.4 - 5| = 1
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

// Java's BigInteger/BigDecimal are replaced by signed __int128 (the in-file Fraction below). Every operation
// is overflow-checked (std::overflow_error), so nothing silently wraps. The Java test never gets near the
// limit: the largest values are the 50000 test doubles (about 2^54 denominators, sums below 2^73), and
// Fraction::plus works over the least common denominator, so intermediates stay far below 2^127.
using Int128 = __int128;

static Int128 checkedAdd(Int128 a, Int128 b) {
    Int128 r = 0;
    if (__builtin_add_overflow(a, b, &r)) {
        throw std::overflow_error("Fraction arithmetic overflow");
    }
    return r;
}

static Int128 checkedSub(Int128 a, Int128 b) {
    Int128 r = 0;
    if (__builtin_sub_overflow(a, b, &r)) {
        throw std::overflow_error("Fraction arithmetic overflow");
    }
    return r;
}

static Int128 checkedMul(Int128 a, Int128 b) {
    Int128 r = 0;
    if (__builtin_mul_overflow(a, b, &r)) {
        throw std::overflow_error("Fraction arithmetic overflow");
    }
    return r;
}

static Int128 gcdOf(Int128 a, Int128 b) {
    if (a < 0) {
        a = -a;
    }
    if (b < 0) {
        b = -b;
    }
    while (b != 0) {
        const Int128 t = a % b;
        a = b;
        b = t;
    }
    return a;
}

// Java's BigInteger.longValueExact / intValueExact.
static int64_t toInt64Exact(Int128 value) {
    if (value < INT64_MIN || value > INT64_MAX) {
        throw std::overflow_error("BigInteger out of long range");
    }
    return static_cast<int64_t>(value);
}

static int32_t toInt32Exact(Int128 value) {
    if (value < INT32_MIN || value > INT32_MAX) {
        throw std::overflow_error("BigInteger out of int range");
    }
    return static_cast<int32_t>(value);
}

static std::string int128ToString(Int128 value) {
    if (value == 0) {
        return "0";
    }
    const bool negative = value < 0;
    unsigned __int128 magnitude = negative ? static_cast<unsigned __int128>(0) - static_cast<unsigned __int128>(value)
                                           : static_cast<unsigned __int128>(value);
    std::string digits;
    while (magnitude != 0) {
        digits += static_cast<char>('0' + static_cast<int>(magnitude % 10));
        magnitude /= 10;
    }
    if (negative) {
        digits += '-';
    }
    return std::string(digits.rbegin(), digits.rend());
}

/**
 * Exact rational number (Int128 numerator / positive denominator, always in lowest terms). It plays the
 * role of Python's {@code fractions.Fraction}: all arithmetic in this file is exact, so binary floating
 * point never causes rounding surprises. A double is converted exactly (it is a dyadic rational, so this
 * equals the exact decimal expansion Java's {@code new BigDecimal(double)} gives), and test fixtures such
 * as 1/3 can be built directly with {@link #of(int64_t, int64_t)}.
 */
class Fraction {
public:
    static const Fraction ZERO;
    static const Fraction HALF;

    /** Builds numerator / denominator; a zero denominator throws std::domain_error (ArithmeticException). */
    static Fraction of(int64_t numerator, int64_t denominator) {
        if (denominator == 0) {
            throw std::domain_error("zero denominator");
        }
        return Fraction(static_cast<Int128>(numerator), static_cast<Int128>(denominator));
    }

    /** Exact value of a double; NaN and infinities throw std::invalid_argument. */
    static Fraction of(double value) {
        if (std::isnan(value) || std::isinf(value)) {
            throw std::invalid_argument("values must be finite numbers");
        }
        if (value == 0.0) {
            return Fraction(0, 1);
        }
        int exponent = 0;
        const double fraction = std::frexp(value, &exponent);                      // value = fraction * 2^exponent
        int64_t mantissa = static_cast<int64_t>(std::ldexp(fraction, 53));         // exact 53-bit integer
        int scale = exponent - 53;                                                 // value = mantissa * 2^scale
        while (scale < 0 && mantissa % 2 == 0) {
            mantissa /= 2;
            scale++;
        }
        if (scale >= 0) {
            if (scale > 70) {
                throw std::overflow_error("double too large for Fraction");
            }
            return Fraction(checkedMul(static_cast<Int128>(mantissa), static_cast<Int128>(1) << scale), 1);
        }
        if (-scale > 125) {
            throw std::overflow_error("double too small for Fraction");
        }
        return Fraction(static_cast<Int128>(mantissa), static_cast<Int128>(1) << (-scale));
    }

    Fraction plus(const Fraction& other) const {
        const Int128 g = gcdOf(den_, other.den_);
        const Int128 thisScale = den_ / g;
        const Int128 otherScale = other.den_ / g;
        return Fraction(checkedAdd(checkedMul(num_, otherScale), checkedMul(other.num_, thisScale)),
                        checkedMul(den_, otherScale));
    }

    Fraction minus(const Fraction& other) const {
        const Int128 g = gcdOf(den_, other.den_);
        const Int128 thisScale = den_ / g;
        const Int128 otherScale = other.den_ / g;
        return Fraction(checkedSub(checkedMul(num_, otherScale), checkedMul(other.num_, thisScale)),
                        checkedMul(den_, otherScale));
    }

    Fraction abs() const {
        return Fraction(num_ < 0 ? -num_ : num_, den_);
    }

    bool isInteger() const {
        return den_ == 1;
    }

    /** Largest integer not greater than this value. */
    Int128 floor() const {
        Int128 quotient = num_ / den_;
        if (num_ % den_ < 0) {
            quotient -= 1;
        }
        return quotient;
    }

    /** Smallest integer not less than this value. */
    Int128 ceil() const {
        Int128 quotient = num_ / den_;
        if (num_ % den_ > 0) {
            quotient += 1;
        }
        return quotient;
    }

    int compareTo(const Fraction& other) const {
        const Int128 left = checkedMul(num_, other.den_);
        const Int128 right = checkedMul(other.num_, den_);
        return left < right ? -1 : (left > right ? 1 : 0);
    }

    bool operator==(const Fraction& other) const {
        return num_ == other.num_ && den_ == other.den_;
    }

    // Java divides with MathContext.DECIMAL128 (34 digits) before narrowing to double; a plain double division
    // is within an ulp of that, which is all the tests need.
    double doubleValue() const {
        return static_cast<double>(num_) / static_cast<double>(den_);
    }

    std::string toString() const {
        return isInteger() ? int128ToString(num_) : int128ToString(num_) + "/" + int128ToString(den_);
    }

private:
    Int128 num_;
    Int128 den_;

    Fraction(Int128 numerator, Int128 denominator) : num_(numerator), den_(denominator) {
        if (den_ < 0) {
            num_ = -num_;
            den_ = -den_;
        }
        const Int128 g = gcdOf(num_, den_);
        if (g != 0 && g != 1) {
            num_ /= g;
            den_ /= g;
        }
    }
};

const Fraction Fraction::ZERO = Fraction(0, 1);
const Fraction Fraction::HALF = Fraction(1, 2);

static std::vector<Fraction> toFractions(const std::vector<double>& values) {
    std::vector<Fraction> result;
    result.reserve(values.size());
    for (const double value : values) {
        result.push_back(Fraction::of(value));
    }
    return result;
}

/**
 * Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
 * rounding up (the usual rounding; {@code Math.rint} would send halves to the even neighbour).
 * <ol>
 * <li>Start with every element rounded DOWN: sum(floors) is at most the target.</li>
 * <li>The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
 * number of non-integers, because the fractional parts add to less than that count).</li>
 * <li>Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
 * which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
 * fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never lowers
 * the total error, so this is optimal.</li>
 * </ol>
 * All arithmetic is done with exact Fractions built from the exact value of each double, so there are no
 * rounding surprises from binary floating point. Ties between equal fractions are broken by position
 * (earlier first).
 *
 * <p>Returns the array Y of int64_t. The input must be finite numbers (std::invalid_argument otherwise)
 * small enough that their floors fit in an int64_t (std::overflow_error otherwise).
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(n)
 */
std::vector<int64_t> roundPreservingSum(const std::vector<Fraction>& exact);

std::vector<int64_t> roundPreservingSum(const std::vector<double>& values) {
    return roundPreservingSum(toFractions(values));
}

/** Same algorithm for values that are already exact fractions (e.g. 1/3, which no double can hold). */
std::vector<int64_t> roundPreservingSum(const std::vector<Fraction>& exact) {
    const size_t n = exact.size();
    std::vector<int64_t> floors(n);
    std::vector<Fraction> fractionalParts;
    fractionalParts.reserve(n);
    Fraction sum = Fraction::ZERO;
    Int128 floorSum = 0;
    for (size_t i = 0; i < n; i++) {
        const Int128 floor = exact[i].floor();
        floors[i] = toInt64Exact(floor);
        fractionalParts.push_back(exact[i].minus(Fraction::of(floors[i], 1)));
        sum = sum.plus(exact[i]);
        floorSum = checkedAdd(floorSum, floor);
    }
    const Int128 target = sum.plus(Fraction::HALF).floor();
    const int32_t extra = std::min(static_cast<int32_t>(n), toInt32Exact(checkedSub(target, floorSum)));

    std::vector<size_t> order(n);
    for (size_t i = 0; i < n; i++) {
        order[i] = i;
    }
    std::stable_sort(order.begin(), order.end(), [&](size_t a, size_t b) {
        const int byFraction = fractionalParts[b].compareTo(fractionalParts[a]);   // largest fractional part first
        return byFraction != 0 ? byFraction < 0 : a < b;                           // then earlier position first
    });

    std::vector<int64_t> result = floors;
    for (int32_t j = 0; j < extra; j++) {
        const size_t i = order[static_cast<size_t>(j)];
        if (!exact[i].isInteger()) {
            result[i]++;
        }
    }
    return result;
}

/** Sum of |x - y| over all positions, computed exactly. */
Fraction totalError(const std::vector<Fraction>& values, const std::vector<int64_t>& rounded) {
    Fraction total = Fraction::ZERO;
    for (size_t i = 0; i < values.size(); i++) {
        total = total.plus(values[i].minus(Fraction::of(rounded[i], 1)).abs());
    }
    return total;
}

Fraction totalError(const std::vector<double>& values, const std::vector<int64_t>& rounded) {
    return totalError(toFractions(values), rounded);
}

static Fraction fromInteger(Int128 value) {
    return Fraction::of(toInt64Exact(value), 1);
}

static std::optional<Fraction> bestFrom(const std::vector<Fraction>& values, size_t index, Int128 sumSoFar,
                                        const Fraction& errorSoFar, Int128 target) {
    if (index == values.size()) {
        if (sumSoFar == target) {
            return errorSoFar;
        }
        return std::nullopt;
    }
    const Fraction& x = values[index];
    const Int128 down = x.floor();
    const Int128 up = x.ceil();
    std::optional<Fraction> best = bestFrom(values, index + 1, checkedAdd(sumSoFar, down),
                                            errorSoFar.plus(x.minus(fromInteger(down)).abs()), target);
    const std::optional<Fraction> other = bestFrom(values, index + 1, checkedAdd(sumSoFar, up),
                                                   errorSoFar.plus(x.minus(fromInteger(up)).abs()), target);
    if (!best || (other && other->compareTo(*best) < 0)) {
        best = other;
    }
    return best;
}

/**
 * Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
 * rounded sum, and return the smallest total error (std::nullopt, Java's null, if no choice reaches it).
 */
std::optional<Fraction> bestByBruteForce(const std::vector<Fraction>& values) {
    Fraction sum = Fraction::ZERO;
    for (const Fraction& v : values) {
        sum = sum.plus(v);
    }
    const Int128 target = sum.plus(Fraction::HALF).floor();
    return bestFrom(values, 0, 0, Fraction::ZERO, target);
}

std::optional<Fraction> bestByBruteForce(const std::vector<double>& values) {
    return bestByBruteForce(toFractions(values));
}

// --- Test Suite ---

// Java's java.util.Random: the exact 48-bit LCG, so the seeded stream matches the Java test's.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Java's Arrays.toString: [1, 2, 3] (and [] for an empty array).
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<double> prompt = {1.3, 2.3, 4.4};
    const std::vector<int64_t> promptResult = roundPreservingSum(prompt);
    const double promptError = totalError(prompt, promptResult).doubleValue();
    check(1, promptResult == std::vector<int64_t>{1, 2, 5} && std::abs(promptError - 1.2) < 1e-9,
          std::format("prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: {}, error {:.4f}",
                      fmt(promptResult), promptError));

    const std::vector<std::vector<double>> inputs = {
        {},
        {2.0, 3.0},
        {0.5, 0.5},                 // sum 1: one of the two halves goes up (earlier first)
        {1.4, 1.4},                 // sum 2.8 rounds to 3, so one element goes up
        {-1.5, -1.5},
        {0.2, 0.2, 0.2},
        {0.6, 0.6, 0.6},
        {2.5},
    };
    const std::vector<std::vector<int64_t>> expecteds = {
        {}, {2, 3}, {1, 0}, {2, 1}, {-1, -2}, {1, 0, 0}, {1, 1, 0}, {3},
    };
    int number = 1;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const std::vector<int64_t> result = roundPreservingSum(inputs[i]);
        check(number, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    // The Python test draws exact fractions such as 7/3; no double holds those, so the Fraction overloads are used.
    number++;
    JavaRandom rng(159);
    const std::vector<int32_t> denominators = {1, 2, 3, 4, 10};
    int bad = 0;
    int nontrivial = 0;
    for (int round = 0; round < 1500; round++) {
        const int32_t count = rng.nextInt(9);
        std::vector<Fraction> values;
        for (int32_t i = 0; i < count; i++) {
            // Java evaluates arguments left to right; C++ does not, so sequence the two draws explicitly.
            const int32_t numerator = rng.nextInt(121) - 60;
            const int32_t denominator = denominators[static_cast<size_t>(
                rng.nextInt(static_cast<int32_t>(denominators.size())))];
            values.push_back(Fraction::of(numerator, denominator));
        }
        const std::vector<int64_t> result = roundPreservingSum(values);
        Fraction sum = Fraction::ZERO;
        for (const Fraction& v : values) {
            sum = sum.plus(v);
        }
        const Int128 target = sum.plus(Fraction::HALF).floor();
        int64_t resultSum = 0;
        bool differsFromFloors = false;
        bool withinFloorOrCeil = true;
        for (size_t i = 0; i < values.size(); i++) {
            resultSum += result[i];
            differsFromFloors = differsFromFloors || result[i] != toInt64Exact(values[i].floor());
            withinFloorOrCeil = withinFloorOrCeil && (result[i] == toInt64Exact(values[i].floor()) ||
                                                      result[i] == toInt64Exact(values[i].ceil()));
        }
        if (differsFromFloors) {
            nontrivial++;
        }
        const std::optional<Fraction> expectedError =
            values.empty() ? std::optional<Fraction>(Fraction::ZERO) : bestByBruteForce(values);
        if (static_cast<Int128>(resultSum) != target || !expectedError || !(totalError(values, result) == *expectedError) ||
            !withinFloorOrCeil) {
            bad++;
        }
    }
    const bool ok = bad == 0 && nontrivial > 300;
    check(number, ok,
          std::format("1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element "
                      "goes to its floor or ceiling, and the total error equals the exhaustive minimum ({} needed "
                      "round-ups) | Bad: {}",
                      nontrivial, bad));

    number++;
    std::vector<double> big(50000);
    for (size_t i = 0; i < big.size(); i++) {
        big[i] = std::fmod(0.37 * static_cast<double>(i), 1.0) + static_cast<double>(i % 7);
    }
    const std::vector<int64_t> rounded = roundPreservingSum(big);
    Fraction exactSum = Fraction::ZERO;
    for (const double v : big) {
        exactSum = exactSum.plus(Fraction::of(v));
    }
    int64_t roundedSum = 0;
    for (const int64_t y : rounded) {
        roundedSum += y;
    }
    check(number, static_cast<Int128>(roundedSum) == exactSum.plus(Fraction::HALF).floor(),
          "50000 floats: the rounded sum is preserved");

    return failures > 0 ? 1 : 0;
}
