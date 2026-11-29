/*
 * This problem was asked by Pivotal.
 *
 * Write an algorithm that finds the total number of set bits in all integers
 * between 1 and N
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
 * Minimal in-file stand-in for java.math.BigInteger: sign + magnitude in base 2^32 (little endian limbs),
 * schoolbook arithmetic. Only the operations this file needs are provided (shiftRight is for non-negative values).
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

    BigInt max(const BigInt& other) const {
        return compareTo(other) >= 0 ? *this : other;
    }

    /** Number of bits of the magnitude (this must be non-negative, as in all uses here). */
    int32_t bitLength() const {
        if (limbs.empty()) {
            return 0;
        }
        return static_cast<int32_t>(limbs.size() * 32 - static_cast<size_t>(std::countl_zero(limbs.back())));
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
        BigInt flipped = other;
        flipped.negative = !other.negative && !other.limbs.empty();
        return add(flipped);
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

    BigInt shiftLeft(int32_t n) const {
        if (limbs.empty()) {
            return BigInt();
        }
        Limbs shifted(static_cast<size_t>(n) / 32, 0U);
        unsigned bits = static_cast<unsigned>(n) % 32;
        uint32_t carry = 0;
        for (uint32_t limb : limbs) {
            shifted.push_back(bits != 0 ? ((limb << bits) | carry) : limb);
            carry = bits != 0 ? (limb >> (32 - bits)) : 0U;
        }
        shifted.push_back(carry);
        return make(std::move(shifted), negative);
    }

    /** Floor division by 2^n of a non-negative value. */
    BigInt shiftRight(int32_t n) const {
        if (negative) {
            throw std::logic_error("shiftRight supports non-negative values only");
        }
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

    /** Java's BigInteger.longValueExact: throws when the value does not fit in an int64_t. */
    int64_t longValueExact() const {
        if (limbs.size() > 2) {
            throw std::overflow_error("BigInteger out of long range");
        }
        uint64_t magnitude = 0;
        for (size_t i = limbs.size(); i-- > 0;) {
            magnitude = (magnitude << 32) | limbs[i];
        }
        uint64_t limit = static_cast<uint64_t>(INT64_MAX) + (negative ? 1U : 0U);
        if (magnitude > limit) {
            throw std::overflow_error("BigInteger out of long range");
        }
        return static_cast<int64_t>(negative ? (0 - magnitude) : magnitude);
    }

    /** Decimal text, like BigInteger.toString(). */
    std::string toString() const {
        if (limbs.empty()) {
            return "0";
        }
        Limbs rest = limbs;
        std::vector<uint32_t> chunks;   // base 1e9 digits, least significant first
        while (!rest.empty()) {
            uint64_t remainder = 0;
            for (size_t i = rest.size(); i-- > 0;) {
                uint64_t current = (remainder << 32) | rest[i];
                rest[i] = static_cast<uint32_t>(current / 1000000000U);
                remainder = current % 1000000000U;
            }
            trim(rest);
            chunks.push_back(static_cast<uint32_t>(remainder));
        }
        std::string text = negative ? "-" : "";
        text += std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            text += std::format("{:09}", chunks[i]);
        }
        return text;
    }

private:
    using Limbs = std::vector<uint32_t>;

    bool negative = false;
    Limbs limbs;   // no trailing zero limbs; empty means 0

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
};

/**
 * Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
 * 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
 *  - each COMPLETE period contributes 2^i ones;
 *  - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
 *    first 2^i are zeros).
 * Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
 * 0..n and 1..n agree.
 *
 * N = 0 gives 0; a negative N throws std::invalid_argument. The total grows like
 * N * log2(N) / 2, which overflows a 64-bit integer for N close to 2^63, so the result is a BigInt and N may
 * be arbitrarily large.
 *
 * (The period is a power of two, so the Java divideAndRemainder is done with a shift: the quotient is
 * count >> (i + 1) and the remainder is what is left after removing quotient << (i + 1).)
 *
 * Time Complexity: O(log N) big-integer steps
 * Space Complexity: O(1)
 */
static BigInt countSetBitsUpTo(const BigInt& n) {
    if (n.signum() < 0) {
        throw std::invalid_argument("N must not be negative");
    }
    BigInt total;
    BigInt count = n.add(BigInt::of(1));
    for (int32_t bit = 0; bit < n.bitLength(); ++bit) {
        BigInt half = BigInt::of(1).shiftLeft(bit);
        BigInt quotient = count.shiftRight(bit + 1);
        BigInt remainder = count.subtract(quotient.shiftLeft(bit + 1));
        total = total.add(quotient.multiply(half))
                    .add(remainder.subtract(half).max(BigInt()));
    }
    return total;
}

/**
 * Convenience overload for an int64_t N (0 to 2^63 - 1). The total is returned as an int64_t, so a
 * std::overflow_error is thrown when it does not fit (N above about 2^57); use the
 * BigInt overload for such values. A negative N throws std::invalid_argument.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
static int64_t countSetBitsUpTo(int64_t n) {
    return countSetBitsUpTo(BigInt::of(n)).longValueExact();
}

/**
 * Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set bits in
 * total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are those
 * of 0..(n - 2^k).
 *
 * Time Complexity: O(log N) recursion levels, one per set bit of N
 * Space Complexity: O(log N)
 */
static BigInt countSetBitsByRecurrence(const BigInt& n) {
    if (n.signum() == 0) {
        return BigInt();
    }
    int32_t k = n.bitLength() - 1;
    BigInt power = BigInt::of(1).shiftLeft(k);
    return BigInt::of(k).multiply(power.shiftRight(1))
            .add(n.subtract(power).add(BigInt::of(1)))
            .add(countSetBitsByRecurrence(n.subtract(power)));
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

/** Java's List.toString form for a list of numbers or BigInts: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& texts) {
    std::string out = "[";
    for (size_t i = 0; i < texts.size(); ++i) {
        out += (i > 0 ? ", " : "") + texts[i];
    }
    return out + "]";
}

int main() {
    struct Case {
        int64_t n;
        int64_t expected;
    };
    const std::vector<Case> testCases = {{0, 0}, {1, 1}, {2, 2}, {3, 4}, {4, 5},
                                         {7, 12}, {8, 13}, {10, 17}, {15, 32}, {16, 33}};
    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        int64_t result = countSetBitsUpTo(testCase.n);
        check(number, result == testCase.expected,
              std::format("N={} | Expected: {}, Got: {}", testCase.n, testCase.expected, result));
    }

    ++number;
    int64_t running = 0;
    std::vector<std::string> bad;
    for (int64_t n = 0; n < 70000; ++n) {
        running += std::popcount(static_cast<uint64_t>(n));
        if (countSetBitsUpTo(n) != running) {
            if (bad.size() < 3) {
                bad.push_back(std::to_string(n));
            }
        }
    }
    check(number, bad.empty(),
          std::format("every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: {}", fmt(bad)));

    ++number;
    const BigInt two = BigInt::of(2);
    const BigInt ten = BigInt::of(10);
    const std::vector<BigInt> huge = {
        two.pow(20).subtract(BigInt::of(1)), two.pow(20), two.pow(40).add(BigInt::of(12345)),
        ten.pow(12), ten.pow(18), two.pow(64).subtract(BigInt::of(1)),
        BigInt::of(3).multiply(ten.pow(30)),
    };
    std::vector<std::string> badHuge;
    for (const BigInt& n : huge) {
        if (!(countSetBitsUpTo(n) == countSetBitsByRecurrence(n))) {
            badHuge.push_back(n.toString());
        }
    }
    check(number, badHuge.empty(),
          std::format("huge N (up to 3 * 10^30) matches the independent recurrence | Bad: {}", fmt(badHuge)));

    ++number;
    bool ok = true;
    for (int32_t k = 1; k < 64; ++k) {
        BigInt expected = BigInt::of(k).multiply(two.pow(k - 1));
        ok &= countSetBitsUpTo(two.pow(k).subtract(BigInt::of(1))) == expected;
    }
    check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)");

    ++number;
    bool threwLong = throwsAs<std::invalid_argument>([] { countSetBitsUpTo(static_cast<int64_t>(-1)); });
    bool threwBig = throwsAs<std::invalid_argument>([] { countSetBitsUpTo(BigInt::of(-1)); });
    check(number, threwLong && threwBig, "negative N raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
