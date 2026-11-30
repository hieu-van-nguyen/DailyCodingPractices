/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand5() that returns an integer from 1 to 5 (inclusive)
 * with uniform probability, implement a function rand7() that returns an
 * integer from 1 to 7 (inclusive).
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <random>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Java's 48-bit LCG java.util.Random (only the parts this file needs), so seeded runs match Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); (the sum wraps in Java)
            int32_t u = r;
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                        + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** ThreadLocalRandom.current().nextInt(origin, bound): unseeded, uniform in [origin, bound) by rejection. */
static int32_t unseededInt(int32_t origin, int32_t bound) {
    static std::mt19937_64 engine{std::random_device{}()};
    auto range = static_cast<uint64_t>(static_cast<int64_t>(bound) - origin);
    uint64_t limit = std::numeric_limits<uint64_t>::max() - std::numeric_limits<uint64_t>::max() % range;
    uint64_t draw = engine();
    while (draw >= limit) {
        draw = engine();
    }
    return static_cast<int32_t>(origin + static_cast<int64_t>(draw % range));
}

/** Java's IntSupplier. */
using IntSupplier = std::function<int32_t()>;

/** The given primitive: a uniform integer from 1 to 5 (inclusive). */
static int32_t rand5() {
    return unseededInt(1, 6);
}

/**
 * Combine two independent rand5() calls into a uniformly random integer in [1, 25]:
 * (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
 * largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
 * with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
 * number of retries.
 *
 * <p>Time Complexity: O(1) expected (rejection probability 4/25 per try)
 * <p>Space Complexity: O(1)
 */
static int32_t rand7(const IntSupplier& rand5Fn) {
    while (true) {
        int32_t first = rand5Fn();   // Java evaluates the left operand first; keep that order explicit
        int32_t num = (first - 1) * 5 + rand5Fn();
        if (num <= 21) {
            return (num - 1) % 7 + 1;
        }
    }
}

/** rand7(IntSupplier) on top of the built-in rand5(). */
static int32_t rand7() {
    return rand7(rand5);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** A supplier replaying the given values in order (NoSuchElementException once they run out). */
static IntSupplier sequence(std::vector<int32_t> values) {
    return [values = std::move(values), position = static_cast<size_t>(0)]() mutable {
        if (position >= values.size()) {
            throw NoSuchElementException("no more values");
        }
        return values[position++];
    };
}

int main() {
    const int32_t trials = 10000;
    JavaRandom rng(75);
    bool inRange = true;
    std::vector<bool> seen(8, false);
    for (int32_t i = 0; i < trials; i++) {
        int32_t v = rand7([&rng] { return rng.nextInt(5) + 1; });
        inRange = inRange && 1 <= v && v <= 7;
        if (v >= 1 && v <= 7) {
            seen[static_cast<size_t>(v)] = true;
        }
    }
    bool allSeen = true;
    for (size_t v = 1; v <= 7; v++) {
        allSeen = allSeen && seen[v];
    }
    check(1, inRange, std::format("All {} results within [1, 7]", trials));
    check(2, allSeen, "All values 1-7 appeared at least once");

    // Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
    // behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
    // the second pair is then the one actually mapped to a result.
    int32_t result = rand7(sequence({5, 5,    // (5-1)*5+5 = 25 -> rejected (>21), retry
                                     5, 1})); // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
    check(3, result == 7, "Deterministic sequence | Expected: 7, Got: " + std::to_string(result));

    // Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
    // 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
    std::vector<int32_t> hits(8, 0);
    int32_t rejected = 0;
    for (int32_t a = 1; a <= 5; a++) {
        for (int32_t b = 1; b <= 5; b++) {
            int32_t num = (a - 1) * 5 + b;
            if (num <= 21) {
                hits[static_cast<size_t>(rand7(sequence({a, b})))]++;
            } else {
                rejected++;
            }
        }
    }
    bool uniform = rejected == 4;
    for (size_t v = 1; v <= 7; v++) {
        uniform = uniform && hits[v] == 3;
    }
    check(4, uniform, "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected");

    bool defaultInRange = true;
    for (int32_t i = 0; i < 2000; i++) {
        int32_t v = rand7();
        defaultInRange = defaultInRange && 1 <= v && v <= 7;
    }
    check(5, defaultInRange, "default rand5() source yields values in [1, 7]");

    return failures > 0 ? 1 : 0;
}
