/*
 * This problem was asked by Yahoo.
 *
 * Write a function that returns the bitwise AND of all integers between M and
 * N, inclusive.
 */

#include <algorithm>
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

    /** From big-endian bytes, like java.math.BigInteger(1, bytes). */
    static BigInt fromBigEndianBytes(const std::vector<uint8_t>& bytes) {
        BigInt r;
        for (size_t i = 0; i < bytes.size(); ++i) {
            const size_t fromEnd = bytes.size() - 1 - i;      // byte i has weight 256^fromEnd
            const size_t word = fromEnd / 4;
            if (r.mag_.size() <= word) {
                r.mag_.resize(word + 1, 0);
            }
            r.mag_[word] |= static_cast<uint32_t>(bytes[i]) << (8 * (fromEnd % 4));
        }
        r.trim();
        return r;
    }

    /** base^exponent by repeated multiplication with a small factor. */
    static BigInt pow(uint32_t base, int exponent) {
        BigInt r = one();
        for (int e = 0; e < exponent; ++e) {
            uint64_t carry = 0;
            for (uint32_t& w : r.mag_) {
                const uint64_t prod = static_cast<uint64_t>(w) * base + carry;
                w = static_cast<uint32_t>(prod);
                carry = prod >> 32;
            }
            if (carry != 0) {
                r.mag_.push_back(static_cast<uint32_t>(carry));
            }
        }
        return r;
    }

    int signum() const { return mag_.empty() ? 0 : (neg_ ? -1 : 1); }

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

    /** Negative, zero or positive like Java's compareTo. */
    int compareTo(const BigInt& o) const {
        if (signum() != o.signum()) {
            return signum() < o.signum() ? -1 : 1;
        }
        const int sign = signum() < 0 ? -1 : 1;
        if (mag_.size() != o.mag_.size()) {
            return mag_.size() < o.mag_.size() ? -sign : sign;
        }
        for (size_t i = mag_.size(); i-- > 0;) {
            if (mag_[i] != o.mag_[i]) {
                return mag_[i] < o.mag_[i] ? -sign : sign;
            }
        }
        return 0;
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
 * java.util.Random's exact 48-bit linear congruential generator, so the seeded tests see Java's streams.
 */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt() { return next(32); }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's `u - r + m < 0` overflow test, on the unsigned type.
            const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(t) >= 0) {
                return r;
            }
        }
    }

    int64_t nextLong() {
        const auto hi = static_cast<uint64_t>(static_cast<int64_t>(next(32)));
        const auto lo = static_cast<uint64_t>(static_cast<int64_t>(next(32)));
        return static_cast<int64_t>((hi << 32) + lo);
    }

    /** Same byte order as java.util.Random.nextBytes. */
    void nextBytes(std::vector<uint8_t>& bytes) {
        for (size_t i = 0; i < bytes.size();) {
            auto rnd = static_cast<uint32_t>(nextInt());
            for (size_t n = std::min<size_t>(bytes.size() - i, 4); n-- > 0; rnd >>= 8) {
                bytes[i++] = static_cast<uint8_t>(rnd);
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Equivalent of java.math.BigInteger(numBits, rnd): a uniformly random value in [0, 2^numBits). */
BigInt randomBigInt(int numBits, JavaRandom& rnd) {
    const auto numBytes = static_cast<size_t>((numBits + 7) / 8);
    std::vector<uint8_t> randomBits(numBytes, 0);
    if (numBytes > 0) {
        rnd.nextBytes(randomBits);
        const int excessBits = static_cast<int>(8 * numBytes) - numBits;
        randomBits[0] = static_cast<uint8_t>(randomBits[0] & ((1 << (8 - excessBits)) - 1));
    }
    return BigInt::fromBigEndianBytes(randomBits);
}

/**
 * Returns the bitwise AND of all integers from m to n inclusive.
 *
 * Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some
 * number in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary
 * (the lower bits all flip somewhere between them, and the first differing bit position forces everything
 * below it to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal,
 * then put the zeros back.
 *
 * Needs 0 <= M <= N (otherwise std::invalid_argument). Supported range: any non-negative
 * int64_t; see rangeBitwiseAnd(const BigInt&, const BigInt&) for arbitrarily large integers. Never
 * loops over the range itself.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
int64_t rangeBitwiseAnd(int64_t m, int64_t n) {
    if (m < 0 || m > n) {
        throw std::invalid_argument("need 0 <= M <= N");
    }
    int shift = 0;
    while (m != n) {
        m >>= 1;
        n >>= 1;
        shift++;
    }
    return m << shift;
}

/**
 * Same as rangeBitwiseAnd(int64_t, int64_t) for arbitrarily large non-negative integers (the Python version
 * works on unbounded integers).
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1) extra big-integer temporaries
 */
BigInt rangeBitwiseAnd(BigInt m, BigInt n) {
    if (m.signum() < 0 || m.compareTo(n) > 0) {
        throw std::invalid_argument("need 0 <= M <= N");
    }
    int shift = 0;
    while (!(m == n)) {
        m = m.shiftRight(1);
        n = n.shiftRight(1);
        shift++;
    }
    return m.shiftLeft(shift);
}

/**
 * Independent method: Brian Kernighan's trick n & (n - 1) clears the lowest set bit; clearing the lowest
 * set bits of N until it is no longer above M leaves exactly the common prefix.
 *
 * Supported range: non-negative int64_t.
 */
int64_t rangeBitwiseAndKernighan(int64_t m, int64_t n) {
    if (m < 0 || m > n) {
        throw std::invalid_argument("need 0 <= M <= N");
    }
    while (n > m) {
        n &= n - 1;
    }
    return n;
}

/** BigInt variant of rangeBitwiseAndKernighan(int64_t, int64_t). */
BigInt rangeBitwiseAndKernighan(BigInt m, BigInt n) {
    if (m.signum() < 0 || m.compareTo(n) > 0) {
        throw std::invalid_argument("need 0 <= M <= N");
    }
    while (n.compareTo(m) > 0) {
        n = n.bitAnd(n.subtract(BigInt::one()));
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

BigInt big(int64_t v) {
    return BigInt::valueOf(v);
}

BigInt pow2(int e) {
    return BigInt::one().shiftLeft(e);
}

int64_t direct(int64_t m, int64_t n) {
    int64_t acc = m;
    for (int64_t v = m + 1; v <= n; v++) {
        acc &= v;
    }
    return acc;
}

BigInt directBig(const BigInt& m, const BigInt& n) {
    BigInt acc = m;
    for (BigInt v = m.add(BigInt::one()); v.compareTo(n) <= 0; v = v.add(BigInt::one())) {
        acc = acc.bitAnd(v);
    }
    return acc;
}

}  // namespace

int main() {
    const std::vector<std::array<int64_t, 2>> ranges = {{5, 7}, {0, 0}, {5, 5}, {12, 15}, {1, 2}, {6, 7}, {26, 30}, {0, 1000}, {8, 15}, {8, 16}};
    const std::vector<int64_t> expected = {4, 0, 5, 12, 0, 6, 24, 0, 8, 0};
    int number = 0;
    for (size_t i = 0; i < ranges.size(); i++) {
        number++;
        const int64_t m = ranges[i][0];
        const int64_t n = ranges[i][1];
        const int64_t result = rangeBitwiseAnd(m, n);
        check(number, result == expected[i], std::format("M={}, N={} | Expected: {}, Got: {}", m, n, expected[i], result));
    }

    number++;
    std::string firstBad;
    bool haveBad = false;
    for (int64_t m = 0; m < 130 && !haveBad; m++) {
        for (int64_t n = m; n < 140; n++) {
            if (rangeBitwiseAnd(m, n) != direct(m, n)) {
                firstBad = std::format("({}, {})", m, n);
                haveBad = true;
                break;
            }
        }
    }
    check(number, !haveBad,
          "every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: " + (haveBad ? firstBad : std::string("null")));

    number++;
    JavaRandom rng(130);
    int bad = 0;
    for (int round = 0; round < 600; round++) {
        const int mBits = 1 + rng.nextInt(80);
        const BigInt m = randomBigInt(mBits, rng);
        const int extraBits = rng.nextInt(81);
        const BigInt n = m.add(randomBigInt(extraBits, rng));
        const BigInt result = rangeBitwiseAnd(m, n);
        bool ok = result == rangeBitwiseAndKernighan(m, n);
        if (ok && n.subtract(m).compareTo(big(2000)) <= 0) {
            ok = directBig(m, n) == result;
        }
        if (!ok) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, "
                                        "and equals the direct AND when the range is short | Bad: {}", bad));

    number++;
    const bool huge = rangeBitwiseAnd(pow2(70).add(big(5)), pow2(70).add(big(9))) == pow2(70)
            && rangeBitwiseAnd(pow2(70).add(big(4)), pow2(70).add(big(5))) == pow2(70).add(big(4))
            && rangeBitwiseAnd(pow2(62).subtract(big(3)), pow2(62).add(big(9))).signum() == 0
            && rangeBitwiseAnd(pow2(100), pow2(100)) == pow2(100)
            && rangeBitwiseAnd(BigInt::one(), BigInt::pow(10, 30)).signum() == 0;
    check(number, huge, "huge ranges that cannot be looped over: a shared prefix survives, "
                        "a range crossing a power of two gives 0");

    number++;
    const std::vector<std::array<int64_t, 2>> badInputs = {{5, 3}, {-1, 4}, {-5, -2}};
    int accepted = 0;
    for (const auto& input : badInputs) {
        try {
            rangeBitwiseAnd(input[0], input[1]);
            accepted++;
        } catch (const std::invalid_argument&) {
            // expected
        }
        try {
            rangeBitwiseAnd(big(input[0]), big(input[1]));
            accepted++;
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted == 0, std::format("M > N and negative inputs raise IllegalArgumentException (long and BigInteger) | Accepted: {}", accepted));

    number++;
    const int64_t top = INT64_MAX;
    check(number, rangeBitwiseAnd(top - 3, top) == top - 3 && rangeBitwiseAnd(top - 4, top) == top - 7
                  && rangeBitwiseAnd(int64_t{1} << 62, top) == (int64_t{1} << 62) && rangeBitwiseAnd(0, top) == 0
                  && rangeBitwiseAnd(top, top) == top,
          "long extremes near Long.MAX_VALUE keep their common prefix without overflow");

    number++;
    bad = 0;
    for (int round = 0; round < 2000; round++) {
        const uint64_t a = static_cast<uint64_t>(rng.nextLong()) >> (1 + rng.nextInt(63));
        const auto m = static_cast<int64_t>(a);
        const uint64_t b = static_cast<uint64_t>(rng.nextLong()) >> (1 + rng.nextInt(63));
        // Java's m + b wraps; a wrapped (negative) sum means n < m, which is replaced by Long.MAX_VALUE.
        const uint64_t sum = a + b;
        const int64_t n = sum > static_cast<uint64_t>(INT64_MAX) ? INT64_MAX : static_cast<int64_t>(sum);
        const int64_t result = rangeBitwiseAnd(m, n);
        if (result != rangeBitwiseAndKernighan(m, n) || !(big(result) == rangeBitwiseAnd(big(m), big(n)))) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("2000 seeded random 63-bit ranges: long shift, long Kernighan and BigInteger versions agree | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
