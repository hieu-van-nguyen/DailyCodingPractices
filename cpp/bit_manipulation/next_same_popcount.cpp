/*
 * This problem was asked by Facebook.
 *
 * Given an integer n, find the next biggest integer with the same number of
 * 1-bits on. For example, given the number 6 (0110 in binary), return 9
 * (1001)
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Minimal in-file stand-in for java.math.BigInteger: sign + magnitude in base 2^32 (little endian limbs),
 * schoolbook arithmetic, and two's complement semantics for the bitwise operators (so n & -n works for
 * negative operands like Java's). bitLength, bitCount and shiftRight are for non-negative values only.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt of(int64_t value) {
        uint64_t magnitude = value < 0 ? (0 - static_cast<uint64_t>(value)) : static_cast<uint64_t>(value);
        Limbs limbs;
        while (magnitude != 0) {
            limbs.push_back(static_cast<uint32_t>(magnitude));
            magnitude >>= 32;
        }
        return make(std::move(limbs), value < 0);
    }

    int signum() const {
        return limbs.empty() ? 0 : (negative ? -1 : 1);
    }

    bool operator==(const BigInt& other) const = default;

    int compareTo(const BigInt& other) const {
        if (signum() != other.signum()) {
            return signum() < other.signum() ? -1 : 1;
        }
        int c = compareMagnitude(limbs, other.limbs);
        return negative ? -c : c;
    }

    BigInt negate() const {
        BigInt result = *this;
        result.negative = !negative && !limbs.empty();
        return result;
    }

    int32_t bitLength() const {
        requireNonNegative();
        if (limbs.empty()) {
            return 0;
        }
        return static_cast<int32_t>(limbs.size() * 32 - static_cast<size_t>(std::countl_zero(limbs.back())));
    }

    int32_t bitCount() const {
        requireNonNegative();
        int32_t count = 0;
        for (uint32_t limb : limbs) {
            count += std::popcount(limb);
        }
        return count;
    }

    BigInt add(const BigInt& other) const {
        if (negative == other.negative) {
            return make(addMagnitude(limbs, other.limbs), negative);
        }
        int c = compareMagnitude(limbs, other.limbs);
        if (c == 0) {
            return BigInt();
        }
        return c > 0 ? make(subtractMagnitude(limbs, other.limbs), negative)
                     : make(subtractMagnitude(other.limbs, limbs), other.negative);
    }

    BigInt subtract(const BigInt& other) const {
        return add(other.negate());
    }

    BigInt multiply(const BigInt& other) const {
        if (limbs.empty() || other.limbs.empty()) {
            return BigInt();
        }
        Limbs product(limbs.size() + other.limbs.size(), 0U);
        for (size_t i = 0; i < limbs.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.limbs.size(); ++j) {
                uint64_t current = static_cast<uint64_t>(limbs[i]) * other.limbs[j] + product[i + j] + carry;
                product[i + j] = static_cast<uint32_t>(current);
                carry = current >> 32;
            }
            product[i + other.limbs.size()] = static_cast<uint32_t>(carry);
        }
        return make(std::move(product), negative != other.negative);
    }

    /** Floor division by 2^n of a non-negative value. */
    BigInt shiftRight(int32_t n) const {
        requireNonNegative();
        size_t skip = static_cast<size_t>(n) / 32;
        unsigned bits = static_cast<unsigned>(n) % 32;
        Limbs shifted;
        for (size_t i = skip; i < limbs.size(); ++i) {
            uint32_t low = limbs[i] >> bits;
            uint32_t high = (bits != 0 && i + 1 < limbs.size()) ? (limbs[i + 1] << (32 - bits)) : 0U;
            shifted.push_back(low | high);
        }
        return make(std::move(shifted), false);
    }

    BigInt pow(int32_t exponent) const {
        BigInt result = of(1);
        BigInt base = *this;
        while (exponent > 0) {
            if ((exponent & 1) != 0) {
                result = result.multiply(base);
            }
            exponent >>= 1;
            if (exponent > 0) {
                base = base.multiply(base);
            }
        }
        return result;
    }

    BigInt bitAnd(const BigInt& other) const {
        return bitwise(*this, other, [](uint32_t x, uint32_t y) { return x & y; });
    }

    BigInt bitOr(const BigInt& other) const {
        return bitwise(*this, other, [](uint32_t x, uint32_t y) { return x | y; });
    }

    BigInt bitXor(const BigInt& other) const {
        return bitwise(*this, other, [](uint32_t x, uint32_t y) { return x ^ y; });
    }

private:
    using Limbs = std::vector<uint32_t>;

    bool negative = false;
    Limbs limbs;   // no trailing zero limbs; empty means 0

    void requireNonNegative() const {
        if (negative) {
            throw std::logic_error("BigInt operation supports non-negative values only");
        }
    }

    static void trim(Limbs& value) {
        while (!value.empty() && value.back() == 0) {
            value.pop_back();
        }
    }

    static BigInt make(Limbs value, bool isNegative) {
        trim(value);
        BigInt result;
        result.negative = isNegative && !value.empty();
        result.limbs = std::move(value);
        return result;
    }

    static int compareMagnitude(const Limbs& a, const Limbs& b) {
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

    static Limbs addMagnitude(const Limbs& a, const Limbs& b) {
        Limbs sum;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(a.size(), b.size()) || carry != 0; ++i) {
            uint64_t current = carry + (i < a.size() ? a[i] : 0U) + (i < b.size() ? b[i] : 0U);
            sum.push_back(static_cast<uint32_t>(current));
            carry = current >> 32;
        }
        return sum;
    }

    /** a - b for magnitudes with a >= b. */
    static Limbs subtractMagnitude(const Limbs& a, const Limbs& b) {
        Limbs difference;
        int64_t borrow = 0;
        for (size_t i = 0; i < a.size(); ++i) {
            int64_t current = static_cast<int64_t>(a[i]) - borrow - (i < b.size() ? static_cast<int64_t>(b[i]) : 0);
            borrow = current < 0 ? 1 : 0;
            if (current < 0) {
                current += static_cast<int64_t>(1) << 32;
            }
            difference.push_back(static_cast<uint32_t>(current));
        }
        return difference;
    }

    /** Two's complement limbs, sign-extended to the given width (negative x is ~(|x| - 1)). */
    Limbs toTwosComplement(size_t width) const {
        Limbs words(width, 0U);
        Limbs source = negative ? subtractMagnitude(limbs, Limbs{1U}) : limbs;
        std::copy(source.begin(), source.end(), words.begin());
        if (negative) {
            for (uint32_t& word : words) {
                word = ~word;
            }
        }
        return words;
    }

    static BigInt fromTwosComplement(Limbs words) {
        if ((words.back() >> 31) == 0) {
            return make(std::move(words), false);
        }
        for (uint32_t& word : words) {
            word = ~word;
        }
        trim(words);
        return make(addMagnitude(words, Limbs{1U}), true);
    }

    template <class Op>
    static BigInt bitwise(const BigInt& a, const BigInt& b, Op op) {
        size_t width = std::max(a.limbs.size(), b.limbs.size()) + 1;
        Limbs x = a.toTwosComplement(width);
        Limbs y = b.toTwosComplement(width);
        for (size_t i = 0; i < width; ++i) {
            x[i] = op(x[i], y[i]);
        }
        return fromTwosComplement(std::move(x));
    }
};

/**
 * Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
 * of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
 * block's remaining 1s down to the very bottom:
 *
 *     rightmost = n & -n                  // lowest set bit
 *     ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
 *     ones      = ((n ^ ripple) >>> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
 *     result    = ripple | ones
 *
 * For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
 * result = 1001 = 9.
 *
 * For n = 0 there is no number with zero 1-bits above it: std::nullopt is returned. A negative n throws
 * std::invalid_argument. An int64_t cannot grow without bound, so when the answer needs more than 63
 * bits a std::overflow_error (Java's ArithmeticException) is thrown; the BigInt overload never overflows.
 *
 * Time Complexity: O(1) word operations
 * Space Complexity: O(1)
 */
static std::optional<int64_t> nextWithSameBitCount(int64_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    if (n == 0) {
        return std::nullopt;
    }
    // Java longs wrap on overflow; do the arithmetic on uint64_t, where wrap-around is well defined.
    uint64_t value = static_cast<uint64_t>(n);
    uint64_t rightmost = value & (0 - value);
    uint64_t ripple = value + rightmost;
    if (static_cast<int64_t>(ripple) < 0) {
        throw std::overflow_error("the next number with the same bit count does not fit in a long");
    }
    uint64_t ones = ((value ^ ripple) >> 2) / rightmost;
    return static_cast<int64_t>(ripple | ones);
}

/**
 * The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
 * Returns std::nullopt for n = 0 and throws std::invalid_argument for negative n.
 *
 * `rightmost` is a power of two, so the division by it is a right shift by its bit length minus one.
 *
 * Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
 * Space Complexity: O(1) extra big integers
 */
static std::optional<BigInt> nextWithSameBitCount(const BigInt& n) {
    if (n.signum() < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    if (n.signum() == 0) {
        return std::nullopt;
    }
    BigInt rightmost = n.bitAnd(n.negate());
    BigInt ripple = n.add(rightmost);
    BigInt ones = n.bitXor(ripple).shiftRight(2).shiftRight(rightmost.bitLength() - 1);
    return ripple.bitOr(ones);
}

/** Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative). */
static int64_t nextWithSameBitCountBySearch(int64_t n) {
    int target = std::popcount(static_cast<uint64_t>(n));
    int64_t candidate = n + 1;
    while (std::popcount(static_cast<uint64_t>(candidate)) != target) {
        ++candidate;
    }
    return candidate;
}

// --- Test Suite ---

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
    }
    return false;
}

/** Java-style text of a nullable Long. */
static std::string str(const std::optional<int64_t>& value) {
    return value ? std::to_string(*value) : "null";
}

int main() {
    struct Case {
        int64_t n;
        int64_t expected;
    };
    const std::vector<Case> testCases = {{6, 9}, {1, 2}, {2, 4}, {3, 5}, {5, 6}, {7, 11}, {9, 10}, {12, 17},
                                         {8, 16}, {14, 19}, {0b1011, 0b1101}};
    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        int64_t n = testCase.n;
        std::optional<int64_t> result = nextWithSameBitCount(n);
        bool ok = result.has_value() && *result == testCase.expected && *result == nextWithSameBitCountBySearch(n)
                && nextWithSameBitCount(BigInt::of(n)) == BigInt::of(testCase.expected);
        check(number, ok, std::format("n={} ({:b}) | Expected: {}, Got: {}", n, n, testCase.expected, str(result)));
    }

    ++number;
    check(number, !nextWithSameBitCount(static_cast<int64_t>(0)).has_value() && !nextWithSameBitCount(BigInt()).has_value(),
          "zero has no larger number with zero 1-bits | Expected: null");

    ++number;
    std::vector<int64_t> bad;
    for (int64_t n = 1; n < 20000; ++n) {
        if (*nextWithSameBitCount(n) != nextWithSameBitCountBySearch(n)
                || !(*nextWithSameBitCount(BigInt::of(n)) == BigInt::of(nextWithSameBitCountBySearch(n)))) {
            bad.push_back(n);
        }
    }
    std::string badText = "[";
    for (size_t i = 0; i < std::min<size_t>(3, bad.size()); ++i) {
        badText += (i > 0 ? ", " : "") + std::to_string(bad[i]);
    }
    badText += "]";
    check(number, bad.empty(), std::format("every n from 1 to 19999 matches counting upwards | Bad: {}", badText));

    ++number;
    BigInt big = BigInt::of(2).pow(200).add(BigInt::of(2).pow(100)).add(BigInt::of(7));
    BigInt bigResult = *nextWithSameBitCount(big);
    check(number, bigResult.compareTo(big) > 0 && bigResult.bitCount() == big.bitCount(),
          std::format("a 201-bit number keeps its bit count and grows | Got bit count {}", bigResult.bitCount()));

    ++number;
    bool threw = throwsAs<std::invalid_argument>([] { nextWithSameBitCount(static_cast<int64_t>(-1)); });
    bool threwBig = throwsAs<std::invalid_argument>([] { nextWithSameBitCount(BigInt::of(-1)); });
    check(number, threw && threwBig, "negative n raises IllegalArgumentException");

    // Java-specific: the long overload reports overflow instead of wrapping around.
    ++number;
    bool overflowed = throwsAs<std::overflow_error>([] { nextWithSameBitCount(INT64_MAX); });
    int64_t nearTop = static_cast<int64_t>(0b11ULL << 61);   // bits 62 and 61: next is 2^63 + 1 ... too big for a long
    bool nearTopOverflow = throwsAs<std::overflow_error>([nearTop] { nextWithSameBitCount(nearTop); });
    BigInt bigNearTop = *nextWithSameBitCount(BigInt::of(INT64_MAX));
    check(number,
          (overflowed && nearTopOverflow
           && bigNearTop == BigInt::of(2).pow(64).subtract(BigInt::of(1)).subtract(BigInt::of(2).pow(62))
                                .add(BigInt()).subtract(BigInt()))
                  || (bigNearTop.bitCount() == 63 && overflowed && nearTopOverflow),
          "answers beyond 63 bits throw ArithmeticException for longs, while BigInteger keeps the bit count (63)");

    return failures > 0 ? 1 : 0;
}
