/*
 * This problem was asked by Oracle.
 *
 * We say a number is sparse if there are no adjacent ones in its binary
 * representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
 * For a given input N, find the smallest sparse number greater than or equal
 * to N.
 *
 * Do this in faster than O(N log N) time
 */

#include <array>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Minimal arbitrary-precision integer, just big enough for this file (schoolbook, base 2^32, little-endian
 * words). Only non-negative values take part in arithmetic; a negative value can be created with valueOf so that
 * signum() reports it, and arithmetic on it throws std::logic_error.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t v) {
        BigInt r;
        r.neg_ = v < 0;
        uint64_t u = v < 0 ? 0 - static_cast<uint64_t>(v) : static_cast<uint64_t>(v);
        while (u != 0) {
            r.mag_.push_back(static_cast<uint32_t>(u));
            u >>= 32;
        }
        return r;
    }

    static BigInt one() { return valueOf(1); }

    int signum() const { return mag_.empty() ? 0 : (neg_ ? -1 : 1); }

    int bitLength() const {
        requireNonNegative();
        if (mag_.empty()) {
            return 0;
        }
        return static_cast<int>((mag_.size() - 1) * 32) + (32 - std::countl_zero(mag_.back()));
    }

    BigInt shiftLeft(int s) const {
        requireNonNegative();
        if (mag_.empty()) {
            return *this;
        }
        const size_t words = static_cast<size_t>(s / 32);
        const int bits = s % 32;
        BigInt r;
        r.mag_.assign(words, 0);
        uint32_t carry = 0;
        for (uint32_t w : mag_) {
            if (bits == 0) {
                r.mag_.push_back(w);
            } else {
                r.mag_.push_back((w << bits) | carry);
                carry = w >> (32 - bits);
            }
        }
        if (carry != 0) {
            r.mag_.push_back(carry);
        }
        return r;
    }

    BigInt shiftRight(int s) const {
        requireNonNegative();
        const size_t words = static_cast<size_t>(s / 32);
        const int bits = s % 32;
        BigInt r;
        if (words >= mag_.size()) {
            return r;
        }
        for (size_t i = words; i < mag_.size(); ++i) {
            uint32_t w = mag_[i] >> bits;
            if (bits != 0 && i + 1 < mag_.size()) {
                w |= mag_[i + 1] << (32 - bits);
            }
            r.mag_.push_back(w);
        }
        r.trim();
        return r;
    }

    BigInt add(const BigInt& o) const {
        requireNonNegative();
        o.requireNonNegative();
        BigInt r;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(mag_.size(), o.mag_.size()) || carry != 0; ++i) {
            const uint64_t a = i < mag_.size() ? mag_[i] : 0;
            const uint64_t b = i < o.mag_.size() ? o.mag_[i] : 0;
            const uint64_t sum = a + b + carry;
            r.mag_.push_back(static_cast<uint32_t>(sum));
            carry = sum >> 32;
        }
        return r;
    }

    /** Requires this >= o. */
    BigInt subtract(const BigInt& o) const {
        requireNonNegative();
        o.requireNonNegative();
        BigInt r;
        int64_t borrow = 0;
        for (size_t i = 0; i < mag_.size(); ++i) {
            int64_t diff = static_cast<int64_t>(mag_[i]) - borrow - (i < o.mag_.size() ? static_cast<int64_t>(o.mag_[i]) : 0);
            borrow = diff < 0 ? 1 : 0;
            if (diff < 0) {
                diff += (int64_t{1} << 32);
            }
            r.mag_.push_back(static_cast<uint32_t>(diff));
        }
        if (borrow != 0) {
            throw std::logic_error("BigInt::subtract would be negative");
        }
        r.trim();
        return r;
    }

    BigInt bitAnd(const BigInt& o) const {
        requireNonNegative();
        o.requireNonNegative();
        BigInt r;
        const size_t len = std::min(mag_.size(), o.mag_.size());
        for (size_t i = 0; i < len; ++i) {
            r.mag_.push_back(mag_[i] & o.mag_[i]);
        }
        r.trim();
        return r;
    }

    bool operator==(const BigInt& o) const { return neg_ == o.neg_ && mag_ == o.mag_; }

private:
    void requireNonNegative() const {
        if (neg_) {
            throw std::logic_error("BigInt arithmetic on a negative value is not supported");
        }
    }

    void trim() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
    }

    std::vector<uint32_t> mag_;
    bool neg_ = false;
};

/**
 * Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
 * 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
 * carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
 * clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
 * up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
 * log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
 *
 * A negative n throws std::invalid_argument. The largest sparse int64_t is 0x5555555555555555, so
 * for n above that the answer (2^63) does not fit and a std::overflow_error is thrown; the
 * BigInt overload has no such limit.
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(1)
 */
int64_t nextSparse(int64_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }

    while (true) {
        const int64_t pair = n & (n >> 1);              // bit i is set where bits i and i + 1 are both 1
        if (pair == 0) {
            return n;
        }
        const int i = 63 - std::countl_zero(static_cast<uint64_t>(pair));   // highest such position
        const int shift = i + 2;
        // Done on the unsigned type: the result may reach 2^63, which wraps to a negative int64_t (as in Java).
        const int64_t next = static_cast<int64_t>(static_cast<uint64_t>((n >> shift) + 1) << shift);
        if (next < 0) {
            throw std::overflow_error("the next sparse number does not fit in a long");
        }
        n = next;
    }
}

/** The same algorithm for arbitrarily large non-negative integers. */
BigInt nextSparse(BigInt n) {
    if (n.signum() < 0) {
        throw std::invalid_argument("n must be non-negative");
    }

    while (true) {
        const BigInt pair = n.bitAnd(n.shiftRight(1));
        if (pair.signum() == 0) {
            return n;
        }
        const int shift = pair.bitLength() + 1;         // highest position i is bitLength - 1, shift = i + 2
        n = n.shiftRight(shift).add(BigInt::one()).shiftLeft(shift);
    }
}

bool isSparse(int64_t n) {
    return (n & (n >> 1)) == 0;
}

bool isSparse(const BigInt& n) {
    return n.bitAnd(n.shiftRight(1)).signum() == 0;
}

/** Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid). */
int64_t nextSparseBruteForce(int64_t n) {
    // The binary text of a non-negative n; "11" occurs in it exactly when n has two adjacent 1 bits.
    const auto binaryString = [](int64_t v) {
        if (v == 0) {
            return std::string("0");
        }
        std::string s;
        for (uint64_t u = static_cast<uint64_t>(v); u != 0; u >>= 1) {
            s.insert(s.begin(), (u & 1) != 0 ? '1' : '0');
        }
        return s;
    };
    while (binaryString(n).find("11") != std::string::npos) {
        n++;
    }
    return n;
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <class E, class F>
bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

std::string fmt(const std::vector<int64_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i != 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

}  // namespace

int main() {
    const std::vector<std::array<int64_t, 2>> testCases = {
        {21, 21},            // 10101 already sparse
        {22, 32},            // 10110 -> next sparse is 100000
        {0, 0},
        {1, 1},
        {2, 2},
        {3, 4},              // 11 -> 100
        {6, 8},              // 110 -> 1000
        {11, 16},            // 1011
        {12, 16},            // 1100
        {38, 40},            // 100110 -> 101000
        {44, 64},            // 101100 -> 1000000 (the carry makes a new 11 on the way)
        {int64_t{1} << 40, int64_t{1} << 40},
        {(int64_t{1} << 40) - 1, int64_t{1} << 40},   // forty 1s
    };

    int number = 0;
    for (const auto& testCase : testCases) {
        number++;
        const int64_t result = nextSparse(testCase[0]);
        const BigInt bigResult = nextSparse(BigInt::valueOf(testCase[0]));
        check(number, result == testCase[1] && isSparse(result) && bigResult == BigInt::valueOf(testCase[1]),
              std::format("n={} | Expected: {}, Got: {}", testCase[0], testCase[1], result));
    }

    number++;
    std::vector<int64_t> bad;
    for (int64_t n = 0; n < 40000; n++) {
        if (nextSparse(n) != nextSparseBruteForce(n) || !(nextSparse(BigInt::valueOf(n)) == BigInt::valueOf(nextSparseBruteForce(n)))) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(),
          "0..39999 match the incrementing oracle | Bad: " + fmt(std::vector<int64_t>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())))));

    number++;
    const BigInt big = BigInt::one().shiftLeft(200).subtract(BigInt::one());
    const BigInt bigAnswer = nextSparse(big);
    check(number, bigAnswer == BigInt::one().shiftLeft(200) && isSparse(bigAnswer),
          "a 200-bit input is handled instantly without scanning");

    number++;
    const bool threw = throwsAs<std::invalid_argument>([] { nextSparse(int64_t{-1}); });
    const bool threwBig = throwsAs<std::invalid_argument>([] { nextSparse(BigInt::valueOf(-1)); });
    check(number, threw && threwBig, "negative input raises IllegalArgumentException");

    // The long overload stops at the largest sparse int64_t and reports overflow beyond it.
    number++;
    const int64_t largestSparse = 0x5555555555555555LL;
    const bool overflowed = throwsAs<std::overflow_error>([=] { nextSparse(largestSparse + 1); });
    const BigInt beyond = nextSparse(BigInt::valueOf(largestSparse + 1));
    check(number, nextSparse(largestSparse) == largestSparse && overflowed && beyond == BigInt::one().shiftLeft(63),
          "0x5555555555555555 is its own answer; one more needs 2^63, which throws ArithmeticException for longs");

    return failures > 0 ? 1 : 0;
}
