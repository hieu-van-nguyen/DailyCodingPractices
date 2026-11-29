/*
 * This problem was asked by Etsy.
 *
 * Given an array of numbers N and an integer k, your task is to split N into
 * k partitions such that the maximum sum of any partition is minimized.
 * Return this sum.
 *
 * For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
 * since the optimal partition is [5, 1, 2], [7], [3, 4]
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java file exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static int32_t piecesNeeded(const std::vector<int32_t>& nums, int64_t limit) {
    int32_t pieces = 1;
    int64_t current = 0;
    for (int32_t x : nums) {
        if (current + x > limit) {
            pieces++;
            current = x;
        } else {
            current += x;
        }
    }
    return pieces;
}

/**
 * Binary search on the answer. The partitions are contiguous pieces of the array in order (as in the prompt's
 * example) and every piece is non-empty. For a candidate limit L, a greedy scan can tell whether the array
 * fits into at most k pieces each summing to at most L: start a new piece only when the next number would
 * push the current one past L. Feasibility only improves as L grows, so binary search the smallest feasible L
 * between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds everything). Using
 * exactly k pieces is always possible whenever at most k are needed and k <= nums.length, because a piece can
 * be split without raising the maximum.
 *
 * Numbers must be non-negative integers; k must satisfy 1 <= k <= nums.length. Otherwise
 * std::invalid_argument (Java's IllegalArgumentException) is thrown. Sums are computed as int64_t.
 *
 * Time Complexity: O(n log(sum))
 * Space Complexity: O(1)
 */
static int64_t minLargestPartitionSum(const std::vector<int32_t>& nums, int32_t k) {
    if (k < 1 || static_cast<size_t>(k) > nums.size()) {
        throw std::invalid_argument("k must be between 1 and the length of the array");
    }
    for (int32_t x : nums) {
        if (x < 0) {
            throw std::invalid_argument("numbers must be non-negative");
        }
    }

    int64_t low = 0;
    int64_t high = 0;
    for (int32_t x : nums) {
        low = std::max<int64_t>(low, x);
        high += x;
    }
    while (low < high) {
        int64_t mid = low + (high - low) / 2;
        if (piecesNeeded(nums, mid) <= k) {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    return low;
}

/** Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces. */
static int64_t minLargestPartitionSumDp(const std::vector<int32_t>& nums, int32_t k) {
    const size_t n = nums.size();
    const size_t kk = static_cast<size_t>(k);
    std::vector<int64_t> prefix(n + 1, 0);
    for (size_t i = 0; i < n; i++) {
        prefix[i + 1] = prefix[i] + nums[i];
    }

    const int64_t infinity = std::numeric_limits<int64_t>::max();
    std::vector<std::vector<int64_t>> best(kk + 1, std::vector<int64_t>(n + 1, infinity));
    best[0][0] = 0;
    for (size_t j = 1; j <= kk; j++) {
        for (size_t i = j; i <= n; i++) {
            for (size_t cut = j - 1; cut < i; cut++) {
                if (best[j - 1][cut] == infinity) {
                    continue;
                }
                best[j][i] = std::min(best[j][i], std::max(best[j - 1][cut], prefix[i] - prefix[cut]));
            }
        }
    }
    return best[kk][n];
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for int arrays. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

/** Java's List<String>.toString(). */
static std::string fmt(const std::vector<std::string>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += v[i];
    }
    return s + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {5, 1, 2, 7, 3, 4},
        {7, 2, 5, 10, 8},
        {1, 2, 3, 4, 5},            // k = 1: one piece, the total
        {1, 2, 3, 4, 5},            // k = 5: one number per piece, the maximum
        {1},
        {0, 0, 0},
        {10, 10, 10, 10},
        {1, 4, 4},
        {2, 3, 1, 2, 4, 3},
    };
    const std::vector<int32_t> ks = {3, 2, 1, 5, 1, 2, 2, 3, 3};
    const std::vector<int64_t> expecteds = {8, 18, 15, 5, 1, 0, 20, 4, 6};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        int64_t result = minLargestPartitionSum(inputs[i], ks[i]);
        check(number, result == expecteds[i],
              std::format("N={}, k={} | Expected: {}, Got: {}", fmt(inputs[i]), ks[i], expecteds[i], result));
    }

    number++;
    JavaRandom rng(63);
    std::vector<std::string> bad;
    for (int round = 0; round < 400; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(1 + rng.nextInt(9)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(16);
        }
        int32_t k = 1 + rng.nextInt(static_cast<int32_t>(nums.size()));
        if (minLargestPartitionSum(nums, k) != minLargestPartitionSumDp(nums, k)) {
            bad.push_back(fmt(nums) + ", k=" + std::to_string(k));
        }
    }
    check(number, bad.empty(), "400 seeded random cases match the O(n^2 k) DP | Bad: " + fmt(bad));

    const std::vector<std::vector<int32_t>> badNums = {{1, 2}, {1, 2}, {1, -2, 3}};
    const std::vector<int32_t> badKs = {0, 3, 2};
    for (size_t i = 0; i < badNums.size(); i++) {
        number++;
        bool threw = false;
        try {
            minLargestPartitionSum(badNums[i], badKs[i]);
        } catch (const std::invalid_argument&) {
            threw = true;
        }
        check(number, threw,
              "N=" + fmt(badNums[i]) + ", k=" + std::to_string(badKs[i]) + " raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
