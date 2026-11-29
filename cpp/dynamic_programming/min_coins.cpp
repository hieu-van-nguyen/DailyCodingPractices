/*
 * This problem was asked by Google.
 *
 * Find the minimum number of coins required to make n cents.
 *
 * You can use standard American denominations, that is, 1c, 5c, 10c, and
 * 25c.
 *
 * For example, given n = 16, return 3 since we can make it with a 10c, a
 * 5c, and a 1c.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's java.util.Random 48-bit LCG, so seeded streams match Java exactly. */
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 means the int sum overflowed (rejection).
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (sum < 0x80000000U) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Formats a nullable Integer the way Java prints it: the number or null. */
std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

/** Formats an int list the way Java prints a List<Integer>: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

}  // namespace

/** Standard American denominations: 1c, 5c, 10c and 25c. */
static const std::vector<int32_t> US_COINS = {1, 5, 10, 25};

/**
 * Classic coin-change DP: best[a] is the fewest coins summing to a, and best[a] = 1 + min(best[a - c]) over
 * coins c <= a. Works for any coin system. (For the standard US denominations a greedy "largest coin first"
 * is also optimal, but greedy fails for other systems, e.g. coins {1, 3, 4} and n = 6; the DP does not.)
 *
 * Returns std::nullopt if n cannot be made (impossible only for coin sets without a 1c coin). A negative n
 * throws std::invalid_argument (Java IllegalArgumentException). Coins that are not positive are ignored.
 *
 * Time Complexity: O(n * len(coins))
 * Space Complexity: O(n)
 */
static std::optional<int32_t> minCoins(int32_t n, const std::vector<int32_t>& coins) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }

    constexpr int32_t unreachable = std::numeric_limits<int32_t>::max();
    std::vector<int32_t> best(static_cast<size_t>(n) + 1, 0);
    for (int32_t amount = 1; amount <= n; amount++) {
        const size_t a = static_cast<size_t>(amount);
        best[a] = unreachable;
        for (const int32_t coin : coins) {
            if (coin > 0 && coin <= amount && best[static_cast<size_t>(amount - coin)] != unreachable
                && best[static_cast<size_t>(amount - coin)] + 1 < best[a]) {
                best[a] = best[static_cast<size_t>(amount - coin)] + 1;
            }
        }
    }
    const int32_t answer = best[static_cast<size_t>(n)];
    if (answer == unreachable) {
        return std::nullopt;
    }
    return answer;
}

/** Convenience overload using the standard US denominations. */
static std::optional<int32_t> minCoins(int32_t n) {
    return minCoins(n, US_COINS);
}

/** Greedy, valid only for the US denominations; used as a cross-check. */
static int32_t minCoinsGreedyUs(int32_t n) {
    int32_t count = 0;
    for (size_t i = US_COINS.size(); i-- > 0;) {
        count += n / US_COINS[i];
        n %= US_COINS[i];
    }
    return count;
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
    const std::vector<std::vector<int32_t>> testCases = {
        {16, 3},
        {0, 0},
        {1, 1},
        {4, 4},
        {25, 1},
        {30, 2},
        {99, 9},  // 3 quarters + 2 dimes + 4 pennies
        {41, 4},  // 25 + 10 + 5 + 1
    };

    int testNumber = 0;
    for (const auto& testCase : testCases) {
        testNumber++;
        const std::optional<int32_t> result = minCoins(testCase[0]);
        check(testNumber, result.has_value() && *result == testCase[1],
              std::format("minCoins({}) | Expected: {}, Got: {}", testCase[0], testCase[1], fmt(result)));
    }

    // A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
    testNumber++;
    std::optional<int32_t> result = minCoins(6, {1, 3, 4});
    check(testNumber, result.has_value() && *result == 2,
          std::format("coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: {}", fmt(result)));

    testNumber++;
    result = minCoins(7, {2, 4});
    check(testNumber, !result.has_value(), std::format("unreachable amount | Expected: null, Got: {}", fmt(result)));

    testNumber++;
    JavaRandom rng(5);
    std::vector<int32_t> mismatches;
    for (int round = 0; round < 200; round++) {
        const int32_t n = rng.nextInt(501);
        const std::optional<int32_t> dp = minCoins(n);
        if (!dp.has_value() || *dp != minCoinsGreedyUs(n)) {
            mismatches.push_back(n);
        }
    }
    mismatches.resize(std::min<size_t>(5, mismatches.size()));
    check(testNumber, mismatches.empty(),
          "DP matches greedy on 200 seeded random US amounts | Mismatches: " + fmt(mismatches));

    testNumber++;
    try {
        minCoins(-1);
        check(testNumber, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
    } catch (const std::invalid_argument&) {
        check(testNumber, true, "n=-1 raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
