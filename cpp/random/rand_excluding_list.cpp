/*
 * This problem was asked by Google.
 *
 * Given an integer n and a list of integers l, write a function that
 * randomly generates a number from 0 to n-1 that isn't in l (uniform).
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <random>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Uniform int in [0, bound), exactly as java.util.Random.nextInt(int). */
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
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

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
 * Every allowed value has equal probability of being accepted on each try, so the conditional distribution
 * over accepted draws is exactly uniform over the allowed values.
 *
 * Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
 * As in the Python version the check is on the number of distinct excluded values: if it is at least n,
 * std::invalid_argument is thrown (even if some excluded values lie outside [0, n - 1]).
 * randFn (nullable, i.e. an empty std::function) replaces the default uniform draw, for deterministic tests.
 *
 * Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
 * O(|excluded|) set conversion
 * Space Complexity: O(|excluded|)
 */
static int32_t randExcluding(int32_t n, const std::vector<int32_t>& excluded,
                             const std::function<int32_t()>& randFn = nullptr) {
    const std::unordered_set<int32_t> excludedSet(excluded.begin(), excluded.end());
    if (static_cast<int64_t>(excludedSet.size()) >= n) {
        throw std::invalid_argument("every value in [0, n - 1] is excluded; no valid draw exists");
    }

    const std::function<int32_t()> draw = randFn ? randFn : [n]() { return threadLocalRandom().nextInt(n); };

    while (true) {
        const int32_t candidate = draw();
        if (!excludedSet.contains(candidate)) {
            return candidate;
        }
    }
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
static std::function<int32_t()> sequence(std::vector<int32_t> values) {
    return [values = std::move(values), position = std::size_t{0}]() mutable {
        if (position >= values.size()) {
            throw NoSuchElementException("no more values");
        }
        return values[position++];
    };
}

static std::string fmt(const std::set<int32_t>& values) {
    std::string out = "[";
    bool first = true;
    for (const int32_t v : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(v);
    }
    return out + "]";
}

int main() {
    // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
    // actually exercised.
    const int32_t result1 = randExcluding(5, {2, 4}, sequence({2, 4, 1}));
    check(1, result1 == 1, std::format("Rejects 2, 4, then accepts 1 | Expected: 1, Got: {}", result1));

    // No rejection needed.
    const int32_t result2 = randExcluding(5, {0, 1}, sequence({3}));
    check(2, result2 == 3, std::format("No rejection needed | Expected: 3, Got: {}", result2));

    // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
    // value eventually appears (the latter with a seeded generator).
    const std::vector<int32_t> excluded = {1, 3};
    bool inRange = true;
    bool neverExcluded = true;
    for (int i = 0; i < 2000; i++) {
        const int32_t v = randExcluding(5, excluded);
        inRange = inRange && 0 <= v && v < 5;
        neverExcluded = neverExcluded && v != 1 && v != 3;
    }
    JavaRandom rng(2024);
    std::set<int32_t> results;
    for (int i = 0; i < 2000; i++) {
        results.insert(randExcluding(5, excluded, [&rng]() { return rng.nextInt(5); }));
    }
    check(3, inRange, "All results within [0, n-1]");
    check(4, neverExcluded, "No result is ever in the excluded list");
    check(5, results == std::set<int32_t>({0, 2, 4}),
          "All allowed values appeared at least once | Got: " + fmt(results));

    // Every value excluded -> no valid draw exists, should raise.
    bool raised = false;
    try {
        randExcluding(3, {0, 1, 2});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(6, raised, "All values excluded raises IllegalArgumentException");

    // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
    const bool duplicatesOk = randExcluding(3, {0, 0, 0, 1, 1}, sequence({0, 1, 2})) == 2;
    bool zeroRaises = false;
    try {
        randExcluding(0, {});
    } catch (const std::invalid_argument&) {
        zeroRaises = true;
    }
    check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
