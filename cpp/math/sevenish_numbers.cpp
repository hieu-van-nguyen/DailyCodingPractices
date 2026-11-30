/*
 * This problem was asked by Zillow.
 *
 * Let's define a "sevenish" number to be one which is either a power of 7,
 * or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
 * 8, 49, and so on. Create an algorithm to find the nth sevenish number
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Small arbitrary-precision integer standing in for java.math.BigInteger (base 2^32, little-endian limbs).
 * Magnitudes only: the one sign this file needs is "is the value below 1", so a value built from a negative
 * int64_t just remembers that it is negative (signum() == -1); arithmetic is defined for non-negative values.
 */
class BigInt {
public:
    BigInt() = default;

    explicit BigInt(int64_t value) {
        negative_ = value < 0;
        uint64_t magnitude = negative_ ? 0 - static_cast<uint64_t>(value) : static_cast<uint64_t>(value);
        while (magnitude > 0) {
            limbs_.push_back(static_cast<uint32_t>(magnitude & 0xFFFFFFFFU));
            magnitude >>= 32;
        }
    }

    static BigInt fromUnsigned(uint64_t value) {
        BigInt result;
        while (value > 0) {
            result.limbs_.push_back(static_cast<uint32_t>(value & 0xFFFFFFFFU));
            value >>= 32;
        }
        return result;
    }

    int signum() const {
        if (limbs_.empty()) {
            return 0;
        }
        return negative_ ? -1 : 1;
    }

    /** Number of bits of the magnitude (0 for zero), as BigInteger.bitLength for non-negative values. */
    int32_t bitLength() const {
        if (limbs_.empty()) {
            return 0;
        }
        const auto top = static_cast<int32_t>(std::bit_width(limbs_.back()));
        return static_cast<int32_t>((limbs_.size() - 1) * 32) + top;
    }

    bool testBit(int32_t bit) const {
        const auto limb = static_cast<size_t>(bit / 32);
        return limb < limbs_.size() && ((limbs_[limb] >> (bit % 32)) & 1U) != 0;
    }

    BigInt add(const BigInt& other) const {
        BigInt result;
        uint64_t carry = 0;
        const size_t size = std::max(limbs_.size(), other.limbs_.size());
        for (size_t i = 0; i < size || carry != 0; ++i) {
            uint64_t sum = carry;
            if (i < limbs_.size()) {
                sum += limbs_[i];
            }
            if (i < other.limbs_.size()) {
                sum += other.limbs_[i];
            }
            result.limbs_.push_back(static_cast<uint32_t>(sum & 0xFFFFFFFFU));
            carry = sum >> 32;
        }
        return result;
    }

    /** this - other, requires this >= other (both non-negative). */
    BigInt subtract(const BigInt& other) const {
        BigInt result;
        int64_t borrow = 0;
        for (size_t i = 0; i < limbs_.size(); ++i) {
            int64_t cur = static_cast<int64_t>(limbs_[i]) - borrow;
            if (i < other.limbs_.size()) {
                cur -= other.limbs_[i];
            }
            borrow = cur < 0 ? 1 : 0;
            if (cur < 0) {
                cur += (1LL << 32);
            }
            result.limbs_.push_back(static_cast<uint32_t>(cur));
        }
        result.trim();
        return result;
    }

    BigInt multiply(uint32_t small) const {
        BigInt result;
        uint64_t carry = 0;
        for (const uint32_t limb : limbs_) {
            const uint64_t cur = static_cast<uint64_t>(limb) * small + carry;
            result.limbs_.push_back(static_cast<uint32_t>(cur & 0xFFFFFFFFU));
            carry = cur >> 32;
        }
        if (carry != 0) {
            result.limbs_.push_back(static_cast<uint32_t>(carry));
        }
        result.trim();
        return result;
    }

    /** Truncating division by a small positive value. */
    BigInt divide(uint32_t small) const {
        BigInt result;
        result.limbs_.assign(limbs_.size(), 0);
        uint64_t rem = 0;
        for (size_t i = limbs_.size(); i-- > 0;) {
            const uint64_t cur = (rem << 32) | limbs_[i];
            result.limbs_[i] = static_cast<uint32_t>(cur / small);
            rem = cur % small;
        }
        result.trim();
        return result;
    }

    static BigInt pow(uint32_t base, int32_t exponent) {
        BigInt result = fromUnsigned(1);
        for (int32_t i = 0; i < exponent; ++i) {
            result = result.multiply(base);
        }
        return result;
    }

    bool operator==(const BigInt& other) const { return negative_ == other.negative_ && limbs_ == other.limbs_; }

    /** BigInteger.longValueExact for non-negative values. */
    int64_t longValueExact() const {
        if (negative_ || limbs_.size() > 2 || (limbs_.size() == 2 && (limbs_[1] & 0x80000000U) != 0)) {
            throw std::overflow_error("BigInteger out of long range");
        }
        uint64_t value = 0;
        for (size_t i = limbs_.size(); i-- > 0;) {
            value = (value << 32) | limbs_[i];
        }
        return static_cast<int64_t>(value);
    }

    std::string toString() const {
        if (limbs_.empty()) {
            return "0";
        }
        std::string digits;
        BigInt rest = *this;
        while (!rest.limbs_.empty()) {
            // peel off 9 decimal digits at a time
            uint64_t rem = 0;
            BigInt quotient;
            quotient.limbs_.assign(rest.limbs_.size(), 0);
            for (size_t i = rest.limbs_.size(); i-- > 0;) {
                const uint64_t cur = (rem << 32) | rest.limbs_[i];
                quotient.limbs_[i] = static_cast<uint32_t>(cur / 1000000000U);
                rem = cur % 1000000000U;
            }
            quotient.trim();
            std::string chunk = std::to_string(rem);
            if (!quotient.limbs_.empty()) {
                chunk = std::string(9 - chunk.size(), '0') + chunk;
            }
            digits = chunk + digits;
            rest = quotient;
        }
        return negative_ ? "-" + digits : digits;
    }

private:
    void trim() {
        while (!limbs_.empty() && limbs_.back() == 0) {
            limbs_.pop_back();
        }
    }

    std::vector<uint32_t> limbs_;  // normalised: no leading zero limbs, zero is empty
    bool negative_ = false;
};

}  // namespace

/**
 * Sevenish numbers are exactly the numbers whose base-7 digits are all 0 or 1, and they are ordered like
 * binary numbers: choosing which powers of 7 to include is choosing a subset, and subsets of
 * {7^0, 7^1, ...} sorted by sum are in the same order as the binary numbers that mark them. So the nth
 * sevenish number is the binary representation of n reread in base 7: n = 3 is 11 in binary, which gives
 * 7 + 1 = 8; n = 4 is 100 and gives 49.
 *
 * <p>Counting starts at 1 (the first sevenish number is 1 = 7^0). Throws std::invalid_argument
 * for n < 1. The result is a BigInt because it grows like n^2.8 (about 7^63 for a 63-bit n); n itself
 * may be any BigInt.
 *
 * <p>Time Complexity: O(log n) multiplications
 * <p>Space Complexity: O(1) extra big numbers
 */
static BigInt nthSevenish(const BigInt& n) {
    if (n.signum() < 1) {
        throw std::invalid_argument("n must be at least 1");
    }
    BigInt result;
    BigInt power = BigInt::fromUnsigned(1);
    for (int32_t bit = 0; bit < n.bitLength(); bit++) {
        if (n.testBit(bit)) {
            result = result.add(power);
        }
        power = power.multiply(7);
    }
    return result;
}

static BigInt nthSevenish(int64_t n) {
    return nthSevenish(BigInt(n));
}

/** Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1. */
static std::vector<int64_t> sevenishNumbersBruteForce(int32_t count) {
    std::vector<int64_t> found;
    int64_t candidate = 0;
    while (found.size() < static_cast<size_t>(count)) {
        candidate++;
        bool allZeroOrOne = true;
        for (int64_t rest = candidate; rest > 0; rest /= 7) {
            if (rest % 7 > 1) {
                allZeroOrOne = false;
                break;
            }
        }
        if (allZeroOrOne) {
            found.push_back(candidate);
        }
    }
    return found;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int64_t>> testCases = {{1, 1}, {2, 7}, {3, 8}, {4, 49}, {5, 50}, {6, 56}, {7, 57}, {8, 343}};
    int number = 0;
    for (const std::vector<int64_t>& testCase : testCases) {
        number++;
        const BigInt result = nthSevenish(testCase[0]);
        check(number, result == BigInt(testCase[1]),
              std::format("n={} | Expected: {}, Got: {}", testCase[0], testCase[1], result.toString()));
    }

    number++;
    const std::vector<int64_t> expected = sevenishNumbersBruteForce(100);
    std::vector<int64_t> result;
    for (int64_t n = 1; n <= 100; n++) {
        result.push_back(nthSevenish(n).longValueExact());
    }
    std::string mismatch = "none";
    for (size_t i = 0; i < 100; i++) {
        if (result[i] != expected[i]) {
            mismatch = std::format("({}, {})", result[i], expected[i]);
            break;
        }
    }
    check(number, result == expected, "the first 100 match a scan of the integers | First mismatch: " + mismatch);

    number++;
    const BigInt sixtyOnes = BigInt::pow(7, 60).subtract(BigInt::fromUnsigned(1)).divide(6);
    check(number, nthSevenish(BigInt::pow(2, 60).subtract(BigInt::fromUnsigned(1))) == sixtyOnes,
          "n = 2^60 - 1 is the sum of the first 60 powers of 7");

    number++;
    try {
        nthSevenish(0);
        check(number, false, "n = 0 | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "n = 0 raises IllegalArgumentException");
    }

    // Java-specific: the largest long n still works (result needs BigInt) and negative n is rejected too.
    number++;
    bool negativeRejected = false;
    try {
        nthSevenish(-5);
    } catch (const std::invalid_argument&) {
        negativeRejected = true;
    }
    const BigInt sixtyThreeOnes = BigInt::pow(7, 63).subtract(BigInt::fromUnsigned(1)).divide(6);
    check(number, negativeRejected && nthSevenish(INT64_MAX) == sixtyThreeOnes,
          "n = -5 is rejected; n = Long.MAX_VALUE (63 one-bits) gives the sum of the first 63 powers of 7");

    return failures > 0 ? 1 : 0;
}
