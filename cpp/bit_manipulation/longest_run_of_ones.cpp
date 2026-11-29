/*
 * This problem was asked by Stripe.
 *
 * Given an integer n, return the length of the longest consecutive run of
 * 1s in its binary representation.
 *
 * For example, given 156, you should return 3
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Minimal in-file stand-in for java.math.BigInteger: sign + magnitude in base 2^32 (little endian limbs).
 * Only what this file needs is provided, and arithmetic (and, shiftLeft, subtract) is defined for
 * non-negative values only (negative values exist solely so the negative-input tests can build -1).
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt of(int64_t value) {
        BigInt result;
        result.negative = value < 0;
        uint64_t magnitude = value < 0 ? (0 - static_cast<uint64_t>(value)) : static_cast<uint64_t>(value);
        while (magnitude != 0) {
            result.limbs.push_back(static_cast<uint32_t>(magnitude));
            magnitude >>= 32;
        }
        return result;
    }

    int signum() const {
        return limbs.empty() ? 0 : (negative ? -1 : 1);
    }

    int32_t bitLength() const {
        requireNonNegative();
        if (limbs.empty()) {
            return 0;
        }
        return static_cast<int32_t>(limbs.size() * 32 - static_cast<size_t>(std::countl_zero(limbs.back())));
    }

    bool testBit(int32_t n) const {
        requireNonNegative();
        size_t index = static_cast<size_t>(n) / 32;
        return index < limbs.size() && ((limbs[index] >> (static_cast<unsigned>(n) % 32)) & 1U) != 0;
    }

    BigInt shiftLeft(int32_t n) const {
        requireNonNegative();
        BigInt result;
        if (limbs.empty()) {
            return result;
        }
        result.limbs.assign(static_cast<size_t>(n) / 32, 0U);
        unsigned bits = static_cast<unsigned>(n) % 32;
        uint32_t carry = 0;
        for (uint32_t limb : limbs) {
            result.limbs.push_back(bits != 0 ? ((limb << bits) | carry) : limb);
            carry = bits != 0 ? (limb >> (32 - bits)) : 0U;
        }
        if (carry != 0) {
            result.limbs.push_back(carry);
        }
        return result;
    }

    BigInt bitAnd(const BigInt& other) const {
        requireNonNegative();
        other.requireNonNegative();
        BigInt result;
        size_t common = std::min(limbs.size(), other.limbs.size());
        for (size_t i = 0; i < common; ++i) {
            result.limbs.push_back(limbs[i] & other.limbs[i]);
        }
        result.trim();
        return result;
    }

    /** this - other, requires this >= other >= 0. */
    BigInt subtract(const BigInt& other) const {
        requireNonNegative();
        other.requireNonNegative();
        BigInt result;
        int64_t borrow = 0;
        for (size_t i = 0; i < limbs.size(); ++i) {
            int64_t diff = static_cast<int64_t>(limbs[i]) - borrow
                    - (i < other.limbs.size() ? static_cast<int64_t>(other.limbs[i]) : 0);
            borrow = diff < 0 ? 1 : 0;
            if (diff < 0) {
                diff += static_cast<int64_t>(1) << 32;
            }
            result.limbs.push_back(static_cast<uint32_t>(diff));
        }
        if (borrow != 0 || other.limbs.size() > limbs.size()) {
            throw std::logic_error("subtract requires this >= other");
        }
        result.trim();
        return result;
    }

private:
    bool negative = false;
    std::vector<uint32_t> limbs;   // no trailing zero limbs; empty means 0

    void trim() {
        while (!limbs.empty() && limbs.back() == 0) {
            limbs.pop_back();
        }
    }

    void requireNonNegative() const {
        if (negative) {
            throw std::logic_error("BigInt operation supports non-negative values only");
        }
    }
};

/**
 * 156 is 10011100 in binary. The trick: `n & (n << 1)` shortens every run of 1s by one, because each 1
 * survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
 * many rounds as the longest run is long, with no per-bit scanning.
 *
 * Supports every non-negative int64_t. A negative n throws std::invalid_argument (Python integers
 * have no fixed width, so a negative number's binary form is infinite; two's complement form would
 * give a different, width-dependent answer). Use the BigInt overload for larger values.
 *
 * Time Complexity: O(L) for a longest run of length L, at most O(log n)
 * Space Complexity: O(1)
 */
static int32_t longestRunOfOnes(int64_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }

    // Shift on the unsigned type: n << 1 may reach bit 63 (never lost, but signed shifts would be needless risk).
    uint64_t bits = static_cast<uint64_t>(n);
    int32_t rounds = 0;
    while (bits != 0) {
        bits &= bits << 1;
        ++rounds;
    }
    return rounds;
}

/** The same algorithm for arbitrarily large non-negative integers. */
static int32_t longestRunOfOnes(const BigInt& value) {
    if (value.signum() < 0) {
        throw std::invalid_argument("n must be non-negative");
    }

    BigInt n = value;
    int32_t rounds = 0;
    while (n.signum() != 0) {
        n = n.bitAnd(n.shiftLeft(1));
        ++rounds;
    }
    return rounds;
}

/** Independent oracle: walk the bits, tracking the current and best run (n must be non-negative). */
static int32_t longestRunOfOnesByScanning(int64_t value) {
    uint64_t n = static_cast<uint64_t>(value);
    int32_t best = 0;
    int32_t current = 0;
    while (n != 0) {
        if ((n & 1) != 0) {
            ++current;
            best = std::max(best, current);
        } else {
            current = 0;
        }
        n >>= 1;
    }
    return best;
}

/** Independent oracle for BigInt values (n must be non-negative). */
static int32_t longestRunOfOnesByScanning(const BigInt& n) {
    int32_t best = 0;
    int32_t current = 0;
    for (int32_t bit = 0; bit < n.bitLength(); ++bit) {
        if (n.testBit(bit)) {
            ++current;
            best = std::max(best, current);
        } else {
            current = 0;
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

/** Java's List.toString form for a list of longs: [a, b, c]. */
static std::string fmt(const std::vector<int64_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        out += (i > 0 ? ", " : "") + std::to_string(values[i]);
    }
    return out + "]";
}

/** Java's bad.subList(0, Math.min(k, bad.size())). */
static std::vector<int64_t> firstOf(const std::vector<int64_t>& values, size_t k) {
    return std::vector<int64_t>(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(std::min(k, values.size())));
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

int main() {
    struct Case {
        int64_t n;
        int32_t expected;
    };
    const std::vector<Case> testCases = {
        {156, 3},          // 10011100
        {0, 0},
        {1, 1},
        {2, 1},            // 10
        {7, 3},
        {8, 1},
        {255, 8},
        {256, 1},
        {0b1011101111LL, 4},
        {0b110111011111LL, 5},
    };

    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        int64_t n = testCase.n;
        int32_t result = longestRunOfOnes(n);
        check(number, result == testCase.expected && longestRunOfOnes(BigInt::of(n)) == result,
              std::format("n={} ({:b}) | Expected: {}, Got: {}", n, n, testCase.expected, result));
    }

    ++number;
    BigInt hundredOnes = BigInt::of(1).shiftLeft(100).subtract(BigInt::of(1));   // one hundred 1s
    int32_t hundredResult = longestRunOfOnes(hundredOnes);
    check(number, hundredResult == 100 && longestRunOfOnesByScanning(hundredOnes) == 100,
          std::format("n=2^100-1 (one hundred 1s, BigInt overload) | Expected: 100, Got: {}", hundredResult));

    ++number;
    std::vector<int64_t> bad;
    for (int64_t n = 0; n < 50000; ++n) {
        if (longestRunOfOnes(n) != longestRunOfOnesByScanning(n)
                || longestRunOfOnes(BigInt::of(n)) != longestRunOfOnesByScanning(BigInt::of(n))) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(), std::format("0..49999 match the bit-scanning oracle | Bad: {}", fmt(firstOf(bad, 3))));

    ++number;
    bool threw = throwsAs<std::invalid_argument>([] { longestRunOfOnes(static_cast<int64_t>(-1)); });
    bool threwBig = throwsAs<std::invalid_argument>([] { longestRunOfOnes(BigInt::of(-1)); });
    check(number, threw && threwBig, "negative input raises IllegalArgumentException");

    // Java-specific: the full 63-bit range of long, where a naive left shift could lose the top bit.
    ++number;
    constexpr int64_t longMax = INT64_MAX;
    check(number, longestRunOfOnes(longMax) == 63 && longestRunOfOnes(static_cast<int64_t>(1) << 62) == 1
                && longestRunOfOnes(longMax - (static_cast<int64_t>(1) << 31)) == 31,
          "Long.MAX_VALUE has a run of 63; a hole at bit 31 leaves 31");

    return failures > 0 ? 1 : 0;
}
