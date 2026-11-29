/*
 * This problem was asked by WeWork.
 *
 * You are given an array of integers representing coin denominations and a total amount of money.
 *
 * Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return null.
 *
 * For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
 *
 * Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins
 */

#include <algorithm>
#include <climits>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

/**
 * Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
 * best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
 * reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
 * [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns std::nullopt (Java's null)
 * when the amount cannot be made (for [5, 8] and 12, say).
 *
 * coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
 * std::invalid_argument (Java's IllegalArgumentException). Amount 0 needs 0 coins.
 *
 * Time Complexity: O(amount * number of coins)
 * Space Complexity: O(amount)
 */
static std::optional<int32_t> fewestCoins(const std::vector<int32_t>& coins, int32_t amount) {
    if (amount < 0) {
        throw std::invalid_argument("amount must be a non-negative integer");
    }
    std::vector<int32_t> denominations = coins;
    std::sort(denominations.begin(), denominations.end());
    denominations.erase(std::unique(denominations.begin(), denominations.end()), denominations.end());
    for (int32_t c : denominations) {
        if (c <= 0) {
            throw std::invalid_argument("coin denominations must be positive integers");
        }
    }
    std::vector<int32_t> best(static_cast<size_t>(amount) + 1, -1);
    best[0] = 0;
    for (int32_t target = 1; target <= amount; target++) {
        for (int32_t coin : denominations) {
            if (coin > target) {
                break;
            }
            int32_t previous = best[static_cast<size_t>(target - coin)];
            if (previous != -1 && (best[static_cast<size_t>(target)] == -1 ||
                                   previous + 1 < best[static_cast<size_t>(target)])) {
                best[static_cast<size_t>(target)] = previous + 1;
            }
        }
    }
    int32_t answer = best[static_cast<size_t>(amount)];
    if (answer == -1) {
        return std::nullopt;
    }
    return answer;
}

/** Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins. */
static std::optional<int32_t> fewestCoinsByBfs(const std::vector<int32_t>& coins, int32_t amount) {
    std::unordered_set<int64_t> seen;
    seen.insert(0);
    std::deque<std::pair<int64_t, int64_t>> queue;
    queue.push_back({0, 0});
    while (!queue.empty()) {
        auto [total, used] = queue.front();
        queue.pop_front();
        if (total == amount) {
            return static_cast<int32_t>(used);
        }
        for (int32_t coin : coins) {
            if (total + coin <= amount && !seen.contains(total + coin)) {
                seen.insert(total + coin);
                queue.push_back({total + coin, used + 1});
            }
        }
    }
    return std::nullopt;
}

/** Formats like Java's Arrays.toString: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/** Formats an optional like Java prints an Integer: the number or "null". */
static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : std::string("null");
}

/** Java's java.util.Random 48-bit linear congruential generator (exact stream). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;
             static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound) +
                                  static_cast<uint32_t>(m)) < 0;
             u = next(31)) {
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    std::optional<int32_t> result = fewestCoins({1, 5, 10}, 56);
    check(1, result == std::optional<int32_t>(7), "prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: " + fmt(result));

    result = fewestCoins({5, 8}, 15);
    check(2, result == std::optional<int32_t>(3), "prompt example 2: 15 with [5, 8] | Expected: 3, Got: " + fmt(result));

    const std::vector<std::vector<int32_t>> coinSets = {
        {1, 5, 10}, {5, 8}, {5, 8}, {2}, {2}, {1}, {1, 3, 4}, {3, 4, 1}, {186, 419, 83, 408}, {5, 8}, {7, 7, 7}, {}, {},
    };
    const std::vector<int32_t> amounts = {0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5};
    const std::vector<std::optional<int32_t>> expecteds = {0, std::nullopt, 2, std::nullopt, 2, 7, 2, 2, 20,
                                                           std::nullopt, 3, 0, std::nullopt};
    int testNumber = 2;
    for (size_t i = 0; i < coinSets.size(); i++) {
        testNumber++;
        std::optional<int32_t> got = fewestCoins(coinSets[i], amounts[i]);
        check(testNumber, got == expecteds[i] && got == fewestCoinsByBfs(coinSets[i], amounts[i]),
              std::format("coins {}, amount {} | Expected: {}, Got: {}", fmt(coinSets[i]), amounts[i],
                          fmt(expecteds[i]), fmt(got)));
    }

    testNumber++;
    // Python also feeds floats, strings and booleans here; those cannot be expressed with int parameters.
    const std::vector<std::pair<std::vector<int32_t>, int32_t>> invalid = {{{1, 2}, -1}, {{0, 1}, 3}, {{-2, 1}, 3}};
    std::vector<std::string> accepted;
    for (const auto& input : invalid) {
        try {
            fewestCoins(input.first, input.second);
            accepted.push_back(fmt(input.first) + "/" + std::to_string(input.second));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    std::string acceptedText = "[";
    for (size_t i = 0; i < accepted.size(); i++) {
        acceptedText += (i > 0 ? ", " : "") + accepted[i];
    }
    acceptedText += "]";
    check(testNumber, accepted.empty(),
          "negative amounts and non-positive coins raise IllegalArgumentException | Accepted: " + acceptedText);

    testNumber++;
    JavaRandom rng(188);
    int bad = 0;
    int impossible = 0;
    for (int round = 0; round < 1500; round++) {
        std::vector<int32_t> coins(static_cast<size_t>(rng.nextInt(5)));
        for (size_t i = 0; i < coins.size(); i++) {
            coins[i] = 1 + rng.nextInt(12);
        }
        int32_t amount = rng.nextInt(61);
        std::optional<int32_t> got = fewestCoins(coins, amount);
        if (!got.has_value()) {
            impossible++;
        }
        if (got != fewestCoinsByBfs(coins, amount)) {
            bad++;
        }
    }
    check(testNumber, bad == 0 && impossible > 100,
          std::format("1500 seeded random cases ({} impossible) match breadth-first search | Bad: {}", impossible, bad));

    testNumber++;
    check(testNumber,
          fewestCoins({1, 5, 10, 25, 50, 100}, 100'000) == std::optional<int32_t>(1000) &&
              !fewestCoins({2, 4}, 99'999).has_value(),
          "amounts of 100000 run in O(amount * coins)");

    testNumber++;
    // Java-only: a coin as large as Integer.MAX_VALUE must neither overflow nor be wrongly used.
    check(testNumber,
          !fewestCoins({INT32_MAX}, 10).has_value() &&
              fewestCoins({INT32_MAX, 3}, 9) == std::optional<int32_t>(3) &&
              fewestCoinsByBfs({INT32_MAX, 3}, 9) == std::optional<int32_t>(3),
          "extreme coin values (Integer.MAX_VALUE) are handled without overflow");

    return failures > 0 ? 1 : 0;
}
