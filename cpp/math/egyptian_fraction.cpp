/*
 * This problem was asked by Palantir.
 *
 * The ancient Egyptians used to express fractions as a sum of several terms
 * where each numerator is one. For example, 4 / 13 can be represented as
 * 1 / 4 + 1 / 18 + 1 / 468.
 *
 * Create an algorithm to turn an ordinary fraction a / b, where a < b, into
 * an Egyptian fraction.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Minimal in-file arbitrary-precision NON-NEGATIVE integer (base 2^32 limbs, little endian), standing in for
 * java.math.BigInteger. Only what this file needs: add, subtract (a >= b), multiply, compare, divideAndRemainder
 * (bitwise long division), toString. All values in this problem are non-negative.
 */
class BigInt {
public:
    BigInt() = default;

    explicit BigInt(uint64_t value) {
        while (value != 0) {
            limbs_.push_back(static_cast<uint32_t>(value & 0xFFFFFFFFU));
            value >>= 32;
        }
    }

    bool isZero() const { return limbs_.empty(); }

    static int compare(const BigInt& a, const BigInt& b) {
        if (a.limbs_.size() != b.limbs_.size()) {
            return a.limbs_.size() < b.limbs_.size() ? -1 : 1;
        }
        for (size_t i = a.limbs_.size(); i-- > 0;) {
            if (a.limbs_[i] != b.limbs_[i]) {
                return a.limbs_[i] < b.limbs_[i] ? -1 : 1;
            }
        }
        return 0;
    }

    bool operator==(const BigInt& o) const { return limbs_ == o.limbs_; }

    BigInt operator+(const BigInt& o) const {
        BigInt result;
        const size_t n = std::max(limbs_.size(), o.limbs_.size());
        uint64_t carry = 0;
        for (size_t i = 0; i < n || carry != 0; ++i) {
            uint64_t sum = carry;
            if (i < limbs_.size()) {
                sum += limbs_[i];
            }
            if (i < o.limbs_.size()) {
                sum += o.limbs_[i];
            }
            result.limbs_.push_back(static_cast<uint32_t>(sum & 0xFFFFFFFFU));
            carry = sum >> 32;
        }
        return result;
    }

    /** Requires *this >= o (the result of every subtraction in this file is non-negative). */
    BigInt operator-(const BigInt& o) const {
        if (compare(*this, o) < 0) {
            throw std::underflow_error("negative result");
        }
        BigInt result = *this;
        result.subtractInPlace(o);
        return result;
    }

    BigInt operator*(const BigInt& o) const {
        if (isZero() || o.isZero()) {
            return BigInt();
        }
        BigInt result;
        result.limbs_.assign(limbs_.size() + o.limbs_.size(), 0);
        for (size_t i = 0; i < limbs_.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < o.limbs_.size(); ++j) {
                const uint64_t cur = result.limbs_[i + j] + static_cast<uint64_t>(limbs_[i]) * o.limbs_[j] + carry;
                result.limbs_[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFU);
                carry = cur >> 32;
            }
            result.limbs_[i + o.limbs_.size()] = static_cast<uint32_t>(carry);
        }
        result.trim();
        return result;
    }

    /** BigInteger.divideAndRemainder: {quotient, remainder} by shift-and-subtract long division. */
    static std::pair<BigInt, BigInt> divideAndRemainder(const BigInt& dividend, const BigInt& divisor) {
        if (divisor.isZero()) {
            throw std::domain_error("BigInteger divide by zero");
        }
        BigInt quotient;
        BigInt remainder;
        quotient.limbs_.assign(dividend.limbs_.size(), 0);
        for (size_t bit = dividend.limbs_.size() * 32; bit-- > 0;) {
            remainder.shiftLeftOneAndAdd((dividend.limbs_[bit / 32] >> (bit % 32)) & 1U);
            if (compare(remainder, divisor) >= 0) {
                remainder.subtractInPlace(divisor);
                quotient.limbs_[bit / 32] |= (1U << (bit % 32));
            }
        }
        quotient.trim();
        return {std::move(quotient), std::move(remainder)};
    }

    std::string toString() const {
        if (isZero()) {
            return "0";
        }
        std::vector<uint32_t> work = limbs_;
        std::vector<uint32_t> chunks;                     // base 10^9 digits, least significant first
        while (!work.empty()) {
            uint64_t remainder = 0;
            for (size_t i = work.size(); i-- > 0;) {
                const uint64_t cur = (remainder << 32) | work[i];
                work[i] = static_cast<uint32_t>(cur / 1'000'000'000U);
                remainder = cur % 1'000'000'000U;
            }
            chunks.push_back(static_cast<uint32_t>(remainder));
            while (!work.empty() && work.back() == 0) {
                work.pop_back();
            }
        }
        std::string out = std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            std::string part = std::to_string(chunks[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    std::vector<uint32_t> limbs_;                         // no leading (high) zero limbs

    void trim() {
        while (!limbs_.empty() && limbs_.back() == 0) {
            limbs_.pop_back();
        }
    }

    void subtractInPlace(const BigInt& o) {
        int64_t borrow = 0;
        for (size_t i = 0; i < limbs_.size(); ++i) {
            int64_t cur = static_cast<int64_t>(limbs_[i]) - borrow - (i < o.limbs_.size() ? o.limbs_[i] : 0);
            borrow = 0;
            if (cur < 0) {
                cur += int64_t{1} << 32;
                borrow = 1;
            }
            limbs_[i] = static_cast<uint32_t>(cur);
        }
        trim();
    }

    void shiftLeftOneAndAdd(uint32_t bit) {
        uint32_t carry = bit;
        for (uint32_t& limb : limbs_) {
            const uint32_t next = limb >> 31;
            limb = (limb << 1) | carry;
            carry = next;
        }
        if (carry != 0) {
            limbs_.push_back(carry);
        }
    }
};

/**
 * Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
 * 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
 * than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
 * The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
 * 1/4 + 1/18 + 1/468.
 *
 * Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 < a < b
 * (std::invalid_argument otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
 *
 * The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
 * BigInts (an in-file arbitrary-precision type), which are exact like Python's unbounded integers.
 *
 * Time Complexity: O(a) steps, each on possibly large integers
 * Space Complexity: O(a) terms
 */
static std::vector<BigInt> egyptianFraction(int64_t a, int64_t b) {
    if (!(0 < a && a < b)) {
        throw std::invalid_argument("need integers with 0 < a < b");
    }
    BigInt numerator(static_cast<uint64_t>(a));
    BigInt denominator(static_cast<uint64_t>(b));
    std::vector<BigInt> denominators;
    while (!numerator.isZero()) {
        auto qr = BigInt::divideAndRemainder(denominator, numerator);
        const BigInt d = qr.second.isZero() ? qr.first : qr.first + BigInt(1);     // ceil(b / a), exactly
        denominators.push_back(d);
        BigInt newNumerator = numerator * d - denominator;
        denominator = denominator * d;
        numerator = std::move(newNumerator);
    }
    return denominators;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Is the sum of 1/d over the denominators exactly a/b? (exact BigInt arithmetic) */
static bool sumsTo(const std::vector<BigInt>& denominators, int64_t a, int64_t b) {
    BigInt num;
    BigInt den(1);
    for (const BigInt& d : denominators) {
        num = num * d + den;
        den = den * d;
    }
    return num * BigInt(static_cast<uint64_t>(b)) == BigInt(static_cast<uint64_t>(a)) * den;
}

static bool strictlyIncreasing(const std::vector<BigInt>& denominators) {
    for (size_t i = 0; i < denominators.size(); ++i) {
        if (BigInt::compare(denominators[i], BigInt(1)) < 0 ||
            (i > 0 && BigInt::compare(denominators[i - 1], denominators[i]) >= 0)) {
            return false;
        }
    }
    return true;
}

static std::vector<BigInt> list(const std::vector<uint64_t>& values) {
    std::vector<BigInt> result;
    for (uint64_t v : values) {
        result.emplace_back(v);
    }
    return result;
}

// List.toString() equivalent: [a, b, c]
static std::string fmt(const std::vector<BigInt>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i].toString();
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    std::vector<BigInt> result = egyptianFraction(4, 13);
    check(1, result == list({4, 18, 468}),
          "prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: " + fmt(result));

    const std::vector<std::pair<int64_t, int64_t>> testCases = {
        {1, 2}, {1, 7},                  // 1/7 is already a unit fraction
        {2, 3}, {3, 4}, {6, 7},
        {2, 4},                          // not in lowest terms
        {5, 6}, {7, 15},
    };
    const std::vector<std::vector<BigInt>> expecteds = {list({2}), list({7}), list({2, 6}), list({2, 4}),
                                                        list({2, 3, 42}), list({2}), list({2, 3}), list({3, 8, 120})};
    int number = 1;
    for (size_t i = 0; i < testCases.size(); ++i) {
        ++number;
        result = egyptianFraction(testCases[i].first, testCases[i].second);
        check(number, result == expecteds[i],
              std::format("{}/{} | Expected: {}, Got: {}", testCases[i].first, testCases[i].second,
                          fmt(expecteds[i]), fmt(result)));
    }

    ++number;
    result = egyptianFraction(5, 121);
    bool ok = sumsTo(result, 5, 121) && strictlyIncreasing(result) && result.size() > 3;
    check(number, ok,
          std::format("5/121 needs huge denominators; the exact sum still matches | Largest denominator has {} digits",
                      result.back().toString().size()));

    ++number;
    std::vector<std::string> bad;
    for (int64_t b = 2; b < 80; ++b) {
        for (int64_t a = 1; a < b; ++a) {
            const std::vector<BigInt> denominators = egyptianFraction(a, b);
            if (!sumsTo(denominators, a, b) || !strictlyIncreasing(denominators)) {
                bad.push_back(std::format("{}/{}", a, b));
            }
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(number, bad.empty(),
          "every a/b with b < 80: the exact sum equals a/b and the denominators are distinct and increasing | Bad: " +
              fmt(badHead));

    const std::vector<std::pair<int64_t, int64_t>> invalid = {{0, 5}, {5, 5}, {6, 5}, {-1, 3}};
    for (const auto& pair : invalid) {
        ++number;
        try {
            egyptianFraction(pair.first, pair.second);
            check(number, false, std::format("{}/{} | Expected: IllegalArgumentException", pair.first, pair.second));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("{}/{} raises IllegalArgumentException", pair.first, pair.second));
        }
    }

    return failures > 0 ? 1 : 0;
}
