/*
 * This problem was asked by ContextLogic.
 *
 * Implement division of two positive integers without using the division,
 * multiplication, or modulus operators. Return the quotient as an integer,
 * ignoring the remainder.
 *
 * This problem was asked by Nextdoor.
 *
 * Implement integer division without using the division operator.
 *
 * Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
 *
 * For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
 *
 * Bonus: Can you do it in O(log n) time?
 *
 * (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
 * divideWithRemainder below solves the second prompt and returns the pair as a two-element array.)
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** java.util.Random's exact 48-bit LCG, so the seeded streams match the Java test. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : state((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Random.nextInt(). */
    int32_t nextInt() {
        return next(32);
    }

    /** Random.nextInt(bound), bound > 0. */
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test it unsigned.
        for (int32_t u = r;;) {
            r = u % bound;
            uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
                return r;
            }
            u = next(31);
        }
    }

    /** Random.nextBytes: four bytes per nextInt(), least significant first. */
    std::vector<uint8_t> nextBytes(size_t length) {
        std::vector<uint8_t> bytes(length);
        for (size_t i = 0; i < length;) {
            uint32_t word = static_cast<uint32_t>(nextInt());
            for (size_t n = std::min<size_t>(length - i, 4); n-- > 0; word >>= 8) {
                bytes[i++] = static_cast<uint8_t>(word);
            }
        }
        return bytes;
    }

private:
    static constexpr uint64_t kMask = (static_cast<uint64_t>(1) << 48) - 1;

    uint64_t state;

    int32_t next(int bits) {
        state = (state * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(state >> (48 - bits)));
    }
};

/**
 * Minimal in-file stand-in for java.math.BigInteger: sign + magnitude in base 2^32 (little endian limbs),
 * schoolbook add/subtract/multiply and Knuth's algorithm D for the reference divideAndRemainder (the
 * independent oracle the tests compare against). Bit operations (shiftLeft, bitLength, testBit, setBit) are
 * for non-negative values only.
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

    /** Parses a non-negative decimal string (like new BigInteger(String)). */
    static BigInt parse(const std::string& digits) {
        BigInt result;
        for (char c : digits) {
            if (c < '0' || c > '9') {
                throw std::invalid_argument("not a decimal digit");
            }
            result = result.multiply(of(10)).add(of(c - '0'));
        }
        return result;
    }

    /** new BigInteger(numBits, rnd): a uniformly random value in [0, 2^numBits), drawn exactly like Java does. */
    static BigInt random(int32_t numBits, JavaRandom& rnd) {
        size_t numBytes = (static_cast<size_t>(numBits) + 7) / 8;
        std::vector<uint8_t> bytes = rnd.nextBytes(numBytes);
        if (numBytes > 0) {
            int excessBits = static_cast<int>(8 * numBytes) - numBits;
            bytes[0] = static_cast<uint8_t>(bytes[0] & ((1 << (8 - excessBits)) - 1));
        }
        Limbs limbs((numBytes + 3) / 4, 0U);
        for (size_t i = 0; i < numBytes; ++i) {
            size_t bitPosition = 8 * (numBytes - 1 - i);   // bytes[0] is the most significant
            limbs[bitPosition / 32] |= static_cast<uint32_t>(bytes[i]) << (bitPosition % 32);
        }
        return make(std::move(limbs), false);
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

    BigInt setBit(int32_t n) const {
        requireNonNegative();
        Limbs result = limbs;
        size_t index = static_cast<size_t>(n) / 32;
        if (result.size() <= index) {
            result.resize(index + 1, 0U);
        }
        result[index] |= static_cast<uint32_t>(1) << (static_cast<unsigned>(n) % 32);
        return make(std::move(result), false);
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
        requireNonNegative();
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

    /** Reference division (Java semantics: quotient truncates toward zero, remainder has the dividend's sign). */
    std::array<BigInt, 2> divideAndRemainder(const BigInt& divisor) const {
        if (divisor.limbs.empty()) {
            throw std::domain_error("BigInteger divide by zero");
        }
        auto [quotient, remainder] = divideMagnitude(limbs, divisor.limbs);
        return {make(std::move(quotient), negative != divisor.negative), make(std::move(remainder), negative)};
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

    /** Knuth, TAOCP vol. 2, 4.3.1 algorithm D: {quotient, remainder} of magnitudes, v non-empty. */
    static std::pair<Limbs, Limbs> divideMagnitude(const Limbs& u, const Limbs& v) {
        if (compareMagnitude(u, v) < 0) {
            return {Limbs{}, u};
        }
        if (v.size() == 1) {
            Limbs quotient(u.size(), 0U);
            uint64_t remainder = 0;
            for (size_t i = u.size(); i-- > 0;) {
                uint64_t current = (remainder << 32) | u[i];
                quotient[i] = static_cast<uint32_t>(current / v[0]);
                remainder = current % v[0];
            }
            return {quotient, remainder != 0 ? Limbs{static_cast<uint32_t>(remainder)} : Limbs{}};
        }
        const size_t n = v.size();
        const size_t m = u.size() - n;
        const unsigned shift = static_cast<unsigned>(std::countl_zero(v.back()));
        // Normalize so the top limb of the divisor has its high bit set.
        Limbs vn(n);
        Limbs un(u.size() + 1);
        for (size_t i = n; i-- > 0;) {
            vn[i] = (v[i] << shift) | (shift != 0 && i > 0 ? v[i - 1] >> (32 - shift) : 0U);
        }
        un[u.size()] = shift != 0 ? u.back() >> (32 - shift) : 0U;
        for (size_t i = u.size(); i-- > 0;) {
            un[i] = (u[i] << shift) | (shift != 0 && i > 0 ? u[i - 1] >> (32 - shift) : 0U);
        }
        constexpr uint64_t base = static_cast<uint64_t>(1) << 32;
        Limbs quotient(m + 1, 0U);
        for (size_t j = m + 1; j-- > 0;) {
            uint64_t numerator = (static_cast<uint64_t>(un[j + n]) << 32) | un[j + n - 1];
            uint64_t qhat = numerator / vn[n - 1];
            uint64_t rhat = numerator % vn[n - 1];
            while (qhat >= base || qhat * vn[n - 2] > ((rhat << 32) | un[j + n - 2])) {
                --qhat;
                rhat += vn[n - 1];
                if (rhat >= base) {
                    break;
                }
            }
            // Multiply and subtract: un[j .. j + n] -= qhat * vn.
            int64_t borrow = 0;
            uint64_t carry = 0;
            for (size_t i = 0; i < n; ++i) {
                uint64_t product = qhat * vn[i] + carry;
                carry = product >> 32;
                int64_t current = static_cast<int64_t>(un[i + j]) - borrow - static_cast<int64_t>(product & 0xFFFFFFFFULL);
                un[i + j] = static_cast<uint32_t>(current);
                borrow = current < 0 ? 1 : 0;
            }
            int64_t top = static_cast<int64_t>(un[j + n]) - borrow - static_cast<int64_t>(carry);
            un[j + n] = static_cast<uint32_t>(top);
            if (top < 0) {
                // qhat was one too large: add the divisor back.
                --qhat;
                uint64_t addCarry = 0;
                for (size_t i = 0; i < n; ++i) {
                    uint64_t sum = static_cast<uint64_t>(un[i + j]) + vn[i] + addCarry;
                    un[i + j] = static_cast<uint32_t>(sum);
                    addCarry = sum >> 32;
                }
                un[j + n] += static_cast<uint32_t>(addCarry);
            }
            quotient[j] = static_cast<uint32_t>(qhat);
        }
        // Denormalize the remainder.
        Limbs remainder(n);
        for (size_t i = 0; i < n; ++i) {
            remainder[i] = (un[i] >> shift) | (shift != 0 ? un[i + 1] << (32 - shift) : 0U);
        }
        return {quotient, remainder};
    }
};

/**
 * Quotient of two positive integers, without the division, multiplication or modulus operators (and without
 * any BigInt division method). Positive integers only, per the prompt: divisor == 0 throws
 * std::domain_error (Java's ArithmeticException, matching Java's own division rather than silently returning a
 * sentinel), a negative divisor throws std::invalid_argument, and a dividend that is zero or negative gives 0.
 *
 * Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
 * (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
 * still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
 * repeat on the remainder. Arbitrary sizes are supported through BigInt.
 *
 * Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
 * O(log dividend) shifts
 * Space Complexity: O(1)
 */
static BigInt divide(const BigInt& dividend, const BigInt& divisor) {
    if (divisor.signum() == 0) {
        throw std::domain_error("division by zero");
    }
    if (divisor.signum() < 0) {
        throw std::invalid_argument("divisor must be positive");
    }
    if (dividend.signum() <= 0) {
        return BigInt();
    }

    BigInt quotient;
    BigInt remaining = dividend;

    while (remaining.compareTo(divisor) >= 0) {
        BigInt chunk = divisor;
        BigInt multiple = BigInt::of(1);
        while (chunk.shiftLeft(1).compareTo(remaining) <= 0) {
            chunk = chunk.shiftLeft(1);
            multiple = multiple.shiftLeft(1);
        }
        remaining = remaining.subtract(chunk);
        quotient = quotient.add(multiple);
    }

    return quotient;
}

/**
 * Same algorithm on int64_t (same validation as the BigInt overload). The doubling step stays in
 * range because the chunk is only doubled while the doubled value is still at most the remaining dividend,
 * which is at most INT64_MAX; the overflow check is written as a subtraction-free comparison on the
 * unsigned shifted value.
 *
 * Time Complexity: O(log(dividend) ^ 2)
 * Space Complexity: O(1)
 */
static int64_t divide(int64_t dividend, int64_t divisor) {
    if (divisor == 0) {
        throw std::domain_error("division by zero");
    }
    if (divisor < 0) {
        throw std::invalid_argument("divisor must be positive");
    }
    if (dividend <= 0) {
        return 0;
    }

    int64_t quotient = 0;
    int64_t remaining = dividend;

    while (remaining >= divisor) {
        int64_t chunk = divisor;
        int64_t multiple = 1;
        // chunk <= remaining <= INT64_MAX, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
        uint64_t doubled = static_cast<uint64_t>(chunk) << 1;
        while (doubled <= static_cast<uint64_t>(remaining) && static_cast<int64_t>(doubled) > 0) {
            chunk = static_cast<int64_t>(doubled);
            multiple <<= 1;
            doubled = static_cast<uint64_t>(chunk) << 1;
        }
        remaining -= chunk;
        quotient += multiple;
    }

    return quotient;
}

/**
 * Returns {quotient, remainder} for non-negative integers without using /, * or %, in O(log n) steps: binary
 * long division. Walk the bits of the dividend from the most significant down; shift the running remainder
 * left, bring in the next bit, and whenever it is at least the divisor subtract it and set that bit of the
 * quotient. That is exactly school long division in base 2, one step per bit. Only shifts, comparisons,
 * additions and subtractions are used.
 *
 * divisor == 0 throws std::domain_error (Java's ArithmeticException); a negative dividend or divisor throws
 * std::invalid_argument. (Python's extra type checks for float and bool arguments have no C++
 * counterpart: the parameter types already rule them out.)
 *
 * Time Complexity: O(log dividend)
 * Space Complexity: O(1)
 */
static std::array<BigInt, 2> divideWithRemainder(const BigInt& dividend, const BigInt& divisor) {
    if (dividend.signum() < 0 || divisor.signum() < 0) {
        throw std::invalid_argument("dividend and divisor must be non-negative integers");
    }
    if (divisor.signum() == 0) {
        throw std::domain_error("division by zero");
    }
    BigInt quotient;
    BigInt remainder;
    for (int32_t bit = dividend.bitLength() - 1; bit >= 0; --bit) {
        remainder = remainder.shiftLeft(1);
        if (dividend.testBit(bit)) {
            remainder = remainder.setBit(0);
        }
        if (remainder.compareTo(divisor) >= 0) {
            remainder = remainder.subtract(divisor);
            quotient = quotient.setBit(bit);
        }
    }
    return {quotient, remainder};
}

/**
 * Same algorithm on int64_t, returning {quotient, remainder}. The running remainder is always below the
 * divisor before the shift, so it stays below 2^64 and is compared unsigned (held in a uint64_t, where the
 * shift cannot overflow in the signed sense).
 *
 * Time Complexity: O(log dividend)
 * Space Complexity: O(1)
 */
static std::array<int64_t, 2> divideWithRemainder(int64_t dividend, int64_t divisor) {
    if (dividend < 0 || divisor < 0) {
        throw std::invalid_argument("dividend and divisor must be non-negative integers");
    }
    if (divisor == 0) {
        throw std::domain_error("division by zero");
    }
    uint64_t unsignedDividend = static_cast<uint64_t>(dividend);
    uint64_t quotient = 0;
    uint64_t remainder = 0;
    for (int bit = 63 - std::countl_zero(unsignedDividend); bit >= 0; --bit) {
        remainder = (remainder << 1) | ((unsignedDividend >> bit) & 1);
        if (remainder >= static_cast<uint64_t>(divisor)) {
            remainder -= static_cast<uint64_t>(divisor);
            quotient |= static_cast<uint64_t>(1) << bit;
        }
    }
    return {static_cast<int64_t>(quotient), static_cast<int64_t>(remainder)};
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

static BigInt big(const std::string& value) {
    return BigInt::parse(value);
}

static std::array<BigInt, 2> pair(const BigInt& a, const BigInt& b) {
    return {a, b};
}

int main() {
    struct Case {
        int64_t dividend;
        int64_t divisor;
        int64_t expected;
    };
    const std::vector<Case> testCases = {
        {10, 2, 5},
        {7, 2, 3},
        {1, 1, 1},
        {0, 5, 0},
        {3, 10, 0},      // dividend < divisor -> 0
        {100, 3, 33},
        {1000000, 7, 142857},
    };

    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        int64_t result = divide(testCase.dividend, testCase.divisor);
        check(number,
              result == testCase.expected
                  && divide(BigInt::of(testCase.dividend), BigInt::of(testCase.divisor)) == BigInt::of(testCase.expected),
              std::format("divide({}, {}) | Expected: {}, Got: {}", testCase.dividend, testCase.divisor,
                          testCase.expected, result));
    }

    // Division by zero raises, matching Java's own division semantics.
    ++number;
    bool threw = throwsAs<std::domain_error>([] { divide(5, 0); });
    if (!throwsAs<std::domain_error>([] { divide(BigInt::of(5), BigInt()); })) {
        threw = false;
    }
    check(number, threw, "divide(5, 0) raises ArithmeticException");

    // --- second prompt: quotient AND remainder in O(log n) ---
    ++number;
    std::array<int64_t, 2> second = divideWithRemainder(10, 3);
    check(number, second == std::array<int64_t, 2>{3, 1},
          std::format("second prompt: divide(10, 3) -> (3, 1) | Got: [{}, {}]", second[0], second[1]));

    ++number;
    const BigInt twoTo64 = BigInt::of(2).pow(64);
    const BigInt thirty = big("1000000000000000000000000000007");
    const BigInt fifteen = BigInt::of(10).pow(15);
    struct BigCase {
        BigInt dividend;
        BigInt divisor;
        std::array<BigInt, 2> expected;
    };
    const std::vector<BigCase> cases = {
        {BigInt(), BigInt::of(5), pair(BigInt(), BigInt())},
        {BigInt::of(3), BigInt::of(10), pair(BigInt(), BigInt::of(3))},
        {BigInt::of(7), BigInt::of(7), pair(BigInt::of(1), BigInt())},
        {BigInt::of(1), BigInt::of(1), pair(BigInt::of(1), BigInt())},
        {BigInt::of(100), BigInt::of(1), pair(BigInt::of(100), BigInt())},
        {twoTo64, BigInt::of(3), twoTo64.divideAndRemainder(BigInt::of(3))},
        {thirty, fifteen, thirty.divideAndRemainder(fifteen)},
    };
    bool ok = true;
    for (const BigCase& c : cases) {
        ok &= divideWithRemainder(c.dividend, c.divisor) == c.expected;
    }
    std::array<int64_t, 2> longCase = divideWithRemainder(INT64_MAX, 1000003);
    ok &= longCase[0] == INT64_MAX / 1000003 && longCase[1] == INT64_MAX % 1000003;
    check(number, ok, "zero, dividend below divisor, equal values, huge integers");

    ++number;
    int errors = 0;
    errors += throwsAs<std::domain_error>([] { divideWithRemainder(5, 0); }) ? 1 : 0;
    errors += throwsAs<std::invalid_argument>([] { divideWithRemainder(-5, 2); }) ? 1 : 0;
    errors += throwsAs<std::invalid_argument>([] { divideWithRemainder(5, -2); }) ? 1 : 0;
    errors += throwsAs<std::invalid_argument>([] { divideWithRemainder(BigInt::of(-5), BigInt::of(2)); }) ? 1 : 0;
    errors += throwsAs<std::domain_error>([] { divideWithRemainder(BigInt::of(5), BigInt()); }) ? 1 : 0;
    check(number, errors == 5,
          "zero divisor raises ArithmeticException; negative arguments raise IllegalArgumentException");

    ++number;
    JavaRandom rng(380);   // Java's exact LCG (and BigInteger(numBits, rnd) bit drawing): same stream as the Java test
    std::vector<std::string> bad;
    for (int round = 0; round < 5000; ++round) {
        int32_t aBits = 1 + rng.nextInt(133);
        BigInt a = BigInt::random(aBits, rng);
        int32_t bBits = 1 + rng.nextInt(66);
        BigInt b = BigInt::random(bBits, rng).add(BigInt::of(1));
        std::array<BigInt, 2> expected = a.divideAndRemainder(b);
        if (!(divideWithRemainder(a, b) == expected) || !(divide(a, b) == expected[0])) {
            if (bad.empty()) {
                bad.push_back(a.toString() + "/" + b.toString());
            }
        }
    }
    std::string badText = bad.empty() ? "[]" : "[" + bad[0] + "]";
    check(number, bad.empty(),
          std::format("5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: {}",
                      badText));

    return failures > 0 ? 1 : 0;
}
