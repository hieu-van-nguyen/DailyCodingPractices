/*
 * This problem was asked by Uber.
 *
 * You have N stones in a row, and would like to create from them a pyramid.
 * This pyramid should be constructed such that the height of each stone
 * increases by one until reaching the tallest stone, after which the heights
 * decrease by one. In addition, the start and end stones of the pyramid
 * should each be one stone high.
 *
 * You can change the height of any stone by paying a cost of 1 unit to lower
 * its height by 1, as many times as necessary. Given this information,
 * determine the lowest cost method to produce this pyramid.
 *
 * For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
 * to pay 2 to create [0, 1, 2, 3, 2, 1].
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

/** {rise, fall} staircases described below. */
std::pair<std::vector<int32_t>, std::vector<int32_t>> sweeps(const std::vector<int32_t>& stones) {
    const size_t n = stones.size();
    std::vector<int32_t> rise(n, 0);
    for (size_t i = 0; i < n; i++) {
        rise[i] = std::min(stones[i], (i > 0 ? rise[i - 1] : 0) + 1);
    }
    std::vector<int32_t> fall(n, 0);
    for (size_t i = n; i-- > 0;) {
        fall[i] = std::min(stones[i], (i + 1 < n ? fall[i + 1] : 0) + 1);
    }
    return {std::move(rise), std::move(fall)};
}

/**
 * Reading of the prompt that matches its example: the finished pyramid is a run of consecutive stones with
 * heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone outside the run is lowered
 * to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so the stone at distance j
 * from the peak needs height at least H - j. The pyramid of peak height H uses exactly H^2 units of height, so
 * the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
 *
 * Two sweeps find it. {@code rise[i]} is the tallest ascending staircase 1, 2, ... that can end at stone i:
 * rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). {@code fall[i]} is the same from the
 * right. A pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
 * min(rise[i], fall[i]).
 *
 * Stone heights must be non-negative ints (std::invalid_argument otherwise; a null array is rejected
 * too). With no positive stone nothing needs paying: the answer is 0. The cost is returned as an int64_t, so
 * sums of many tall stones cannot overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
int64_t minPyramidCost(const std::vector<int32_t>& stones) {
    for (int32_t s : stones) {
        if (s < 0) {
            throw std::invalid_argument("stone heights must be non-negative integers");
        }
    }
    const auto [rise, fall] = sweeps(stones);
    int32_t peak = 0;
    int64_t sum = 0;
    for (size_t i = 0; i < stones.size(); i++) {
        peak = std::max(peak, std::min(rise[i], fall[i]));
        sum += stones[i];
    }
    return sum - static_cast<int64_t>(peak) * peak;
}

/** Java's null-array case: always rejected. */
int64_t minPyramidCost(std::nullptr_t) {
    throw std::invalid_argument("stones must not be null");
}

/** The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1]. */
std::vector<int32_t> pyramidTarget(const std::vector<int32_t>& stones) {
    const size_t n = stones.size();
    const auto [rise, fall] = sweeps(stones);
    int32_t best = 0;
    std::optional<size_t> peakIndex;
    for (size_t i = 0; i < n; i++) {
        const int32_t height = std::min(rise[i], fall[i]);
        if (height > best) {
            best = height;
            peakIndex = i;
        }
    }
    std::vector<int32_t> target(n, 0);
    if (peakIndex.has_value()) {
        for (int32_t j = -(best - 1); j < best; j++) {
            target[static_cast<size_t>(static_cast<int64_t>(*peakIndex) + j)] = best - std::abs(j);
        }
    }
    return target;
}

bool isPyramid(const std::vector<int32_t>& heights) {
    std::vector<size_t> nonzero;
    for (size_t i = 0; i < heights.size(); i++) {
        if (heights[i] != 0) {
            nonzero.push_back(i);
        }
    }
    if (nonzero.empty()) {
        return true;
    }
    const size_t first = nonzero.front();
    if (nonzero.back() - first + 1 != nonzero.size()) {
        return false;                                          // the non-zero stones must be contiguous
    }
    int32_t peak = 0;
    for (size_t i : nonzero) {
        peak = std::max(peak, heights[i]);
    }
    if (static_cast<int64_t>(nonzero.size()) != 2 * static_cast<int64_t>(peak) - 1) {
        return false;
    }
    for (size_t k = 0; k < nonzero.size(); k++) {
        if (heights[first + k] != peak - std::abs(static_cast<int32_t>(k) - (peak - 1))) {
            return false;                                      // exactly 1, 2, .., peak, .., 2, 1
        }
    }
    return true;
}

void enumerate(const std::vector<int32_t>& stones, std::vector<int32_t>& heights, size_t index, int64_t total,
               int64_t& best) {
    if (index == stones.size()) {
        if (isPyramid(heights)) {
            int64_t kept = 0;
            for (int32_t h : heights) {
                kept += h;
            }
            const int64_t cost = total - kept;
            best = best < 0 ? cost : std::min(best, cost);
        }
        return;
    }
    for (int32_t h = 0; h <= stones[index]; h++) {
        heights[index] = h;
        enumerate(stones, heights, index + 1, total, best);
    }
}

/**
 * Independent oracle for small inputs: enumerate EVERY way of lowering the stones, keep the results that
 * really are a pyramid (or all zeros), and take the cheapest.
 */
int64_t minPyramidCostBruteForce(const std::vector<int32_t>& stones) {
    int64_t total = 0;
    for (int32_t s : stones) {
        total += s;
    }
    int64_t best = -1;
    std::vector<int32_t> heights(stones.size(), 0);
    enumerate(stones, heights, 0, total, best);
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

/** Java's Arrays.toString / List.toString form: [1, 2, 3]. */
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
    const int64_t prompt = minPyramidCost({1, 1, 3, 3, 2, 1});
    check(1, prompt == 2, std::format("prompt example | Expected: 2, Got: {}", prompt));

    const std::vector<int32_t> shape = pyramidTarget({1, 1, 3, 3, 2, 1});
    check(2, shape == std::vector<int32_t>({0, 1, 2, 3, 2, 1}),
          "the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: " + fmt(shape));

    const std::vector<std::vector<int32_t>> stonesCases = {
        {},
        {0, 0, 0},
        {1},
        {5},                        // lower one stone to height 1
        {1, 2, 1},                  // already a pyramid
        {1, 2, 3, 2, 1},
        {3, 3, 3},                  // best is 1, 2, 1: 4 of the 9 units are kept
        {1, 1, 1, 1},               // H = 1: only a single stone of height 1 survives
        {4, 4, 4, 4, 4},            // best is 1,2,3,2,1 = 9 units of 20
        {1, 5, 1},                  // lower the 5 to 2: the pyramid 1, 2, 1
        {2, 2},                     // 1, 2 is not a pyramid (it must come back down): one stone of height 1
    };
    const std::vector<int64_t> expecteds = {0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3};
    int number = 2;
    for (size_t i = 0; i < stonesCases.size(); i++) {
        number++;
        const std::vector<int32_t>& stones = stonesCases[i];
        const int64_t result = minPyramidCost(stones);
        int32_t maxStone = 0;
        for (int32_t s : stones) {
            maxStone = std::max(maxStone, s);
        }
        std::optional<int64_t> oracle;
        if (stones.size() <= 5 && maxStone <= 5) {
            oracle = minPyramidCostBruteForce(stones);
        }
        const bool ok = result == expecteds[i] && (!oracle.has_value() || *oracle == expecteds[i]);
        check(number, ok,
              std::format("stones={} | Expected: {}, Got: {}, brute force: {}", fmt(stones), expecteds[i], result,
                          oracle.has_value() ? std::to_string(*oracle) : std::string("null")));
    }

    number++;
    // The Python cases 1.5 and "a" (non-integers) cannot be expressed with int32_t; extremes and null stand in.
    const std::vector<std::optional<std::vector<int32_t>>> invalid = {
        std::vector<int32_t>{-1, 2}, std::vector<int32_t>{INT32_MIN}, std::nullopt};
    std::vector<std::string> errors;
    for (const auto& bad : invalid) {
        try {
            if (bad.has_value()) {
                minPyramidCost(*bad);
            } else {
                minPyramidCost(nullptr);
            }
            errors.push_back(bad.has_value() ? fmt(*bad) : std::string("null"));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(),
          "negative heights and a null array raise IllegalArgumentException | Accepted: " + fmt(errors));

    number++;
    JavaRandom rng(113);
    std::vector<std::string> bad;
    for (int round = 0; round < 600; round++) {
        std::vector<int32_t> stones(static_cast<size_t>(rng.nextInt(7)), 0);
        for (auto& stone : stones) {
            stone = rng.nextInt(5);
        }
        const std::vector<int32_t> target = pyramidTarget(stones);
        const int64_t cost = minPyramidCost(stones);
        int64_t targetSum = 0;
        bool legal = true;
        int64_t stoneSum = 0;
        for (size_t i = 0; i < stones.size(); i++) {
            targetSum += target[i];
            stoneSum += stones[i];
            legal = legal && target[i] <= stones[i];
        }
        if (cost != minPyramidCostBruteForce(stones) || stoneSum - targetSum != cost || !legal) {
            bad.push_back(fmt(stones));
        }
    }
    check(number, bad.empty(),
          "600 seeded random rows match exhaustive search, and the target shape is a legal lowering with that cost "
          "| Bad: " + fmt(head(bad, 2)));

    number++;
    const std::vector<int32_t> big(200001, 1000000);
    check(number, minPyramidCost(big) == 200001LL * 1000000LL - 100001LL * 100001LL,
          "200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2");

    return failures > 0 ? 1 : 0;
}
