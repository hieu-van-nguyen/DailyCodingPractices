/*
 * This problem was asked by Triplebyte.
 *
 * You are given n numbers as well as n probabilities that sum up to 1.
 * Write a function to generate one of the numbers with its corresponding
 * probability.
 *
 * For example, given the numbers [1, 2, 3, 4] and probabilities
 * [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
 * 50% of the time, and 3 and 4 20% of the time.
 *
 * You can generate random numbers between 0 and 1 uniformly
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <iostream>
#include <random>
#include <set>
#include <stdexcept>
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

/** Stand-in for Math.random(): a shared generator seeded from std::random_device. */
static double mathRandom() {
    static thread_local JavaRandom rng(static_cast<int64_t>(std::random_device{}()) << 20
                                       ^ static_cast<int64_t>(std::random_device{}()));
    return rng.nextDouble();
}

/**
 * Builds the cumulative distribution once, so each draw is a binary search: with probabilities
 * [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
 * the first bucket whose cumulative sum is greater than u.
 *
 * Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
 * value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
 * the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
 * clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
 *
 * uniform is injectable so tests can supply exact draws (the default is mathRandom, i.e. Math.random()).
 *
 * Throws std::invalid_argument if the lengths differ (or are empty), a probability is negative,
 * or the probabilities don't sum to 1 (within 1e-9).
 *
 * Time Complexity: O(n) to build, O(log n) per draw
 * Space Complexity: O(n)
 */
template <typename T>
static std::function<T()> makeWeightedChooser(const std::vector<T>& numbers, const std::vector<double>& probabilities,
                                              std::function<double()> uniform = mathRandom) {
    if (numbers.size() != probabilities.size() || numbers.empty()) {
        throw std::invalid_argument("numbers and probabilities must be non-empty and the same length");
    }
    double total = 0.0;
    for (const double p : probabilities) {
        if (p < 0) {
            throw std::invalid_argument("probabilities must be non-negative");
        }
        total += p;
    }
    if (std::abs(total - 1.0) > 1e-9) {
        throw std::invalid_argument("probabilities must sum to 1");
    }

    std::vector<double> cumulative(probabilities.size());
    double running = 0.0;
    for (std::size_t i = 0; i < probabilities.size(); i++) {
        running += probabilities[i];
        cumulative[i] = running;
    }
    std::vector<T> values = numbers;
    const std::size_t last = values.size() - 1;

    return [cumulative = std::move(cumulative), values = std::move(values), last,
            uniform = std::move(uniform)]() -> T {
        const double u = uniform();
        auto lo = std::uint32_t{0};
        auto hi = static_cast<std::uint32_t>(cumulative.size());
        while (lo < hi) {                       // first index whose cumulative sum is greater than u
            const std::uint32_t mid = (lo + hi) >> 1;
            if (cumulative[mid] > u) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        return values[std::min(static_cast<std::size_t>(lo), last)];
    };
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::function<double()> draws(std::vector<double> values) {
    return [values = std::move(values), position = std::size_t{0}]() mutable { return values.at(position++); };
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    const std::vector<int32_t> numbers = {1, 2, 3, 4};
    const std::vector<double> probabilities = {0.1, 0.5, 0.2, 0.2};

    // Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
    const std::vector<double> edgeDraws = {0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999};
    const std::vector<int32_t> expected = {1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4};
    std::function<int32_t()> choose = makeWeightedChooser(numbers, probabilities, draws(edgeDraws));
    std::vector<int32_t> got(edgeDraws.size());
    for (std::size_t i = 0; i < got.size(); i++) {
        got[i] = choose();
    }
    check(1, got == expected, "bucket edges incl. exact 0.1 -> 2 | Expected: " + fmt(expected) + ", Got: " + fmt(got));

    // Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
    // last bucket, not overflow.
    std::function<std::string()> sloppy = makeWeightedChooser(std::vector<std::string>{"a", "b", "c"},
                                                              std::vector<double>{0.1, 0.2, 0.7},
                                                              []() { return 0.9999999999999999; });
    check(2, sloppy() == "c", "draw just below 1.0 resolves to the last bucket");

    std::function<std::string()> single = makeWeightedChooser(std::vector<std::string>{"only"},
                                                              std::vector<double>{1.0}, []() { return 0.5; });
    check(3, single() == "only", "single outcome");

    std::function<std::string()> zeroWeight = makeWeightedChooser(std::vector<std::string>{"x", "y", "z"},
                                                                  std::vector<double>{0.5, 0.0, 0.5},
                                                                  draws({0.0, 0.49, 0.5, 0.99}));
    std::vector<std::string> zeroGot(4);
    for (std::size_t i = 0; i < zeroGot.size(); i++) {
        zeroGot[i] = zeroWeight();
    }
    check(4, zeroGot == std::vector<std::string>{"x", "x", "z", "z"},
          "zero-probability outcome is never chosen | Got: " + fmt(zeroGot));

    const std::vector<std::string> badNames = {"lengths differ", "does not sum to 1", "negative probability", "empty"};
    const std::vector<std::function<void()>> badCalls = {
        []() { makeWeightedChooser(std::vector<int32_t>{1, 2}, std::vector<double>{1.0}); },
        []() { makeWeightedChooser(std::vector<int32_t>{1, 2}, std::vector<double>{0.5, 0.6}); },
        []() { makeWeightedChooser(std::vector<int32_t>{1, 2}, std::vector<double>{1.5, -0.5}); },
        []() { makeWeightedChooser(std::vector<int32_t>{}, std::vector<double>{}); },
    };
    int number = 4;
    for (std::size_t i = 0; i < badCalls.size(); i++) {
        number++;
        bool threw = false;
        try {
            badCalls[i]();
        } catch (const std::invalid_argument&) {
            threw = true;
        }
        check(number, threw, badNames[i] + " raises IllegalArgumentException");
    }

    // Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
    // and all four appear) -- no frequency assertions.
    number++;
    JavaRandom rng(99);
    std::function<int32_t()> live = makeWeightedChooser(numbers, probabilities, [&rng]() { return rng.nextDouble(); });
    std::set<int32_t> results;
    for (int i = 0; i < 2000; i++) {
        results.insert(live());
    }
    check(number, results == std::set<int32_t>(numbers.begin(), numbers.end()),
          "seeded live draws only produce the given numbers, all of them appear");

    return failures > 0 ? 1 : 0;
}
