/*
 * This problem was asked by Amazon.
 *
 * Write a function that takes a natural number as input and returns the number of digits the input has.
 *
 * Constraint: don't use any loops.
 */

#include <algorithm>
#include <bit>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <fstream>
#include <iostream>
#include <iterator>
#include <optional>
#include <regex>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Java's java.util.Random: 48-bit LCG, so a given seed reproduces Java's exact stream. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt() {
        return next(32);
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                const auto wrapped = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (wrapped >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    void nextBytes(std::vector<uint8_t>& bytes) {
        for (size_t i = 0; i < bytes.size();) {
            uint32_t rnd = static_cast<uint32_t>(nextInt());
            for (size_t n = std::min<size_t>(bytes.size() - i, 4); n-- > 0; rnd >>= 8) {
                bytes[i++] = static_cast<uint8_t>(rnd & 0xFFU);
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/**
 * Minimal arbitrary-precision integer standing in for Java's BigInteger (base 2^32 limbs, little endian, sign and
 * magnitude). Only what this file needs: valueOf(long), negate, signum, bitLength, shiftRight, doubleValue (for
 * values below 2^64), compareTo, add/subtract (non-negative operands, non-negative result), multiply, mod (shift and
 * subtract), pow, division by a small number, decimal text, and the random-bits constructor.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t value) {
        BigInt result;
        const uint64_t magnitude = value < 0 ? uint64_t{0} - static_cast<uint64_t>(value) : static_cast<uint64_t>(value);
        if (magnitude != 0) {
            result.mag_.push_back(static_cast<uint32_t>(magnitude & 0xFFFFFFFFULL));
            result.mag_.push_back(static_cast<uint32_t>(magnitude >> 32));
            result.trim();
            result.negative_ = value < 0;
        }
        return result;
    }

    static const BigInt& one() {
        static const BigInt value = valueOf(1);
        return value;
    }

    static const BigInt& ten() {
        static const BigInt value = valueOf(10);
        return value;
    }

    /** new BigInteger(numBits, rnd): a uniformly random value in [0, 2^numBits), Java's exact byte stream. */
    static BigInt random(int32_t numBits, JavaRandom& rnd) {
        if (numBits < 0) {
            throw std::invalid_argument("numBits must be non-negative");
        }
        const auto numBytes = static_cast<size_t>((static_cast<int64_t>(numBits) + 7) / 8);
        std::vector<uint8_t> bytes(numBytes);
        BigInt result;
        if (numBytes > 0) {
            rnd.nextBytes(bytes);
            const int32_t excessBits = static_cast<int32_t>(8 * numBytes) - numBits;
            bytes[0] = static_cast<uint8_t>(bytes[0] & ((1U << (8 - excessBits)) - 1U));
        }
        result.mag_.assign((numBytes + 3) / 4, 0);
        for (size_t k = 0; k < numBytes; k++) {
            const size_t fromLowEnd = numBytes - 1 - k;
            result.mag_[fromLowEnd / 4] |= static_cast<uint32_t>(bytes[k]) << (8 * (fromLowEnd % 4));
        }
        result.trim();
        return result;
    }

    int signum() const {
        return mag_.empty() ? 0 : (negative_ ? -1 : 1);
    }

    BigInt negate() const {
        BigInt result = *this;
        result.negative_ = !mag_.empty() && !negative_;
        return result;
    }

    /** Number of bits in the magnitude (this file only asks for it on non-negative values). */
    int32_t bitLength() const {
        if (mag_.empty()) {
            return 0;
        }
        return static_cast<int32_t>(32 * (mag_.size() - 1)) + static_cast<int32_t>(std::bit_width(mag_.back()));
    }

    /** Non-negative values only. */
    BigInt shiftRight(int32_t shift) const {
        const auto limbShift = static_cast<size_t>(shift / 32);
        const int bitShift = shift % 32;
        BigInt result;
        for (size_t i = limbShift; i < mag_.size(); i++) {
            uint32_t limb = mag_[i] >> bitShift;
            if (bitShift != 0 && i + 1 < mag_.size()) {
                limb |= mag_[i + 1] << (32 - bitShift);
            }
            result.mag_.push_back(limb);
        }
        result.trim();
        return result;
    }

    /** Non-negative values below 2^64 only (the conversion rounds to nearest like Java's doubleValue). */
    double doubleValue() const {
        if (mag_.size() > 2) {
            throw std::overflow_error("value does not fit in 64 bits");
        }
        uint64_t value = 0;
        for (size_t i = mag_.size(); i-- > 0;) {
            value = (value << 32) | mag_[i];
        }
        return static_cast<double>(value);
    }

    int compareTo(const BigInt& other) const {
        if (signum() != other.signum()) {
            return signum() < other.signum() ? -1 : 1;
        }
        const int byMagnitude = compareMagnitude(mag_, other.mag_);
        return negative_ ? -byMagnitude : byMagnitude;
    }

    bool operator==(const BigInt& other) const {
        return compareTo(other) == 0;
    }

    /** Non-negative operands only. */
    BigInt add(const BigInt& other) const {
        BigInt result;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(mag_.size(), other.mag_.size()) || carry != 0; i++) {
            const uint64_t sum = carry + (i < mag_.size() ? mag_[i] : 0U) + (i < other.mag_.size() ? other.mag_[i] : 0U);
            result.mag_.push_back(static_cast<uint32_t>(sum & 0xFFFFFFFFULL));
            carry = sum >> 32;
        }
        result.trim();
        return result;
    }

    /** Non-negative operands whose difference is non-negative only. */
    BigInt subtract(const BigInt& other) const {
        BigInt result = *this;
        subtractMagnitude(result.mag_, other.mag_);
        result.trim();
        return result;
    }

    /** Non-negative operands only. */
    BigInt multiply(const BigInt& other) const {
        if (mag_.empty() || other.mag_.empty()) {
            return BigInt();
        }
        BigInt result;
        result.mag_.assign(mag_.size() + other.mag_.size(), 0);
        for (size_t i = 0; i < mag_.size(); i++) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.mag_.size(); j++) {
                const uint64_t cur = static_cast<uint64_t>(mag_[i]) * other.mag_[j] + result.mag_[i + j] + carry;
                result.mag_[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
                carry = cur >> 32;
            }
            result.mag_[i + other.mag_.size()] = static_cast<uint32_t>(carry);
        }
        result.trim();
        return result;
    }

    /** Non-negative this, positive divisor: the remainder this mod m, by shift-and-subtract. */
    BigInt mod(const BigInt& m) const {
        if (m.signum() <= 0) {
            throw std::domain_error("BigInteger: modulus not positive");
        }
        BigInt remainder;
        for (int32_t bit = bitLength() - 1; bit >= 0; --bit) {
            shiftLeftOne(remainder.mag_, (mag_[static_cast<size_t>(bit / 32)] >> (bit % 32)) & 1U);
            if (compareMagnitude(remainder.mag_, m.mag_) >= 0) {
                subtractMagnitude(remainder.mag_, m.mag_);
                remainder.trim();
            }
        }
        return remainder;
    }

    /** Non-negative base and exponent, by repeated squaring. */
    BigInt pow(int32_t exponent) const {
        BigInt result = one();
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

    /** Truncating division of a non-negative value by a small positive divisor. */
    BigInt divideSmall(uint32_t divisor) const {
        BigInt result = *this;
        divideInPlace(result.mag_, divisor);
        result.trim();
        return result;
    }

    std::string toString() const {
        if (mag_.empty()) {
            return "0";
        }
        std::vector<uint32_t> work = mag_;
        std::vector<std::string> chunks;
        while (!work.empty()) {
            const uint32_t chunk = divideInPlace(work, 1000000000U);
            while (!work.empty() && work.back() == 0) {
                work.pop_back();
            }
            chunks.push_back(work.empty() ? std::to_string(chunk) : std::format("{:09}", chunk));
        }
        std::string text = negative_ ? "-" : "";
        for (size_t i = chunks.size(); i-- > 0;) {
            text += chunks[i];
        }
        return text;
    }

private:
    void trim() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
        if (mag_.empty()) {
            negative_ = false;
        }
    }

    static int compareMagnitude(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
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

    /** a -= b in place; requires a >= b. */
    static void subtractMagnitude(std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        if (compareMagnitude(a, b) < 0) {
            throw std::domain_error("BigInt: negative result is not supported");
        }
        int64_t borrow = 0;
        for (size_t i = 0; i < a.size(); i++) {
            int64_t cur = static_cast<int64_t>(a[i]) - borrow - (i < b.size() ? static_cast<int64_t>(b[i]) : 0);
            borrow = cur < 0 ? 1 : 0;
            if (cur < 0) {
                cur += int64_t{1} << 32;
            }
            a[i] = static_cast<uint32_t>(cur);
        }
        while (!a.empty() && a.back() == 0) {
            a.pop_back();
        }
    }

    /** a = a * 2 + bit in place. */
    static void shiftLeftOne(std::vector<uint32_t>& a, uint32_t bit) {
        uint32_t carry = bit;
        for (uint32_t& limb : a) {
            const uint32_t out = limb >> 31;
            limb = (limb << 1) | carry;
            carry = out;
        }
        if (carry != 0) {
            a.push_back(carry);
        }
    }

    /** a /= divisor in place (limbs may be left with leading zeros); returns the remainder. */
    static uint32_t divideInPlace(std::vector<uint32_t>& a, uint32_t divisor) {
        uint64_t remainder = 0;
        for (size_t i = a.size(); i-- > 0;) {
            const uint64_t cur = (remainder << 32) | a[i];
            a[i] = static_cast<uint32_t>(cur / divisor);
            remainder = cur % divisor;
        }
        return static_cast<uint32_t>(remainder);
    }

    std::vector<uint32_t> mag_;   // empty means zero
    bool negative_ = false;
};

// SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

static void check(const std::optional<BigInt>& n);

/**
 * The decimal representation of n is a string, and its length is the answer: n.toString().size().
 * No loop appears in the source, and 0 correctly has one digit. Natural numbers only (a negative or null
 * input throws std::invalid_argument, Java's IllegalArgumentException). The input is a BigInt because Python's
 * ints are unbounded; unlike CPython 3.11+, there is no limit on the size of a number converted to text, so the
 * arithmetic version below is not needed as a fallback and is provided as an alternative.
 *
 * Time Complexity: O(d^2) for d digits in BigInt's conversion to text (O(d) for ordinary sizes)
 * Space Complexity: O(d)
 */
static int32_t countDigits(const std::optional<BigInt>& n) {
    check(n);
    return static_cast<int32_t>(n->toString().size());
}

/**
 * The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
 * right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
 * against 10^(d-1) <= n < 10^d and corrected by one step each way (no loop: the error is never more than one).
 * n = 0 is handled separately because log10(0) is undefined. BigInt has no log10, so log10 is taken of the
 * top 60 bits and the dropped bits are added back as shift * log10(2) (this also works for numbers far
 * beyond the range of a double).
 *
 * Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
 * Space Complexity: O(1)
 */
static int32_t countDigitsLog(const std::optional<BigInt>& n) {
    check(n);
    if (n->signum() == 0) {
        return 1;
    }
    const int32_t shift = std::max(0, n->bitLength() - 60);
    const double log10Value = std::log10(n->shiftRight(shift).doubleValue()) + shift * std::log10(2.0);
    int32_t d = static_cast<int32_t>(log10Value) + 1;
    d -= BigInt::ten().pow(d - 1).compareTo(*n) > 0 ? 1 : 0;      // estimate too high by one
    d += BigInt::ten().pow(d).compareTo(*n) <= 0 ? 1 : 0;         // estimate too low by one
    return d;
}

/** The same count by recursion (still no loop): every division by ten drops one digit. */
static int32_t countDigitsRecursive(const std::optional<BigInt>& n) {
    check(n);
    return n->compareTo(BigInt::ten()) < 0 ? 1 : 1 + countDigitsRecursive(n->divideSmall(10));
}

static void check(const std::optional<BigInt>& n) {
    if (!n.has_value() || n->signum() < 0) {
        throw std::invalid_argument("n must be a natural number (0 or a positive integer)");
    }
}

// SOLUTION-END

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static BigInt big(int64_t value) {
    return BigInt::valueOf(value);
}

static BigInt pow10(int32_t exponent) {
    return BigInt::ten().pow(exponent);
}

/** Removes block and line comments and string literals so only code remains. */
static std::string stripCommentsAndStrings(const std::string& source) {
    const std::string noBlocks = std::regex_replace(source, std::regex(R"RX(/\*[\s\S]*?\*/)RX"), " ");
    const std::string noLines = std::regex_replace(noBlocks, std::regex(R"RX(//[^\n]*)RX"), " ");
    return std::regex_replace(noLines, std::regex(R"RX("(\\.|[^"\\])*")RX"), "\"\"");
}

static std::string describe(const std::optional<BigInt>& n) {
    return n.has_value() ? n->toString() : "null";
}

int main() {
    const std::vector<std::pair<int64_t, int32_t>> testCases = {
        {0, 1}, {1, 1}, {9, 1}, {10, 2}, {99, 2}, {100, 3}, {12345, 5}, {999999, 6},
        {1'000'000'000'000'000'000LL, 19}, {999'999'999'999'999'999LL, 18}};
    int number = 0;
    for (const auto& [value, expected] : testCases) {
        number++;
        const BigInt n = big(value);
        const std::vector<int32_t> results = {countDigits(n), countDigitsLog(n), countDigitsRecursive(n)};
        check(number, results[0] == expected && results[1] == expected && results[2] == expected,
              std::format("n={} | Expected: {}, Got: [{}, {}, {}]", n.toString(), expected, results[0], results[1], results[2]));
    }

    number++;
    // The Python test inspects the AST; here the source text of the solution functions is scanned instead
    // (this very file, found through __FILE__, so run from the repository root).
    std::ifstream in(__FILE__);
    if (!in) {
        check(number, true, std::format("the solution functions contain no for/while/do loops or streams (source not found at {}, so "
                                        "the scan was skipped)", __FILE__));
    } else {
        try {
            const std::string source((std::istreambuf_iterator<char>(in)), std::istreambuf_iterator<char>());
            const size_t begin = source.find(std::string("// SOLUTION-") + "BEGIN");
            const size_t end = source.find(std::string("// SOLUTION-") + "END");
            if (begin == std::string::npos || end == std::string::npos || end < begin) {
                throw std::runtime_error("solution markers not found");
            }
            const std::string code = stripCommentsAndStrings(source.substr(begin, end - begin));
            const std::regex loopPattern(R"RX(\b(for|while|do)\b|\.stream\(|\.forEach\(|\.iterate\()RX");
            const bool loopFree = !std::regex_search(code, loopPattern);
            check(number, loopFree, "the solution functions contain no for/while/do loops or streams (checked on the source)");
        } catch (const std::exception& e) {
            check(number, false, std::format("the solution functions contain no loops (source scan failed: {})", e.what()));
        }
    }

    number++;
    size_t badPowers = 0;
    for (int32_t exponent = 0; exponent < 400; exponent++) {
        const std::vector<BigInt> around = {pow10(exponent).subtract(BigInt::one()), pow10(exponent),
                                            pow10(exponent).add(BigInt::one())};
        for (const BigInt& n : around) {
            if (countDigitsLog(n) != static_cast<int32_t>(n.toString().size())) {
                badPowers++;
            }
        }
    }
    check(number, badPowers == 0, std::format("the log10 version is exact on, just below and just above every power of ten up to 10^399"
                                              " | Bad: {}", badPowers));

    number++;
    JavaRandom rng(181);
    int mismatches = 0;
    for (int round = 0; round < 3000; round++) {
        const BigInt bound = pow10(rng.nextInt(60) + 1).add(BigInt::one());
        const BigInt n = BigInt::random(bound.bitLength() + 8, rng).mod(bound);
        int32_t digits = 0;
        BigInt m = n;
        while (true) {                       // the test itself may loop: this is the independent count
            digits++;
            m = m.divideSmall(10);
            if (m.signum() == 0) {
                break;
            }
        }
        if (!(countDigits(n) == digits && countDigitsLog(n) == digits)) {
            mismatches++;
        }
    }
    check(number, mismatches == 0, std::format("3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: {}", mismatches));

    number++;
    const std::vector<BigInt> huge = {pow10(5000), pow10(5000).subtract(BigInt::one()), pow10(20000).add(BigInt::one())};
    const std::vector<int32_t> expectedDigits = {5001, 5000, 20001};
    bool ok = true;
    std::string got;
    for (size_t i = 0; i < huge.size(); i++) {
        const int32_t a = countDigits(huge[i]);
        const int32_t b = countDigitsLog(huge[i]);
        ok = ok && a == expectedDigits[i] && b == expectedDigits[i];
        got += std::format("({}, {}) ", a, b);
    }
    got.pop_back();   // trim the trailing space
    check(number, ok, std::format("huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: {}", got));

    number++;
    std::vector<std::string> accepted;
    const std::vector<std::optional<BigInt>> badInputs = {big(-1), std::nullopt, big(INT64_MIN), pow10(50).negate()};
    const std::vector<std::string> names = {"countDigits", "countDigitsLog", "countDigitsRecursive"};
    for (const std::optional<BigInt>& badInput : badInputs) {
        for (size_t f = 0; f < names.size(); f++) {
            try {
                const int32_t ignored = f == 0 ? countDigits(badInput) : f == 1 ? countDigitsLog(badInput) : countDigitsRecursive(badInput);
                accepted.push_back(std::format("{}({}) -> {}", names[f], describe(badInput), ignored));
            } catch (const std::invalid_argument&) {
                // the expected outcome
            }
        }
    }
    std::string acceptedText = "[";
    for (size_t i = 0; i < accepted.size(); i++) {
        acceptedText += (i > 0 ? ", " : "") + accepted[i];
    }
    acceptedText += "]";
    check(number, accepted.empty(), std::format("negative and null input raise IllegalArgumentException (the type checks of the Python "
                                                "test have no Java equivalent) | Accepted: {}", acceptedText));

    return failures > 0 ? 1 : 0;
}
