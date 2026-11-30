/*
 * This problem was asked by Google.
 *
 * A regular number in mathematics is defined as one which evenly divides some
 * power of 60. Equivalently, we can say that a regular number is one whose
 * only prime divisors are 2, 3, and 5.
 *
 * These numbers have had many applications, from helping ancient Babylonians
 * keep time to tuning instruments according to the diatonic scale.
 *
 * Given an integer N, write a program that returns, in order, the first N
 * regular numbers
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Tiny non-negative big integer (base 1e9, little-endian) replacing java.math.BigInteger. Only what the
 * "divides a power of 60" check needs: start at 1, multiply by a small value, take the remainder modulo a
 * 64-bit value.
 */
class BigInt {
public:
    BigInt() : limbs_{1} {}

    void multiply(uint32_t small) {
        uint64_t carry = 0;
        for (uint32_t& limb : limbs_) {
            const uint64_t cur = static_cast<uint64_t>(limb) * small + carry;
            limb = static_cast<uint32_t>(cur % kBase);
            carry = cur / kBase;
        }
        while (carry > 0) {
            limbs_.push_back(static_cast<uint32_t>(carry % kBase));
            carry /= kBase;
        }
    }

    /** this mod divisor (divisor must be positive); the intermediate needs more than 64 bits. */
    uint64_t mod(uint64_t divisor) const {
        unsigned __int128 rem = 0;
        for (size_t i = limbs_.size(); i-- > 0;) {
            rem = (rem * kBase + limbs_[i]) % divisor;
        }
        return static_cast<uint64_t>(rem);
    }

private:
    static constexpr uint32_t kBase = 1000000000U;
    std::vector<uint32_t> limbs_;
};

}  // namespace

/**
 * Builds the numbers in order with three pointers instead of testing every integer. Every regular number
 * after 1 is a smaller regular number times 2, 3 or 5, so keep, for each factor, a pointer to the smallest
 * regular number whose multiple by that factor has not been used yet. The next regular number is the
 * smallest of the three candidates; every pointer that produced it advances (so a value like 6 = 2 * 3 =
 * 3 * 2 is appended only once).
 *
 * <p>1 counts (it divides 60^0 and has no prime divisors). N <= 0 gives an empty list. Values are int64_t
 * (fine for several hundred thousand numbers); std::overflow_error is thrown if one would overflow.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
static std::vector<int64_t> firstRegularNumbers(int32_t n) {
    std::vector<int64_t> regular;
    if (n <= 0) {
        return regular;
    }
    const auto multiplyExact = [](int64_t a, int64_t b) {
        int64_t product = 0;
        if (__builtin_mul_overflow(a, b, &product)) {
            throw std::overflow_error("long overflow");
        }
        return product;
    };
    regular.push_back(1);
    size_t i2 = 0;
    size_t i3 = 0;
    size_t i5 = 0;
    while (regular.size() < static_cast<size_t>(n)) {
        const int64_t next2 = multiplyExact(regular[i2], 2);
        const int64_t next3 = multiplyExact(regular[i3], 3);
        const int64_t next5 = multiplyExact(regular[i5], 5);
        const int64_t smallest = std::min(next2, std::min(next3, next5));
        regular.push_back(smallest);
        if (smallest == next2) {
            i2++;
        }
        if (smallest == next3) {
            i3++;
        }
        if (smallest == next5) {
            i5++;
        }
    }
    return regular;
}

/** Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5. */
static std::vector<int64_t> firstRegularNumbersByTrial(int32_t n) {
    std::vector<int64_t> found;
    int64_t candidate = 1;
    while (found.size() < static_cast<size_t>(std::max<int32_t>(n, 0))) {
        int64_t rest = candidate;
        for (const int64_t prime : {2, 3, 5}) {
            while (rest % prime == 0) {
                rest /= prime;
            }
        }
        if (rest == 1) {
            found.push_back(candidate);
        }
        candidate++;
    }
    return found;
}

/** Second independent check, straight from the prompt's first definition. */
static bool dividesAPowerOf60(int64_t number, int32_t maxPower) {
    if (number <= 0) {
        throw std::domain_error("BigInteger: modulus not positive");
    }
    BigInt power;
    for (int32_t i = 0; i < maxPower; i++) {
        if (power.mod(static_cast<uint64_t>(number)) == 0) {
            return true;
        }
        power.multiply(60);
    }
    return false;
}

static bool dividesAPowerOf60(int64_t number) {
    return dividesAPowerOf60(number, 64);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString / Set.toString form: [1, 2, 3]. */
template <typename Container>
static std::string fmt(const Container& values) {
    std::string out = "[";
    bool first = true;
    for (const auto& v : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(v);
    }
    return out + "]";
}

int main() {
    const std::vector<int64_t> expected = {1,  2,  3,  4,  5,  6,  8,  9,  10, 12, 15, 16, 18,
                                           20, 24, 25, 27, 30, 32, 36, 40, 45, 48, 50, 54, 60};
    std::vector<int64_t> result = firstRegularNumbers(26);
    check(1, result == expected, "the first 26 regular numbers, up to 60 | Got: " + fmt(result));

    check(2, firstRegularNumbers(0).empty() && firstRegularNumbers(-5).empty(), "N <= 0 gives an empty list");
    check(3, firstRegularNumbers(1) == std::vector<int64_t>{1}, "N = 1");

    result = firstRegularNumbers(10);
    check(4, result == std::vector<int64_t>{1, 2, 3, 4, 5, 6, 8, 9, 10, 12},
          "the first 10 (7 and 11 are skipped) | Got: " + fmt(result));

    result = firstRegularNumbers(1000);
    check(5, result == firstRegularNumbersByTrial(1000), "the first 1000 match trial division");

    bool ok = std::set<int64_t>(result.begin(), result.end()).size() == result.size();
    for (size_t i = 0; i + 1 < result.size(); i++) {
        ok &= result[i] < result[i + 1];
    }
    check(6, ok, "strictly increasing, no duplicates");

    ok = true;
    for (const int64_t number : firstRegularNumbers(200)) {
        ok &= dividesAPowerOf60(number);
    }
    check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)");

    std::set<int64_t> below100;
    for (const int64_t number : firstRegularNumbers(40)) {
        if (number <= 100) {
            below100.insert(number);
        }
    }
    std::set<int64_t> expectedBelow100;
    for (int64_t number = 1; number <= 100; number++) {
        if (dividesAPowerOf60(number)) {
            expectedBelow100.insert(number);
        }
    }
    check(8, below100 == expectedBelow100,
          "the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: " + fmt(below100));

    result = firstRegularNumbers(5000);
    const std::set<int64_t> distinct(result.begin(), result.end());
    const bool sortedDistinct = std::vector<int64_t>(distinct.begin(), distinct.end()) == result;
    const std::vector<int64_t> firstFifty(result.begin(), result.begin() + 50);
    check(9, result.size() == 5000 && firstFifty == firstRegularNumbersByTrial(50) && sortedDistinct,
          "5000 numbers are generated in order");

    std::vector<int32_t> bad;
    for (int32_t n = 0; n < 80; n++) {
        if (firstRegularNumbers(n) != firstRegularNumbersByTrial(n)) {
            bad.push_back(n);
        }
    }
    const std::vector<int32_t> firstBad(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(10, bad.empty(), "every N from 0 to 79 matches trial division | Bad: " + fmt(firstBad));

    return failures > 0 ? 1 : 0;
}
