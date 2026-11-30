/*
 * This problem was asked by Glassdoor.
 *
 * An imminent hurricane threatens the coastal town of Codeville. If at most
 * two people can fit in a rescue boat, and the maximum weight limit for a
 * given boat is k, determine how many boats will be needed to save everyone.
 *
 * For example, given a population with weights [100, 200, 150, 80] and a boat
 * limit of 200, the smallest number of boats required will be three.
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Exact port of java.util.Random's 48-bit LCG (only what this file needs). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 means int overflow, so reject (computed unsigned to wrap).
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                     + static_cast<uint32_t>(m)) >= 0) {
                break;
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

}  // namespace

/**
 * Greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat anyway; the best
 * partner to offer is the lightest remaining person. If even that pair is over the limit, nobody else fits
 * with this person either (everyone else is heavier than the lightest), so the heaviest goes alone. If the
 * pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as heavy as the
 * lightest, and pairing the lightest with someone else could not leave the remaining people any better off.
 * So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too when the
 * pair fits.
 *
 * Throws std::invalid_argument (Java: IllegalArgumentException) if a weight is negative or exceeds the limit
 * (that person can never be carried), or the limit is not positive while people are waiting. The input array
 * is not modified.
 *
 * Time Complexity: O(n log n) for the sort
 * Space Complexity: O(n) for the sorted copy
 */
int32_t minBoats(const std::vector<int32_t>& weights, int32_t limit) {
    for (int32_t w : weights) {
        if (w < 0) {
            throw std::invalid_argument("weights must not be negative");
        }
    }
    if (!weights.empty()) {
        int32_t max = *std::max_element(weights.begin(), weights.end());
        if (limit <= 0 || max > limit) {
            throw std::invalid_argument("someone is too heavy for any boat");
        }
    }

    std::vector<int32_t> ordered = weights;
    std::sort(ordered.begin(), ordered.end());
    int32_t light = 0;
    int32_t heavy = static_cast<int32_t>(ordered.size()) - 1;
    int32_t boats = 0;
    while (light <= heavy) {
        if (light < heavy
            && static_cast<int64_t>(ordered[static_cast<size_t>(light)]) + ordered[static_cast<size_t>(heavy)] <= limit) {
            light++;
        }
        heavy--;
        boats++;
    }
    return boats;
}

/** Independent oracle: bitmask DP over every group of people, for small populations. */
int32_t minBoatsBySubsets(const std::vector<int32_t>& weights, int32_t limit) {
    const uint32_t n = static_cast<uint32_t>(weights.size());
    const uint32_t full = 1U << n;
    std::vector<int32_t> best(full, static_cast<int32_t>(n));
    best[0] = 0;
    for (uint32_t mask = 1; mask < full; mask++) {
        const uint32_t first = static_cast<uint32_t>(std::countr_zero(mask));
        const uint32_t rest = mask & ~(1U << first);
        best[mask] = best[rest] + 1;  // the first person rides alone
        for (uint32_t j = first + 1; j < n; j++) {
            if ((rest >> j & 1U) == 1U && static_cast<int64_t>(weights[first]) + weights[j] <= limit) {
                best[mask] = std::min(best[mask], best[rest & ~(1U << j)] + 1);
            }
        }
    }
    return best[full - 1];
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int array. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

/** Java's List<String>.toString. */
static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

int main() {
    int32_t result = minBoats({100, 200, 150, 80}, 200);
    check(1, result == 3, std::format("prompt example | Expected: 3, Got: {}", result));

    const std::vector<std::vector<int32_t>> weightLists = {{}, {50}, {100, 100}, {100, 101}, {60, 60, 60},
                                                           {10, 10, 10, 10}, {1, 2, 3, 4, 5}, {3, 5, 3, 4},
                                                           {0, 0, 0}, {5, 5, 5, 5}};
    const std::vector<int32_t> limits = {100, 100, 200, 200, 100, 100, 5, 5, 1, 10};
    const std::vector<int32_t> expecteds = {0, 1, 1, 2, 3, 2, 3, 4, 2, 2};
    // notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
    // [1,2,3,4,5] is (1,4), (2,3), (5)
    int testNumber = 1;
    for (size_t i = 0; i < weightLists.size(); i++) {
        testNumber++;
        result = minBoats(weightLists[i], limits[i]);
        check(testNumber, result == expecteds[i],
              std::format("weights={}, limit={} | Expected: {}, Got: {}", fmt(weightLists[i]), limits[i],
                          expecteds[i], result));
    }

    testNumber++;
    std::vector<std::string> errors;
    const std::vector<std::vector<int32_t>> badWeights = {{300}, {5, -1}, {5}};
    const std::vector<int32_t> badLimits = {200, 10, 0};
    for (size_t i = 0; i < badWeights.size(); i++) {
        try {
            minBoats(badWeights[i], badLimits[i]);
            errors.push_back(fmt(badWeights[i]) + ", " + std::to_string(badLimits[i]));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, errors.empty(),
          "too-heavy, negative and zero-limit cases raise IllegalArgumentException | Accepted: " + fmt(errors));

    testNumber++;
    const std::vector<int32_t> original = {100, 200, 150, 80};
    minBoats(original, 200);
    check(testNumber, original == std::vector<int32_t>{100, 200, 150, 80}, "the input array is not reordered");

    testNumber++;
    JavaRandom rng(111);
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; round++) {
        int32_t limit = rng.nextInt(15) + 1;
        std::vector<int32_t> weights(static_cast<size_t>(rng.nextInt(11)));
        for (size_t i = 0; i < weights.size(); i++) {
            weights[i] = rng.nextInt(limit + 1);
        }
        if (minBoats(weights, limit) != minBoatsBySubsets(weights, limit)) {
            bad.push_back(fmt(weights) + ", " + std::to_string(limit));
        }
    }
    std::vector<std::string> firstBad(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(testNumber, bad.empty(),
          "1500 seeded random populations match the exhaustive subset DP | Bad: " + fmt(firstBad));

    return failures > 0 ? 1 : 0;
}
