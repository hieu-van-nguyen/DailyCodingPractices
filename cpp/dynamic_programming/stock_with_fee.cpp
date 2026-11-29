/*
 * This problem was asked by Affirm.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock. You're also given
 * a number fee that represents a transaction fee for each buy and sell
 * transaction.
 *
 * You must buy before you can sell the stock, but you can make as many
 * transactions as you like.
 *
 * For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
 * since you could buy the stock at 1 dollar, and sell at 8 dollars, and
 * then buy it at 4 dollars and sell it at 10 dollars. Since we did two
 * transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
 * 4 dollars of fees.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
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

/** Java's Math.subtractExact for long: throws instead of wrapping. */
int64_t subtractExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_sub_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * Two-state DP, one pass. {@code cash} is the best profit while holding no stock, {@code held} the best profit
 * while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
 * example does: two transactions, a $4 fee), here at the moment of sale:
 *
 *     cash = max(cash, held + price - fee)    // sell today, or stay out
 *     held = max(held, cash - price)          // buy today, or keep holding
 *
 * {@code held} starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
 * a boolean flag plays that role so no sentinel value can overflow. The answer is {@code cash} after the last
 * day; because doing nothing is allowed, it is never negative. Arithmetic uses overflow-checked helpers (Java's
 * {@code Math.*Exact}), so values beyond the long range throw std::overflow_error rather than silently wrapping.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
int64_t maxProfitWithFee(const std::vector<int64_t>& prices, int64_t fee) {
    int64_t cash = 0;
    int64_t held = 0;
    bool canHold = false;
    for (int64_t price : prices) {
        if (canHold) {
            cash = std::max(cash, subtractExact(addExact(held, price), fee));
        }
        const int64_t buy = subtractExact(cash, price);
        if (!canHold || buy > held) {
            held = buy;
            canHold = true;
        }
    }
    return cash;
}

void explore(const std::vector<int64_t>& prices, int64_t fee, size_t day, bool holding, int64_t profit,
             int64_t& best) {
    if (day == prices.size()) {
        if (!holding) {
            best = std::max(best, profit);
        }
        return;
    }
    explore(prices, fee, day + 1, holding, profit, best);                              // do nothing
    if (holding) {
        explore(prices, fee, day + 1, false, profit + prices[day] - fee, best);        // sell, pay the fee
    } else {
        explore(prices, fee, day + 1, true, profit - prices[day], best);               // buy
    }
}

/** Independent oracle: try every do-nothing / buy / sell choice per day (n small). */
int64_t maxProfitWithFeeBruteForce(const std::vector<int64_t>& prices, int64_t fee) {
    int64_t best = 0;
    explore(prices, fee, 0, false, 0, best);
    return best;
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

/** Java's Arrays.toString form: [1, 2, 3]. */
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

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::vector<int64_t>> pricesCases = {
        {1, 3, 2, 8, 4, 10},
        {},
        {5},
        {5, 4, 3, 2, 1},                // prices only fall: never trade
        {1, 2, 3, 4, 5},                // one long hold: 5 - 1 - 1
        {1, 3, 7, 5, 10, 3},            // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
        {1, 5},                         // the fee exceeds the gain
        {1, 4, 1, 4},                   // two trips of 3, fee 1 each
        {2, 2, 2},
    };
    const std::vector<int64_t> fees = {2, 2, 1, 0, 1, 3, 10, 1, 0};
    const std::vector<int64_t> expecteds = {9, 0, 0, 0, 3, 6, 0, 4, 0};
    int number = 0;
    for (size_t i = 0; i < pricesCases.size(); i++) {
        number++;
        const int64_t result = maxProfitWithFee(pricesCases[i], fees[i]);
        check(number, result == expecteds[i],
              std::format("prices={}, fee={} | Expected: {}, Got: {}", fmt(pricesCases[i]), fees[i], expecteds[i],
                          result));
    }

    number++;
    JavaRandom rng(13);
    int bad = 0;
    for (int round = 0; round < 300; round++) {
        std::vector<int64_t> prices(static_cast<size_t>(rng.nextInt(9)), 0);
        for (auto& price : prices) {
            price = 1 + rng.nextInt(12);
        }
        const int64_t fee = rng.nextInt(5);
        if (maxProfitWithFee(prices, fee) != maxProfitWithFeeBruteForce(prices, fee)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("300 seeded random cases match the exhaustive search | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
