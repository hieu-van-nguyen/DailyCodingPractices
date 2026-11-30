/*
 * This problem was asked by Microsoft.
 *
 * You have n fair coins and you flip them all at the same time. Any that
 * come up tails you set aside.
 *
 * The ones that come up heads you flip again. How many rounds do you
 * expect to play before only one coin remains?
 *
 * Write a function that, given n, returns the number of rounds you'd
 * expect to play until one coin remains.
 */

#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

// java.util.Random, bit-exact (48-bit LCG) so the seeded simulation reproduces Java's stream.
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Exact expectation by recursion on the number of coins left.
 *
 * Interpretation: play stops as soon as at most one coin remains. (A round can knock out every
 * remaining coin, e.g. two coins both landing tails; the prompt doesn't say what happens then, and "stop when
 * no more than one coin is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
 *
 * For m >= 2 coins, each round leaves k of them with probability C(m, k) / 2^m, so
 * E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no coin was removed), so solving for
 * E(m) gives E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial weights are computed
 * with logarithms of factorials (a table of ln(i!) built by summation is used) so large
 * n doesn't overflow. The result grows like log2(n), matching the intuition that each round roughly halves
 * the coins.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 *
 * Throws std::invalid_argument if n is negative.
 */
static double expectedRounds(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    const size_t size = static_cast<size_t>(n);
    std::vector<double> logFactorial(size + 2, 0.0);             // logFactorial[i] = ln(i!)
    for (size_t i = 2; i <= size + 1; ++i) {
        logFactorial[i] = logFactorial[i - 1] + std::log(static_cast<double>(i));
    }

    std::vector<double> expected(size + 1, 0.0);
    const double ln2 = std::log(2.0);
    for (size_t m = 2; m <= size; ++m) {
        double total = 0.0;
        for (size_t k = 1; k < m; ++k) {
            const double weight =
                std::exp(logFactorial[m] - logFactorial[k] - logFactorial[m - k] - static_cast<double>(m) * ln2);
            total += weight * expected[k];
        }
        expected[m] = (1 + total) / (1 - std::pow(2.0, -static_cast<double>(m)));
    }
    return expected[size];
}

/** Direct simulation, used only as an independent cross-check. */
static int32_t simulateRounds(int32_t n, Random& rng) {
    int32_t rounds = 0;
    while (n > 1) {
        int32_t heads = 0;
        for (int32_t i = 0; i < n; ++i) {
            if (rng.nextDouble() < 0.5) {
                ++heads;
            }
        }
        n = heads;
        ++rounds;
    }
    return rounds;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool close(double a, double b) {
    return std::abs(a - b) <= 1e-9;
}

// Java-style double text: shortest round-trip digits, always with a fractional part ("0.0", "1.5").
static std::string jd(double v) {
    std::string s = std::format("{}", v);
    if (s.find_first_of(".eEn") == std::string::npos) {
        s += ".0";
    }
    return s;
}

int main() {
    double result = expectedRounds(1);
    check(1, result == 0, "one coin needs no rounds | Expected: 0, Got: " + jd(result));

    result = expectedRounds(0);
    check(2, result == 0, "no coins | Expected: 0, Got: " + jd(result));

    // Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
    result = expectedRounds(2);
    check(3, close(result, 4.0 / 3), "n=2 | Expected: " + jd(4.0 / 3) + ", Got: " + jd(result));

    // Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
    result = expectedRounds(3);
    check(4, close(result, 12.0 / 7), "n=3 | Expected: " + jd(12.0 / 7) + ", Got: " + jd(result));

    try {
        expectedRounds(-1);
        check(5, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
    } catch (const std::invalid_argument&) {
        check(5, true, "n=-1 raises IllegalArgumentException");
    }

    result = expectedRounds(1024);
    check(6, 9.5 < result && result < 10.5,
          "n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: " + jd(result));

    // Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
    // is deterministic.
    Random rng(12345);
    const int32_t trials = 20000;
    int64_t totalRounds = 0;
    for (int32_t t = 0; t < trials; ++t) {
        totalRounds += simulateRounds(8, rng);
    }
    const double simulated = static_cast<double>(totalRounds) / trials;
    const double exact = expectedRounds(8);
    check(7, std::abs(simulated - exact) < 0.05,
          std::format("n=8 simulation (seeded) vs recursion | Exact: {:.4f}, Simulated: {:.4f}", exact, simulated));

    return failures > 0 ? 1 : 0;
}
