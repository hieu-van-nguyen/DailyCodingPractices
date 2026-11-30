/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand7() that returns an integer from 1 to 7 (inclusive)
 * with uniform probability, implement a function rand5() that returns an
 * integer from 1 to 5 (inclusive).
 */

#include <cstddef>
#include <cstdint>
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

/** The given primitive: a uniform integer from 1 to 7 (inclusive). */
static int32_t rand7() {
    return unseededInt(1, 8);
}

/**
 * Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above 5 and
 * retry -- the remaining 1..5 values are exactly uniform.
 *
 * <p>Time Complexity: O(1) expected (rejection probability 2/7 per try)
 * <p>Space Complexity: O(1)
 */
static int32_t rand5(const IntSupplier& rand7Fn) {
    while (true) {
        int32_t num = rand7Fn();
        if (num <= 5) {
            return num;
        }
    }
}

/** rand5(IntSupplier) on top of the built-in rand7(). */
static int32_t rand5() {
    return rand5(rand7);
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
    // Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
    // actually exercised, not skipped.
    int32_t result = rand5(sequence({7, 6, 3}));
    check(1, result == 3,
          "Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: " + std::to_string(result));

    // A sequence with no rejections at all.
    int32_t result2 = rand5(sequence({5}));
    check(2, result2 == 5, "No rejection needed | Expected: 5, Got: " + std::to_string(result2));

    // Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
    // eventually seen -- never a distribution claim.
    JavaRandom rng(57);
    std::vector<int32_t> seen(6, 0);
    bool inRange = true;
    for (int32_t i = 0; i < 5000; i++) {
        int32_t v = rand5([&rng] { return rng.nextInt(7) + 1; });
        inRange = inRange && 1 <= v && v <= 5;
        if (v >= 1 && v <= 5) {
            seen[static_cast<size_t>(v)]++;
        }
    }
    bool allSeen = true;
    for (size_t v = 1; v <= 5; v++) {
        allSeen = allSeen && seen[v] > 0;
    }
    check(3, inRange, "All results within [1, 5]");
    check(4, allSeen, "All values 1-5 appeared at least once");

    // Extra: the default rand7() source stays in range, and every accepted input maps to itself.
    bool defaultInRange = true;
    for (int32_t i = 0; i < 2000; i++) {
        int32_t v = rand5();
        defaultInRange = defaultInRange && 1 <= v && v <= 5;
    }
    bool identity = true;
    for (int32_t v = 1; v <= 5; v++) {
        identity = identity && rand5(sequence({v})) == v;
    }
    check(5, defaultInRange && identity,
          "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged");

    return failures > 0 ? 1 : 0;
}
