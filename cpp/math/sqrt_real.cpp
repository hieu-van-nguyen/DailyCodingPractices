/*
 * Given a real number n, find the square root of n. For example, given
 * n = 9, return 3
 */

#include <algorithm>
#include <array>
#include <charconv>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
 * <em>larger</em> than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
 * hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
 * exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
 * hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
 * reach full precision.)
 *
 * <p>Throws std::invalid_argument (Java: IllegalArgumentException) for negative or non-finite input
 * (NaN, infinities).
 *
 * <p>Time Complexity: O(1) -- a fixed number of iterations
 * <p>Space Complexity: O(1)
 */
static double sqrtReal(double n) {
    if (std::isnan(n) || std::isinf(n) || n < 0) {
        throw std::invalid_argument("n must be a non-negative finite number");
    }
    if (n == 0) {
        return 0.0;
    }

    double lo = 0.0;
    double hi = std::max(1.0, n);
    for (int32_t i = 0; i < 200; i++) {
        double mid = (lo + hi) / 2;
        if (mid * mid > n) {
            hi = mid;
        } else {
            lo = mid;
        }
    }
    return (lo + hi) / 2;
}

// --- Test Suite ---

/** Java's 48-bit LCG java.util.Random (only the parts this file needs). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Java's Double.toString: shortest round-trip digits, plain notation for 1e-3 <= |d| < 1e7, else d.dddE<exp>. */
static std::string javaDouble(double d) {
    if (std::isnan(d)) {
        return "NaN";
    }
    if (std::isinf(d)) {
        return d > 0 ? "Infinity" : "-Infinity";
    }
    if (d == 0) {
        return std::signbit(d) ? "-0.0" : "0.0";
    }
    std::array<char, 64> buf{};
    auto res = std::to_chars(buf.data(), buf.data() + buf.size(), std::fabs(d), std::chars_format::scientific);
    std::string s(buf.data(), res.ptr);
    size_t e = s.find('e');
    int exp = std::stoi(s.substr(e + 1));
    std::string digits;
    for (char c : s.substr(0, e)) {
        if (c != '.') {
            digits += c;
        }
    }
    std::string out = d < 0 ? "-" : "";
    if (exp >= -3 && exp < 7) {
        if (exp >= 0) {
            size_t intLen = static_cast<size_t>(exp) + 1;
            std::string whole = digits.substr(0, std::min(intLen, digits.size()));
            whole.append(intLen - whole.size(), '0');
            std::string frac = digits.size() > intLen ? digits.substr(intLen) : "0";
            out += whole + "." + frac;
        } else {
            out += "0." + std::string(static_cast<size_t>(-exp - 1), '0') + digits;
        }
    } else {
        out += digits.substr(0, 1) + "." + (digits.size() > 1 ? digits.substr(1) : "0") + "E" + std::to_string(exp);
    }
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::pair<double, double>> testCases = {
        {9, 3.0},
        {2, 1.4142135623730951},
        {0.25, 0.5},             // n < 1: the root is larger than n
        {0.01, 0.1},
        {0, 0.0},
        {1, 1.0},
        {1e12, 1e6},
        {1e-8, 1e-4},
        {16.0, 4.0},
    };

    int number = 0;
    for (const auto& [input, expected] : testCases) {
        number++;
        double result = sqrtReal(input);
        bool ok = std::abs(result - expected) <= 1e-12 * std::max(expected, 1e-300);
        check(number, ok,
              std::format("sqrtReal({}) | Expected: {}, Got: {}", javaDouble(input), javaDouble(expected),
                          javaDouble(result)));
    }

    for (double badInput : {-4.0, std::numeric_limits<double>::infinity()}) {
        number++;
        try {
            sqrtReal(badInput);
            check(number, false,
                  std::format("sqrtReal({}) | Expected: IllegalArgumentException, Got: no exception",
                              javaDouble(badInput)));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("sqrtReal({}) raises IllegalArgumentException", javaDouble(badInput)));
        }
    }

    // Java-specific extras: NaN is non-finite too, and the result agrees with Math.sqrt over a range of inputs.
    number++;
    bool nanRejected = false;
    try {
        sqrtReal(std::numeric_limits<double>::quiet_NaN());
    } catch (const std::invalid_argument&) {
        nanRejected = true;
    }
    check(number, nanRejected, "sqrtReal(NaN) raises IllegalArgumentException");

    number++;
    JavaRandom rng(7);
    int32_t badCount = 0;
    for (int32_t round = 0; round < 2000; round++) {
        double n = std::pow(10.0, rng.nextDouble() * 24 - 12);
        double expected = std::sqrt(n);
        if (std::abs(sqrtReal(n) - expected) > 1e-12 * expected) {
            badCount++;
        }
    }
    check(number, badCount == 0,
          std::format("2000 seeded random inputs between 1e-12 and 1e12 agree with Math.sqrt | Bad: {}", badCount));

    return failures > 0 ? 1 : 0;
}
