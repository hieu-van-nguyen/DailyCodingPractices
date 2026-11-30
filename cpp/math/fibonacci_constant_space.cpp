/*
 * This problem was asked by Apple.
 *
 * Implement the function fib(n), which returns the nth number in the
 * Fibonacci sequence, using only O(1) space.
 */

#include <algorithm>
#include <bit>
#include <cmath>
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
 * java.math.BigInteger. Only what this file needs: add, subtract (a >= b), multiply (schoolbook), shift left by
 * one, bitLength, equality, toString. Fibonacci numbers and every intermediate value here are non-negative.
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

    bool operator==(const BigInt& o) const { return limbs_ == o.limbs_; }

    BigInt operator+(const BigInt& o) const {
        BigInt result;
        result.limbs_.reserve(std::max(limbs_.size(), o.limbs_.size()) + 1);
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

    /** Requires *this >= o. */
    BigInt operator-(const BigInt& o) const {
        BigInt result = *this;
        int64_t borrow = 0;
        for (size_t i = 0; i < result.limbs_.size(); ++i) {
            int64_t cur = static_cast<int64_t>(result.limbs_[i]) - borrow - (i < o.limbs_.size() ? o.limbs_[i] : 0);
            borrow = 0;
            if (cur < 0) {
                cur += int64_t{1} << 32;
                borrow = 1;
            }
            result.limbs_[i] = static_cast<uint32_t>(cur);
        }
        if (borrow != 0 || o.limbs_.size() > result.limbs_.size()) {
            throw std::underflow_error("negative result");
        }
        result.trim();
        return result;
    }

    BigInt operator*(const BigInt& o) const {
        if (limbs_.empty() || o.limbs_.empty()) {
            return BigInt();
        }
        BigInt result;
        result.limbs_.assign(limbs_.size() + o.limbs_.size(), 0);
        for (size_t i = 0; i < limbs_.size(); ++i) {
            uint64_t carry = 0;
            const uint64_t ai = limbs_[i];
            for (size_t j = 0; j < o.limbs_.size(); ++j) {
                const uint64_t cur = result.limbs_[i + j] + ai * o.limbs_[j] + carry;
                result.limbs_[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFU);
                carry = cur >> 32;
            }
            result.limbs_[i + o.limbs_.size()] = static_cast<uint32_t>(carry);
        }
        result.trim();
        return result;
    }

    BigInt shiftLeft1() const {
        BigInt result;
        result.limbs_.reserve(limbs_.size() + 1);
        uint32_t carry = 0;
        for (uint32_t limb : limbs_) {
            result.limbs_.push_back((limb << 1) | carry);
            carry = limb >> 31;
        }
        if (carry != 0) {
            result.limbs_.push_back(carry);
        }
        return result;
    }

    /** BigInteger.bitLength() for a non-negative value. */
    size_t bitLength() const {
        if (limbs_.empty()) {
            return 0;
        }
        return (limbs_.size() - 1) * 32 + static_cast<size_t>(std::bit_width(limbs_.back()));
    }

    std::string toString() const {
        if (limbs_.empty()) {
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
};

/**
 * Keep just the last two numbers and slide them forward, so memory use is two integers however large n is (no
 * list, no recursion stack, no memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
 * BigInts because Fibonacci numbers outgrow an int64 after fib(92).
 *
 * Time Complexity: O(n) additions
 * Space Complexity: O(1) (the numbers themselves grow, but only two are held)
 *
 * Throws std::invalid_argument for negative n.
 */
static BigInt fib(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    BigInt previous;
    BigInt current(1);
    for (int32_t i = 0; i < n; ++i) {
        BigInt next = previous + current;
        previous = std::move(current);
        current = std::move(next);
    }
    return previous;
}

/**
 * O(log n) steps, still O(1) extra space. Uses the identities
 * F(2k) = F(k) * (2 * F(k + 1) - F(k)) and F(2k + 1) = F(k)^2 + F(k + 1)^2
 * and walks the bits of n from the most significant down: the pair (F(k), F(k + 1)) is doubled for every bit,
 * then advanced by one when that bit is 1.
 *
 * Time Complexity: O(log n) multiplications
 * Space Complexity: O(1)
 *
 * Throws std::invalid_argument for negative n.
 */
static BigInt fibFastDoubling(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    BigInt a;                                                       // F(0)
    BigInt b(1);                                                    // F(1)
    for (int bit = 31 - std::countl_zero(static_cast<uint32_t>(n)); bit >= 0; --bit) {
        BigInt doubled = a * (b.shiftLeft1() - a);                  // F(2k)
        BigInt doubledPlusOne = a * a + b * b;                      // F(2k + 1)
        a = std::move(doubled);
        b = std::move(doubledPlusOne);
        if (((n >> bit) & 1) == 1) {
            BigInt sum = a + b;
            a = std::move(b);
            b = std::move(sum);
        }
    }
    return a;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// List<Integer>.toString() equivalent: [a, b, c]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::pair<int64_t, int64_t>> known = {{0, 0}, {1, 1}, {2, 1}, {3, 2}, {10, 55}, {20, 6765},
                                                            {50, 12586269025LL}, {90, 2880067194370816120LL}};
    int number = 0;
    for (const auto& pair : known) {
        ++number;
        const BigInt result = fib(static_cast<int32_t>(pair.first));
        check(number, result == BigInt(static_cast<uint64_t>(pair.second)),
              std::format("fib({}) | Expected: {}, Got: {}", pair.first, pair.second, result.toString()));
    }

    ++number;
    std::vector<BigInt> sequence(301);
    sequence[0] = BigInt();
    sequence[1] = BigInt(1);
    for (size_t i = 2; i <= 300; ++i) {
        sequence[i] = sequence[i - 1] + sequence[i - 2];          // an array-based reference
    }
    std::vector<int32_t> bad;
    for (int32_t n = 0; n <= 300; ++n) {
        if (!(fib(n) == sequence[static_cast<size_t>(n)]) || !(fibFastDoubling(n) == sequence[static_cast<size_t>(n)])) {
            bad.push_back(n);
        }
    }
    const std::vector<int32_t> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(number, bad.empty(), "both versions match an array-built sequence for n = 0..300 | Bad: " + fmt(badHead));

    ++number;
    check(number, fib(20000) == fibFastDoubling(20000), "the loop and fast doubling agree at n = 20000");

    ++number;
    const int32_t n = 1'000'000;
    const BigInt value = fibFastDoubling(n);
    // Binet's formula gives the digit count without converting the huge integer to text:
    // F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
    const int32_t digits = static_cast<int32_t>(static_cast<double>(n) * std::log10((1 + std::sqrt(5.0)) / 2) -
                                                std::log10(std::sqrt(5.0))) + 1;
    const double estimatedDigits = static_cast<double>(value.bitLength()) * std::log10(2.0);
    const bool ok = digits == 208988 && std::abs(estimatedDigits - digits) < 1.5;
    check(number, ok,
          std::format("fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula"
                      " | Digits: {}",
                      digits));

    ++number;
    try {
        fib(-1);
        check(number, false, "negative n | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "negative n raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
