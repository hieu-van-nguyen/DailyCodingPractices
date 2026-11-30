/*
 * This problem was asked by Google.
 *
 * The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
 * using a Monte Carlo method.
 *
 * Hint: The basic equation of a circle is x^2 + y^2 = r^2.
 *
 * Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
 * reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
 * of 1e7-1e8 samples, which is too slow for a quick inline test. The test
 * below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
 * sample size, which is enough to confirm the method converges correctly.
 */

#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <numbers>
#include <random>
#include <stdexcept>
#include <string>

/** Java's 48-bit LCG java.util.Random (only the parts this file needs), so seeded runs match Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    /** Unseeded ("fresh") generator, like Java's new Random() / ThreadLocalRandom. */
    JavaRandom() : JavaRandom(freshSeed()) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static int64_t freshSeed() {
        std::random_device device;
        return static_cast<int64_t>((static_cast<uint64_t>(device()) << 32) | device());
    }

    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/**
 * Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
 * inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
 *
 * <p>A {@code nullptr} rng means a fresh, unseeded generator (Java: ThreadLocalRandom). Zero samples raise
 * std::domain_error (Java: ArithmeticException, division by zero, as in Python); a negative count raises
 * std::invalid_argument (Java: IllegalArgumentException; Python would quietly return 0.0).
 *
 * <p>Time Complexity: O(numSamples)
 * <p>Space Complexity: O(1)
 */
static double estimatePi(int64_t numSamples, JavaRandom* rng) {
    if (numSamples == 0) {
        throw std::domain_error("numSamples must not be zero");
    }
    if (numSamples < 0) {
        throw std::invalid_argument("numSamples must not be negative");
    }
    JavaRandom fresh = rng != nullptr ? JavaRandom(0) : JavaRandom();
    JavaRandom& random = rng != nullptr ? *rng : fresh;
    int64_t inside = 0;

    for (int64_t i = 0; i < numSamples; i++) {
        double x = -1 + 2 * random.nextDouble();   // uniform in [-1, 1)
        double y = -1 + 2 * random.nextDouble();
        if (x * x + y * y <= 1) {
            inside++;
        }
    }

    return 4.0 * static_cast<double>(inside) / static_cast<double>(numSamples);
}

/** Same as estimatePi(numSamples, rng) with a fresh, unseeded generator. */
static double estimatePi(int64_t numSamples) {
    return estimatePi(numSamples, nullptr);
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
    JavaRandom rng(42);   // seeded for a deterministic, reproducible test
    double estimate = estimatePi(1'000'000, &rng);

    double tolerance = 0.01;
    bool passed = std::abs(estimate - 3.14159) < tolerance;
    check(1, passed, std::format("Estimate: {:.4f} | Expected: ~3.14159 (+/- {})", estimate, tolerance));

    // Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
    // strict convergence proof).
    double smallEstimate = estimatePi(1'000, &rng);
    bool reasonable = 2.5 < smallEstimate && smallEstimate < 3.8;
    check(2, reasonable, std::format("Small-sample estimate in plausible range: {:.4f}", smallEstimate));

    // Extra Java checks: the default generator path, and the invalid sample counts.
    double defaultEstimate = estimatePi(200'000);
    check(3, std::abs(defaultEstimate - std::numbers::pi) < 0.05,
          std::format("default (thread-local) generator also converges | Estimate: {:.4f}", defaultEstimate));

    bool zeroRaises = false;
    bool negativeRaises = false;
    try {
        estimatePi(0, &rng);
    } catch (const std::domain_error&) {
        zeroRaises = true;
    }
    try {
        estimatePi(-5, &rng);
    } catch (const std::invalid_argument&) {
        negativeRaises = true;
    }
    check(4, zeroRaises && negativeRaises,
          "zero samples raise ArithmeticException, negative samples IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
