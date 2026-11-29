/*
 * This problem was asked by Square.
 *
 * In front of you is a row of N coins, with values v1, v1, ..., vn.
 *
 * You are asked to play the following game. You and an opponent take turns
 * choosing either the first or last coin from the row, removing it from the
 * row, and receiving the value of the coin.
 *
 * Write a program that returns the maximum amount of money you can win with
 * certainty, if you move first, assuming your opponent plays optimally
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

/** Equivalent of Java's Math.floorDiv(x, 2) for int64_t. */
static int64_t floorDivByTwo(int64_t x) {
    int64_t q = x / 2;
    if (x % 2 != 0 && x < 0) {
        q--;
    }
    return q;
}

/**
 * Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
 * move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
 * diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
 *
 *     diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
 *
 * With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
 * the table is live at a time, so a single 1-D array is enough, filled by growing window length.
 *
 * Returns 0 for an empty row. Coin values are non-negative int64_t (the sum and the differences are
 * assumed to fit in an int64_t).
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
static int64_t maxGuaranteedAmount(const std::vector<int64_t>& coins) {
    const size_t n = coins.size();
    if (n == 0) {
        return 0;
    }

    std::vector<int64_t> diff = coins;                  // windows of length 1: take the only coin
    for (size_t length = 2; length <= n; length++) {
        std::vector<int64_t> next(n - length + 1);
        for (size_t i = 0; i < next.size(); i++) {
            next[i] = std::max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i]);
        }
        diff = std::move(next);
    }
    int64_t total = 0;
    for (int64_t c : coins) {
        total += c;
    }
    return floorDivByTwo(total + diff[0]);
}

static int64_t best(const std::vector<int64_t>& coins, int32_t i, int32_t j) {
    if (i > j) {
        return 0;
    }
    int64_t total = 0;
    for (int32_t k = i; k <= j; k++) {
        total += coins[static_cast<size_t>(k)];
    }
    // What the mover keeps = this window's total minus what the opponent then gets.
    return std::max(total - best(coins, i + 1, j), total - best(coins, i, j - 1));
}

/** Independent oracle: plain recursive minimax over the actual game, tracking real scores. */
static int64_t maxGuaranteedAmountMinimax(const std::vector<int64_t>& coins) {
    return best(coins, 0, static_cast<int32_t>(coins.size()) - 1);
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

/** Formats like Java's Arrays.toString: [1, 2, 3]. */
static std::string fmt(const std::vector<int64_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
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
    const std::vector<std::vector<int64_t>> inputs = {
        {1, 2, 3},                  // take 3, opponent takes 2, take 1
        {1, 2, 3, 4},               // take 4; the opponent's best answer leaves 6 for me
        {5},
        {},
        {2, 2, 2, 2},
        {4, 4},
        {8, 15, 3, 7},              // take 7, the opponent is forced into 8 or 3 and I take 15
        {1, 100, 1},                // either end gives the opponent the 100, then I take the last 1
        {3, 9, 1, 2},               // take 2: the opponent takes 3 or 1 and I take the 9
    };
    const std::vector<int64_t> expecteds = {4, 6, 5, 0, 4, 4, 22, 2, 11};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        int64_t result = maxGuaranteedAmount(inputs[i]);
        check(testNumber, result == expecteds[i],
              std::format("coins={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    testNumber++;
    JavaRandom rng(40);
    int bad = 0;
    for (int round = 0; round < 400; round++) {
        std::vector<int64_t> coins(static_cast<size_t>(rng.nextInt(11)));
        for (size_t i = 0; i < coins.size(); i++) {
            coins[i] = rng.nextInt(21);
        }
        if (maxGuaranteedAmount(coins) != maxGuaranteedAmountMinimax(coins)) {
            bad++;
        }
    }
    check(testNumber, bad == 0, std::format("400 seeded random rows match the recursive minimax | Bad: {}", bad));

    testNumber++;
    const std::vector<int64_t> coins = {1, 2, 3, 4, 5, 6};
    int64_t mine = maxGuaranteedAmount(coins);
    int64_t sum = std::accumulate(coins.begin(), coins.end(), static_cast<int64_t>(0));
    check(testNumber, mine >= sum - mine, std::format("the first player never ends up behind | Got: {} of {}", mine, sum));

    return failures > 0 ? 1 : 0;
}
