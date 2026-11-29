/*
 * This problem was asked by Facebook.
 *
 * A builder is looking to build a row of N houses that can be of K different
 * colors. He has a goal of minimizing cost while ensuring that no two
 * neighboring houses are of the same color.
 *
 * Given an N by K matrix where the nth row and kth column represents the cost
 * to build the nth house with kth color, return the minimum cost which
 * achieves this goal.
 *
 * Design note: if N > 1 and K == 1, there is no valid coloring (every house
 * would be forced to share the one available color with its neighbor), so
 * this implementation throws std::invalid_argument (Java's IllegalArgumentException)
 * rather than returning a bogus number.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

/** Java's java.util.Random 48-bit linear congruential generator (exact stream). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 in wrapping int arithmetic.
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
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

/**
 * Row-by-row DP. For each house, the best cost to paint it color c is
 * costs[i][c] plus the best previous-row cost among colors != c. Rather
 * than scanning all K previous colors for every color (O(K^2) per row),
 * we only need the previous row's smallest cost and, for the one color
 * that achieves it, the second-smallest -- both computable in O(K) per
 * row.
 *
 * No houses gives 0. Throws std::invalid_argument when N > 1 and K == 1 (no valid
 * coloring) or when there are houses but no colors (the Python original fails the same way on an empty
 * minimum). Totals are accumulated in an int64_t.
 *
 * Time Complexity: O(N * K)
 * Space Complexity: O(K) (rolling previous-row costs)
 */
int64_t paintHouse(const std::vector<std::vector<int32_t>>& costs) {
    if (costs.empty()) {
        return 0;
    }

    const size_t n = costs.size();
    const size_t k = costs[0].size();

    if (n > 1 && k == 1) {
        throw std::invalid_argument("no valid coloring: N > 1 houses but only 1 color available");
    }
    if (k == 0) {
        throw std::invalid_argument("no colors available");
    }

    std::vector<int64_t> prev(k);
    for (size_t c = 0; c < k; c++) {
        prev[c] = costs[0][c];
    }

    for (size_t i = 1; i < n; i++) {
        size_t min1Idx = 0;
        for (size_t j = 1; j < k; j++) {
            if (prev[j] < prev[min1Idx]) {
                min1Idx = j;
            }
        }
        const int64_t min1 = prev[min1Idx];
        int64_t min2 = std::numeric_limits<int64_t>::max();
        for (size_t j = 0; j < k; j++) {
            if (j != min1Idx) {
                min2 = std::min(min2, prev[j]);
            }
        }

        std::vector<int64_t> curr(k);
        for (size_t color = 0; color < k; color++) {
            const int64_t base = color == min1Idx ? min2 : min1;
            curr[color] = costs[i][color] + base;
        }
        prev = std::move(curr);
    }

    int64_t best = prev[0];
    for (const int64_t v : prev) {
        best = std::min(best, v);
    }
    return best;
}

/** Independent oracle: exhaustive search over every valid coloring. */
static int64_t bruteForce(const std::vector<std::vector<int32_t>>& costs, size_t house, int32_t lastColor) {
    if (house == costs.size()) {
        return 0;
    }
    int64_t best = std::numeric_limits<int64_t>::max();
    for (size_t c = 0; c < costs[house].size(); c++) {
        if (static_cast<int32_t>(c) != lastColor) {
            best = std::min(best, costs[house][c] + bruteForce(costs, house + 1, static_cast<int32_t>(c)));
        }
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Formats vectors (nested too) the way Java's Arrays.deepToString does: [[1, 2], [3]]. */
template <class T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        if constexpr (std::is_arithmetic_v<T>) {
            out += std::to_string(v[i]);
        } else {
            out += fmt(v[i]);
        }
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<std::vector<int32_t>>> inputs = {
        {{17, 2, 17}, {16, 16, 5}, {14, 3, 19}},   // 2 + 5 + 3
        {{5}},                                     // single house, single color
        {},                                        // no houses
        {{1, 2}, {2, 1}, {1, 2}},                  // 1 + 1 + 1 (alternate colors)
        {{7, 3}, {2, 6}},                          // 3 + 2
    };
    const std::vector<int64_t> expected = {10, 5, 0, 3, 5};
    for (size_t i = 0; i < inputs.size(); i++) {
        const int64_t result = paintHouse(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    // N > 1, K == 1: no valid coloring exists.
    bool raised = false;
    try {
        paintHouse({{5}, {5}});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(6, raised, "IllegalArgumentException raised for N>1, K=1");

    // Extra: houses but no colors.
    raised = false;
    try {
        paintHouse({{}, {}});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(7, raised, "IllegalArgumentException raised for houses with zero colors");

    // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
    JavaRandom rng(17);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        const auto n = static_cast<size_t>(1 + rng.nextInt(6));
        const auto k = static_cast<size_t>(2 + rng.nextInt(3));
        std::vector<std::vector<int32_t>> costs(n, std::vector<int32_t>(k, 0));
        for (auto& row : costs) {
            for (size_t c = 0; c < k; c++) {
                row[c] = rng.nextInt(20);
            }
        }
        if (paintHouse(costs) != bruteForce(costs, 0, -1)) {
            bad++;
        }
    }
    check(8, bad == 0, std::format("500 seeded random matrices match exhaustive search | Bad: {}", bad));

    const std::vector<std::vector<int32_t>> huge(4, std::vector<int32_t>(2, std::numeric_limits<int32_t>::max()));
    check(9, paintHouse(huge) == 4LL * std::numeric_limits<int32_t>::max(),
          "totals beyond the int range are summed as longs");

    return failures > 0 ? 1 : 0;
}
