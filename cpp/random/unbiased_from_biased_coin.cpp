/*
 * This problem was asked by Square.
 *
 * Assume you have access to a function tossBiased() which returns 0 or 1
 * with a probability that's not 50-50 (but also not 0-100 or 100-0). You
 * do not know the bias of the coin.
 *
 * Write a function to simulate an unbiased coin toss.
 */

#include <cstddef>
#include <cstdint>
#include <functional>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Uniform double in [0, 1), exactly as java.util.Random.nextDouble(). */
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

/** Stand-in for ThreadLocalRandom.current(): a per-thread generator seeded from std::random_device. */
static JavaRandom& threadLocalRandom() {
    thread_local JavaRandom rng(static_cast<int64_t>(std::random_device{}()) << 20
                                ^ static_cast<int64_t>(std::random_device{}()));
    return rng;
}

/** A biased coin: returns 1 with probability 0.7, 0 with probability 0.3. */
static int32_t tossBiased() {
    return threadLocalRandom().nextDouble() < 0.7 ? 1 : 0;
}

/** The same biased coin driven by a caller-supplied (e.g. seeded) generator. */
static int32_t tossBiased(JavaRandom& rng) {
    return rng.nextDouble() < 0.7 ? 1 : 0;
}

/**
 * Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) -- exactly equal
 * regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or (1,1) pair
 * is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry.
 *
 * Time Complexity: O(1) expected (retry probability < 1 as long as the coin isn't deterministic)
 * Space Complexity: O(1)
 */
static int32_t unbiasedToss(const std::function<int32_t()>& tossBiasedFn) {
    while (true) {
        const int32_t first = tossBiasedFn();
        const int32_t second = tossBiasedFn();
        if (first == 0 && second == 1) {
            return 0;
        }
        if (first == 1 && second == 0) {
            return 1;
        }
    }
}

/** Unbiased toss from the default biased coin. */
static int32_t unbiasedToss() {
    return unbiasedToss([]() { return tossBiased(); });
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::function<int32_t()> sequence(std::vector<int32_t> values) {
    return [values = std::move(values), position = std::size_t{0}]() mutable { return values.at(position++); };
}

int main() {
    // Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
    const int32_t result1 = unbiasedToss(sequence({1, 1, 0, 1}));
    check(1, result1 == 0, "(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: " + std::to_string(result1));

    // Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
    const int32_t result2 = unbiasedToss(sequence({0, 0, 1, 0}));
    check(2, result2 == 1, "(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: " + std::to_string(result2));

    // Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
    JavaRandom rng(2024);
    std::set<int32_t> seen;
    bool inRange = true;
    for (int i = 0; i < 2000; i++) {
        const int32_t v = unbiasedToss([&rng]() { return tossBiased(rng); });
        inRange = inRange && (v == 0 || v == 1);
        seen.insert(v);
    }
    check(3, inRange, "All results are 0 or 1");
    check(4, seen.size() == 2 && seen.contains(0) && seen.contains(1), "Both outcomes occur over 2000 trials");

    // The default-coin overload (unseeded) must also yield a fair-coin value.
    const int32_t live = unbiasedToss();
    if (live != 0 && live != 1) {
        check(5, false, "default unbiasedToss() returned a non-coin value");
    }

    return failures > 0 ? 1 : 0;
}
