/*
 * This problem was asked by Goldman Sachs.
 *
 * You are given N identical eggs and access to a building with k floors.
 * Your task is to find the lowest floor that will cause an egg to break, if
 * dropped from that floor. Once an egg breaks, it cannot be dropped again.
 * If an egg breaks when dropped from the xth floor, you can assume it will
 * also break when dropped from any floor greater than x.
 *
 * Write an algorithm that finds the minimum number of trial drops it will
 * take, in the worst case, to identify this floor.
 *
 * For example, if N = 1 and k = 5, we will need to try dropping the egg at
 * every floor, beginning with the first, until we reach the fifth floor, so
 * our solution will be 5.
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Turn the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be that
 * number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
 * drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
 * from is settled by this very drop:
 *
 *     f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
 *
 * The answer is the smallest m with f(m, eggs) >= floors. The count grows quickly, so m stays small: at most
 * floors, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
 * increasing m. (Having more eggs than floors never helps, so the row length is capped at floors;
 * this only avoids allocating a huge array for absurd egg counts.)
 *
 * Returns 0 for 0 floors. Throws std::invalid_argument if eggs < 1 or floors < 0.
 *
 * Time Complexity: O(eggs * m) where m is the answer (m <= floors)
 * Space Complexity: O(eggs)
 */
static int32_t minTrials(int32_t eggs, int32_t floors) {
    if (eggs < 1 || floors < 0) {
        throw std::invalid_argument("need at least one egg and a non-negative number of floors");
    }

    const int32_t usable = std::max(1, std::min(eggs, floors));
    // covered[e] = floors resolvable with the current m drops and e eggs
    std::vector<int64_t> covered(static_cast<size_t>(usable) + 1, 0);
    int32_t drops = 0;
    while (covered[static_cast<size_t>(usable)] < floors) {
        drops++;
        for (int32_t e = usable; e > 0; e--) {
            const size_t at = static_cast<size_t>(e);
            covered[at] = covered[at - 1] + covered[at] + 1;
        }
    }
    return drops;
}

/**
 * Independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop from and taking the
 * worse of (egg breaks, egg survives).
 */
static int32_t minTrialsClassic(int32_t eggs, int32_t floors) {
    if (eggs < 1) {
        return 0;  // Java's table would have no row 1 here; the only call with eggs < 1 is never made
    }
    const size_t rows = static_cast<size_t>(eggs) + 1;
    const size_t cols = static_cast<size_t>(floors) + 1;
    std::vector<std::vector<int32_t>> table(rows, std::vector<int32_t>(cols, 0));
    for (size_t f = 1; f < cols; f++) {
        table[1][f] = static_cast<int32_t>(f);
    }
    for (size_t e = 2; e < rows; e++) {
        for (size_t f = 1; f < cols; f++) {
            int32_t best = std::numeric_limits<int32_t>::max();
            for (size_t x = 1; x <= f; x++) {
                best = std::min(best, std::max(table[e - 1][x - 1], table[e][f - x]));
            }
            table[e][f] = 1 + best;
        }
    }
    return table[static_cast<size_t>(eggs)][static_cast<size_t>(floors)];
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
    const std::array<std::array<int32_t, 3>, 10> cases = {{
        {1, 5, 5},          // prompt example: linear search
        {1, 1, 1},
        {1, 100, 100},
        {2, 36, 8},         // 1 + 2 + ... + 8 = 36
        {2, 100, 14},       // the well-known answer
        {3, 14, 4},
        {2, 1, 1},
        {5, 0, 0},
        {10, 100, 7},       // enough eggs for plain binary search: ceil(log2(101)) = 7
        {100, 1000, 10},    // still binary search: ceil(log2(1001)) = 10
    }};

    int number = 0;
    for (const auto& c : cases) {
        number++;
        const int32_t result = minTrials(c[0], c[1]);
        check(number, result == c[2],
              std::format("eggs={}, floors={} | Expected: {}, Got: {}", c[0], c[1], c[2], result));
    }

    number++;
    std::string bad;
    for (int32_t e = 1; e <= 5; e++) {
        for (int32_t f = 0; f <= 30; f++) {
            if (minTrials(e, f) != minTrialsClassic(e, f)) {
                bad += std::format("({}, {}) ", e, f);
            }
        }
    }
    check(number, bad.empty(), "eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: " + bad);

    number++;
    const int64_t result = minTrials(2, 1'000'000'000);
    const bool ok = result * (result + 1) / 2 >= 1'000'000'000LL && 1'000'000'000LL > (result - 1) * result / 2;
    check(number, ok, std::format("two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: {}", result));

    const std::array<std::array<int32_t, 2>, 2> invalid = {{{0, 5}, {2, -1}}};
    for (const auto& c : invalid) {
        number++;
        try {
            minTrials(c[0], c[1]);
            check(number, false,
                  std::format("eggs={}, floors={} | Expected: IllegalArgumentException", c[0], c[1]));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("eggs={}, floors={} raises IllegalArgumentException", c[0], c[1]));
        }
    }

    return failures > 0 ? 1 : 0;
}
