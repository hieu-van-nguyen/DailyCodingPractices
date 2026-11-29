/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers representing the stock prices of a company in
 * chronological order and an integer k, return the maximum profit you can
 * make from k buys and sells. You must buy the stock before you can sell
 * it, and you must sell the stock before you can buy it again.
 *
 * For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
 * return 3
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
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

/** Formats an int list the way Java's Arrays.toString does: [1, 2, 3]. */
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

/** Formats a string list the way Java prints a List<String>: [a, b]. */
std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

constexpr int64_t kNegInf = std::numeric_limits<int64_t>::min() / 2;

int64_t bestFrom(const std::vector<int32_t>& prices, size_t day, bool holding, int32_t left) {
    if (day == prices.size()) {
        return 0;
    }
    int64_t result = bestFrom(prices, day + 1, holding, left);  // do nothing today
    if (holding) {
        result = std::max(result, prices[day] + bestFrom(prices, day + 1, false, left));  // sell
    } else if (left > 0) {
        result = std::max(result, -static_cast<int64_t>(prices[day]) + bestFrom(prices, day + 1, true, left - 1));  // buy
    }
    return result;
}

}  // namespace

/**
 * "At most k" transactions (fewer is allowed when extra trades would only lose money). Track, for each
 * transaction count t, the best cash balance while holding the t-th purchase (buy[t]) and the best
 * balance after completing t sales (sell[t]), updating both on every price in order.
 *
 * Shortcut: with k >= n / 2 (integer division) the limit can't bind (a profitable trade needs at least two
 * days), so the answer is simply the sum of every day-over-day price increase. Balances are kept in int64_t.
 *
 * Time Complexity: O(n * k), or O(n) when k >= n / 2
 * Space Complexity: O(k)
 */
static int64_t maxProfit(int32_t k, const std::vector<int32_t>& prices) {
    const int32_t n = static_cast<int32_t>(prices.size());
    if (k <= 0 || n < 2) {
        return 0;
    }

    if (k >= n / 2) {
        int64_t total = 0;
        for (size_t i = 1; i < prices.size(); i++) {
            total += std::max<int64_t>(0, static_cast<int64_t>(prices[i]) - prices[i - 1]);
        }
        return total;
    }

    std::vector<int64_t> buy(static_cast<size_t>(k) + 1, kNegInf);
    std::vector<int64_t> sell(static_cast<size_t>(k) + 1, 0);
    for (const int32_t price : prices) {
        for (size_t t = 1; t <= static_cast<size_t>(k); t++) {
            buy[t] = std::max(buy[t], sell[t - 1] - price);
            sell[t] = std::max(sell[t], buy[t] + price);
        }
    }
    return sell[static_cast<size_t>(k)];
}

/** Independent exhaustive search, used only to cross-check small inputs. */
static int64_t bruteForce(int32_t k, const std::vector<int32_t>& prices) {
    return bestFrom(prices, 0, false, k);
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
    constexpr int32_t kIntMax = std::numeric_limits<int32_t>::max();
    constexpr int32_t kIntMin = std::numeric_limits<int32_t>::min();

    const std::vector<int32_t> ks = {2, 1, 0, 3, 100, 2, 2, 2, 3, 2};
    const std::vector<std::vector<int32_t>> pricesList = {
        {5, 2, 4, 0, 1},
        {5, 2, 4, 0, 1},
        {1, 2, 3},
        {},
        {5, 2, 4, 0, 1},     // k far above what's useful
        {1, 2, 3, 4, 5},     // one long climb beats splitting it
        {5, 4, 3, 2, 1},     // always falling -> never trade
        {3, 2, 6, 5, 0, 3},
        {1, 5, 2, 8, 3, 9},  // k >= n / 2: sum of every uptick
        {1, 5, 2, 8, 3, 9},  // k binds: 1 -> 8 and 3 -> 9
    };
    const std::vector<int64_t> expecteds = {3, 2, 0, 0, 3, 4, 0, 7, 16, 13};

    int testNumber = 0;
    for (size_t i = 0; i < ks.size(); i++) {
        testNumber++;
        const int64_t result = maxProfit(ks[i], pricesList[i]);
        check(testNumber, result == expecteds[i],
              std::format("k={}, prices={} | Expected: {}, Got: {}", ks[i], fmt(pricesList[i]), expecteds[i], result));
    }

    // Cross-check against the exhaustive search on seeded random inputs.
    testNumber++;
    JavaRandom rng(2024);
    std::vector<std::string> mismatches;
    for (int round = 0; round < 300; round++) {
        std::vector<int32_t> prices(static_cast<size_t>(rng.nextInt(9)));
        for (size_t i = 0; i < prices.size(); i++) {
            prices[i] = rng.nextInt(10);
        }
        const int32_t k = rng.nextInt(5);
        if (maxProfit(k, prices) != bruteForce(k, prices)) {
            mismatches.push_back(std::format("k={} {}", k, fmt(prices)));
        }
    }
    mismatches.resize(std::min<size_t>(3, mismatches.size()));
    check(testNumber, mismatches.empty(),
          "300 seeded random cases match exhaustive search | Mismatches: " + fmt(mismatches));

    testNumber++;
    check(testNumber,
          maxProfit(1, {kIntMin, kIntMax, 0, 0}) == 0xFFFFFFFFLL
              && maxProfit(5, {0, kIntMax, 0, kIntMax}) == 2LL * kIntMax,
          "profits beyond the int range are computed in longs");

    return failures > 0 ? 1 : 0;
}
