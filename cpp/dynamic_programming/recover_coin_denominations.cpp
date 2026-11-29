/*
 * This problem was asked by Snapchat.
 *
 * You are given an array of length N, where each element i represents the
 * number of ways we can produce i units of change. For example, [1, 0, 1, 1,
 * 2] would indicate that there is only one way to make 0, 2, or 3 units, and
 * two ways of making 4 units.
 *
 * Given such an array, determine the denominations that must be in use. In
 * the case above, for example, there must be coins with value 2, 3, and 4
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's Math.addExact for long: throws instead of wrapping. */
int64_t addExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_add_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
 * order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
 * the result is still {@code [1]} (the Python {@code [1] + [0] * (n - 1)} behaves the same way). Coins must be
 * positive; counts that overflow a long throw std::overflow_error (Java's ArithmeticException).
 *
 * Time Complexity: O(coins * n)
 * Space Complexity: O(n)
 */
std::vector<int64_t> waysFromCoins(const std::vector<int32_t>& coins, int32_t n) {
    std::vector<int64_t> ways(static_cast<size_t>(std::max(n, 1)), 0);
    ways[0] = 1;
    for (int32_t coin : coins) {
        if (coin < 1) {
            throw std::invalid_argument("coins must be positive");
        }
        for (int32_t amount = coin; amount < n; amount++) {
            const auto a = static_cast<size_t>(amount);
            ways[a] = addExact(ways[a], ways[a - static_cast<size_t>(coin)]);
        }
    }
    return ways;
}

/**
 * Runs the coin-change DP in reverse. Keep {@code current}, the ways array produced by the coins found so far
 * (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
 * - if current[i] == ways[i], no coin of value i is needed;
 * - if current[i] < ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
 *   way to make i: the coin by itself), so i is a denomination: add it to {@code current} with the usual
 *   unbounded update;
 * - if current[i] > ways[i], no set of coins fits: std::invalid_argument.
 * Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
 * {@code current} must equal {@code ways} exactly (e.g. a shortfall of 2 at one amount is impossible: a single
 * new coin only adds 1), otherwise std::invalid_argument.
 *
 * The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
 * be 1 (one way, using no coins), and the array must not be empty (or std::nullopt / nullptr). A count that
 * would overflow a long can never equal the (long) target, so it is reported as an invalid array as well.
 *
 * Time Complexity: O(N * D), D = number of denominations found (at most N)
 * Space Complexity: O(N)
 */
std::vector<int32_t> recoverDenominations(const std::vector<int64_t>& ways) {
    if (ways.empty() || ways[0] != 1) {
        throw std::invalid_argument("ways[0] must be 1: there is exactly one way to make 0");
    }
    for (int64_t w : ways) {
        if (w < 0) {
            throw std::invalid_argument("counts must be non-negative integers");
        }
    }
    const size_t n = ways.size();
    std::vector<int64_t> current(n, 0);
    current[0] = 1;
    std::vector<int32_t> coins;
    try {
        for (size_t amount = 1; amount < n; amount++) {
            if (current[amount] > ways[amount]) {
                throw std::invalid_argument(
                    std::format("no coin set gives {} ways to make {}", ways[amount], amount));
            }
            if (current[amount] < ways[amount]) {
                coins.push_back(static_cast<int32_t>(amount));
                for (size_t total = amount; total < n; total++) {
                    current[total] = addExact(current[total], current[total - amount]);
                }
            }
        }
    } catch (const std::overflow_error&) {
        throw std::invalid_argument("the array is not the ways-to-make-change of any set of coins");
    }
    if (current != ways) {
        throw std::invalid_argument("the array is not the ways-to-make-change of any set of coins");
    }
    return coins;
}

/** Java's null-array case: always rejected. */
std::vector<int32_t> recoverDenominations(std::nullptr_t) {
    throw std::invalid_argument("ways[0] must be 1: there is exactly one way to make 0");
}

/**
 * Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
 * array going forward, and return the subsets that match (there is at most one).
 */
std::vector<std::vector<int32_t>> denominationsBySubsets(const std::vector<int64_t>& ways) {
    const auto n = static_cast<int32_t>(ways.size());
    std::vector<std::vector<int32_t>> matches;
    const int32_t values = std::max(n - 1, 0);
    for (int32_t mask = 0; mask < (1 << values); mask++) {
        std::vector<int32_t> coins;
        for (int32_t bit = 0; bit < values; bit++) {
            if ((mask & (1 << bit)) != 0) {
                coins.push_back(bit + 1);
            }
        }
        if (waysFromCoins(coins, n) == ways) {
            matches.push_back(coins);
        }
    }
    return matches;
}

// --- Test Suite ---

/** Java's exact java.util.Random 48-bit LCG. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r; static_cast<int64_t>(u) - (r = u % bound) + m > INT32_MAX; u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Collections.shuffle(list, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rng) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; i--) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rng.nextInt(i))]);
    }
}

/** Java's List/Arrays.toString form: [1, 2, 3]. */
template <typename T>
std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

/** list.subList(0, min(k, size)). */
template <typename T>
std::vector<T> head(const std::vector<T>& values, size_t k) {
    return std::vector<T>(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(std::min(k, values.size())));
}

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<int32_t> promptExpected{2, 3, 4};
    const std::vector<int32_t> prompt = recoverDenominations(std::vector<int64_t>{1, 0, 1, 1, 2});
    check(1, prompt == promptExpected, "prompt example | Expected: [2, 3, 4], Got: " + fmt(prompt));
    check(2, waysFromCoins({2, 3, 4}, 5) == std::vector<int64_t>({1, 0, 1, 1, 2}),
          "going forward from [2, 3, 4] gives the prompt's array back");

    const std::vector<std::vector<int64_t>> waysCases = {
        {1},
        {1, 1},
        {1, 1, 1, 1, 1},                          // only pennies: one way to make anything
        {1, 1, 2, 2, 3, 3},
        {1, 0, 1, 0, 1, 0, 1},
        {1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14},     // partitions into parts of size at most 3
    };
    const std::vector<std::vector<int32_t>> expecteds = {{}, {1}, {1}, {1, 2}, {2}, {1, 2, 3}};
    int number = 2;
    for (size_t i = 0; i < waysCases.size(); i++) {
        number++;
        const std::vector<int32_t> result = recoverDenominations(waysCases[i]);
        const std::vector<int64_t> forward = waysFromCoins(result, static_cast<int32_t>(waysCases[i].size()));
        check(number, result == expecteds[i] && forward == waysCases[i],
              "ways=" + fmt(waysCases[i]) + " | Expected: " + fmt(expecteds[i]) + ", Got: " + fmt(result));
    }

    number++;
    // The Python case [1, 0.5] (a non-integer count) cannot be expressed with int64_t; std::nullopt stands in.
    const std::vector<std::optional<std::vector<int64_t>>> invalid = {
        std::vector<int64_t>{}, std::vector<int64_t>{0}, std::vector<int64_t>{2}, std::vector<int64_t>{1, 2},
        std::vector<int64_t>{1, 0, 0, 2}, std::vector<int64_t>{1, 3, 3}, std::vector<int64_t>{1, -1}, std::nullopt};
    std::vector<std::string> errors;
    for (const auto& bad : invalid) {
        try {
            if (bad.has_value()) {
                recoverDenominations(*bad);
            } else {
                recoverDenominations(nullptr);
            }
            errors.push_back(bad.has_value() ? fmt(*bad) : std::string("null"));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(),
          "arrays no coin set can produce raise IllegalArgumentException | Accepted: " + fmt(errors));

    number++;
    JavaRandom rng(129);
    std::vector<std::string> bad;
    for (int round = 0; round < 500; round++) {
        const int32_t n = 1 + rng.nextInt(30);
        std::vector<int32_t> coins;
        if (n > 1) {
            std::vector<int32_t> pool;
            for (int32_t v = 1; v < n; v++) {
                pool.push_back(v);
            }
            shuffle(pool, rng);
            const int32_t size = rng.nextInt(std::min(5, n - 1) + 1);
            coins.assign(pool.begin(), pool.begin() + size);
            std::sort(coins.begin(), coins.end());
        }
        const std::vector<int64_t> ways = waysFromCoins(coins, n);
        // only coins that fit below n leave a trace in the first n entries; all of them do here
        if (recoverDenominations(ways) != coins) {
            bad.push_back(fmt(coins) + " n=" + std::to_string(n));
        }
    }
    check(number, bad.empty(),
          "500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: "
              + fmt(head(bad, 2)));

    number++;
    std::vector<std::string> badArrays;
    int validCount = 0;
    int invalidCount = 0;
    for (int round = 0; round < 1500; round++) {
        const int32_t n = 1 + rng.nextInt(8);
        std::vector<int64_t> ways(static_cast<size_t>(n), 0);
        ways[0] = 1;
        for (size_t i = 1; i < ways.size(); i++) {
            ways[i] = rng.nextInt(4);
        }
        const std::vector<std::vector<int32_t>> oracle = denominationsBySubsets(ways);
        std::optional<std::vector<int32_t>> result;
        try {
            result = recoverDenominations(ways);
        } catch (const std::invalid_argument&) {
            result = std::nullopt;
        }
        if (result.has_value()) {
            validCount++;
        } else {
            invalidCount++;
        }
        if ((oracle.empty() && result.has_value()) || (!oracle.empty() && (!result.has_value() || oracle[0] != *result))
            || oracle.size() > 1) {
            badArrays.push_back(fmt(ways));
        }
    }
    const bool ok = badArrays.empty() && validCount > 100 && invalidCount > 100;
    check(number, ok,
          std::format("1500 seeded random small arrays: accepted exactly when some coin set produces them, "
                      "with the same answer as trying every subset ({} valid, {} not) | Bad: {}",
                      validCount, invalidCount, fmt(head(badArrays, 2))));

    return failures > 0 ? 1 : 0;
}
