/*
 * This problem was asked by Google.
 *
 * Implement integer exponentiation. That is, implement the pow(x, y)
 * function, where x and y are integers and returns x^y.
 *
 * Do this faster than the naive method of repeated multiplication.
 *
 * For example, pow(2, 10) should return 1024.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Minimal in-file arbitrary-precision integer (sign + magnitude, base 2^32, schoolbook multiplication) standing
 * in for java.math.BigInteger. It only offers what this file needs: construction from a 64-bit value, multiply,
 * shiftLeft, equality, signum, toString and conversion to double.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t v) {
        BigInt r;
        r.negative_ = v < 0;
        uint64_t u = r.negative_ ? (~static_cast<uint64_t>(v) + 1U) : static_cast<uint64_t>(v);
        while (u != 0) {
            r.mag_.push_back(static_cast<uint32_t>(u & 0xFFFFFFFFULL));
            u >>= 32;
        }
        return r;
    }

    static BigInt one() {
        return valueOf(1);
    }

    int signum() const {
        return mag_.empty() ? 0 : (negative_ ? -1 : 1);
    }

    BigInt multiply(const BigInt& other) const {
        BigInt r;
        if (mag_.empty() || other.mag_.empty()) {
            return r;
        }
        r.mag_.assign(mag_.size() + other.mag_.size(), 0);
        for (size_t i = 0; i < mag_.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.mag_.size(); ++j) {
                const uint64_t cur = r.mag_[i + j] + static_cast<uint64_t>(mag_[i]) * other.mag_[j] + carry;
                r.mag_[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
                carry = cur >> 32;
            }
            r.mag_[i + other.mag_.size()] += static_cast<uint32_t>(carry);
        }
        r.trim();
        r.negative_ = negative_ != other.negative_;
        return r;
    }

    BigInt shiftLeft(unsigned bits) const {
        BigInt r;
        if (mag_.empty()) {
            return r;
        }
        const size_t words = bits / 32;
        const unsigned rest = bits % 32;
        r.mag_.assign(words, 0);
        uint32_t carry = 0;
        for (const uint32_t w : mag_) {
            if (rest == 0) {
                r.mag_.push_back(w);
            } else {
                r.mag_.push_back(static_cast<uint32_t>((w << rest) | carry));
                carry = w >> (32 - rest);
            }
        }
        if (carry != 0) {
            r.mag_.push_back(carry);
        }
        r.negative_ = negative_;
        return r;
    }

    bool operator==(const BigInt& other) const {
        return mag_ == other.mag_ && (mag_.empty() || negative_ == other.negative_);
    }

    std::string toString() const {
        if (mag_.empty()) {
            return "0";
        }
        std::vector<uint32_t> work = mag_;
        std::vector<uint32_t> chunks;
        while (!work.empty()) {
            uint64_t rem = 0;
            for (size_t i = work.size(); i-- > 0;) {
                const uint64_t cur = (rem << 32) | work[i];
                work[i] = static_cast<uint32_t>(cur / 1000000000ULL);
                rem = cur % 1000000000ULL;
            }
            chunks.push_back(static_cast<uint32_t>(rem));
            while (!work.empty() && work.back() == 0) {
                work.pop_back();
            }
        }
        std::string out = negative_ ? "-" : "";
        out += std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            std::string part = std::to_string(chunks[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

    /** Nearest double of the magnitude's top 64 bits (a negligible truncation error), infinity when too large. */
    double doubleValue() const {
        uint64_t top = 0;
        const int shift = topBits(top);
        const double d = std::ldexp(static_cast<double>(top), shift);
        return negative_ ? -d : d;
    }

    /** 1 / this as a double, correct to about 1 ulp including subnormal results; 0.0 when too small. */
    double reciprocalDouble() const {
        uint64_t top = 0;
        const int shift = topBits(top);
        const double d = std::ldexp(1.0 / static_cast<double>(top), -shift);
        return negative_ ? -d : d;
    }

private:
    bool negative_ = false;
    std::vector<uint32_t> mag_;  // little-endian, no leading zero words

    void trim() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
    }

    size_t bitLength() const {
        if (mag_.empty()) {
            return 0;
        }
        size_t top = 32;
        uint32_t w = mag_.back();
        while ((w & 0x80000000U) == 0) {
            w <<= 1;
            --top;
        }
        return (mag_.size() - 1) * 32 + top;
    }

    /** Extracts the top (at most 64) bits into `top` and returns the power of two they must be scaled by. */
    int topBits(uint64_t& top) const {
        const size_t bits = bitLength();
        top = 0;
        const size_t shift = bits > 64 ? bits - 64 : 0;
        for (size_t b = bits; b-- > shift;) {
            top = (top << 1) | ((mag_[b / 32] >> (b % 32)) & 1U);
        }
        return static_cast<int>(shift);
    }
};

/**
 * Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
 * exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
 * result is a BigInt (exact for any size). A negative exponent is not an integer result; use
 * fastPowDouble(int64_t, int64_t) for that case (std::invalid_argument here).
 *
 * Time Complexity: O(log y) multiplications
 * Space Complexity: O(log y) recursion depth
 */
BigInt fastPow(const BigInt& x, int64_t y) {
    if (y < 0) {
        throw std::invalid_argument("negative exponent has no integer result; use fastPowDouble");
    }
    if (y == 0) {
        return BigInt::one();
    }
    const BigInt half = fastPow(x, y / 2);
    if (y % 2 == 0) {
        return half.multiply(half);
    }
    return half.multiply(half).multiply(x);
}

/**
 * Same as fastPow(const BigInt&, int64_t) for 64-bit arguments, but a negative exponent is handled by computing
 * the positive-exponent result and inverting it (1 / x^|y|), which gives a double, the only sensible meaning for
 * integer x and negative integer y. For a non-negative exponent the exact integer is converted to double, so
 * only values below 2^53 stay exact there (use the BigInt overload for exact big results). 0 raised to a
 * negative exponent throws std::domain_error (Java's ArithmeticException, Python's ZeroDivisionError); a
 * reciprocal too small for a double becomes 0.0.
 *
 * Time Complexity: O(log |y|) multiplications
 * Space Complexity: O(log |y|) recursion depth
 */
double fastPowDouble(int64_t x, int64_t y) {
    const BigInt bx = BigInt::valueOf(x);
    if (y >= 0) {
        return fastPow(bx, y).doubleValue();
    }
    if (y == INT64_MIN) {  // Math.negateExact(Long.MIN_VALUE) overflows
        throw std::overflow_error("long overflow");
    }
    const BigInt positive = fastPow(bx, -y);
    if (positive.signum() == 0) {
        throw std::domain_error("0 cannot be raised to a negative power");
    }
    return positive.reciprocalDouble();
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

/** Independent oracle for BigInteger.pow: plain repeated multiplication. */
BigInt naivePow(const BigInt& x, int32_t y) {
    BigInt r = BigInt::one();
    for (int32_t i = 0; i < y; ++i) {
        r = r.multiply(x);
    }
    return r;
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int64_t>> intCases = {
        {2, 10, 1024},
        {2, 0, 1},
        {5, 1, 5},
        {3, 4, 81},
        {-2, 3, -8},
        {-2, 2, 4},
        {0, 5, 0},
    };
    int number = 0;
    for (size_t i = 0; i < intCases.size(); ++i) {
        ++number;
        if (i == 4) {
            // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
            const double result = fastPowDouble(2, -2);
            check(number, result == 0.25, std::format("fastPow(2, -2) | Expected: 0.25, Got: {}", result));
            ++number;
        }
        const int64_t x = intCases[i][0];
        const int64_t y = intCases[i][1];
        const BigInt result = fastPow(BigInt::valueOf(x), y);
        check(number, result == BigInt::valueOf(intCases[i][2]),
              std::format("fastPow({}, {}) | Expected: {}, Got: {}", x, y, intCases[i][2], result.toString()));
    }

    ++number;
    const BigInt twoTo1000 = fastPow(BigInt::valueOf(2), 1000);
    check(number,
          twoTo1000 == BigInt::one().shiftLeft(1000)
              && fastPow(BigInt::valueOf(-3), 777) == naivePow(BigInt::valueOf(-3), 777),
          "huge results are exact (2^1000, (-3)^777), as with Python ints");

    ++number;
    const bool zeroOk = fastPow(BigInt::valueOf(0), 0) == BigInt::one();
    bool errors = false;
    try {
        fastPowDouble(0, -1);
    } catch (const std::domain_error&) {
        errors = true;
    }
    bool negativeIntegerRejected = false;
    try {
        fastPow(BigInt::valueOf(2), -1);
    } catch (const std::invalid_argument&) {
        negativeIntegerRejected = true;
    }
    check(number, zeroOk && errors && negativeIntegerRejected,
          "edge cases: 0^0 is 1, 0^-1 throws ArithmeticException, the integer API rejects negative exponents");

    ++number;
    Random rng(2468);
    int bad = 0;
    for (int round = 0; round < 2000; ++round) {
        const int64_t x = rng.nextInt(41) - 20;
        const int32_t y = rng.nextInt(60);
        if (!(fastPow(BigInt::valueOf(x), y) == naivePow(BigInt::valueOf(x), y))) {
            ++bad;
        }
        if (x != 0 && y > 0) {
            const double reciprocal = fastPowDouble(x, -static_cast<int64_t>(y));
            const double expected = 1.0 / naivePow(BigInt::valueOf(x), y).doubleValue();
            if (std::abs(reciprocal - expected) > std::abs(expected) * 1e-12) {
                ++bad;
            }
        }
    }
    check(number, bad == 0,
          std::format("2000 seeded random bases/exponents match BigInteger.pow and the reciprocal for negative "
                      "exponents | Mismatches: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
