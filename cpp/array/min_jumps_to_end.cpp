/*
 * This problem was asked by Yelp.
 *
 * You are given an array of integers, where each element represents the
 * maximum number of steps that can be jumped going forward from that
 * element. Write a function to return the minimum number of jumps you must
 * take in order to get from the start to the end of the array.
 *
 * For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
 * as the optimal solution involves jumping from 6 to 5, and then from 5 to 9
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

// Exact port of java.util.Random (48-bit LCG) so seeded streams match Java.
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
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); with wrapping int arithmetic.
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(sum) >= 0) {
                    break;
                }
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += "]";
    return out;
}

std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += "]";
    return out;
}

std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

}  // namespace

/**
 * Greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a contiguous
 * range. Scan once while tracking `currentEnd`, the last index reachable with the jumps used so far, and
 * `farthest`, the furthest index reachable with one more jump from anything seen. On arriving at
 * currentEnd (and not yet at the last index) one more jump is unavoidable, and the new range ends at
 * `farthest`. If the scan reaches an index beyond what any earlier index could reach, the end is
 * unreachable.
 *
 * Returns std::nullopt (the Python None) when the last index cannot be reached. Arrays of length 0 or 1
 * need 0 jumps.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
std::optional<int32_t> minJumps(const std::vector<int32_t>& nums) {
    const int64_t last = static_cast<int64_t>(nums.size()) - 1;
    if (last <= 0) {
        return 0;
    }

    int32_t jumps = 0;
    int64_t currentEnd = 0;
    int64_t farthest = 0;
    for (std::size_t idx = 0; idx < nums.size(); ++idx) {
        const int64_t i = static_cast<int64_t>(idx);
        if (i > farthest) {
            return std::nullopt;
        }
        farthest = std::max(farthest, i + nums[idx]);
        if (i == currentEnd && i < last) {
            ++jumps;
            currentEnd = farthest;
            if (currentEnd >= last) {
                return jumps;
            }
        }
    }
    if (currentEnd >= last) {
        return jumps;
    }
    return std::nullopt;
}

/**
 * Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index. Returns
 * std::nullopt when the last index is unreachable.
 */
std::optional<int32_t> minJumpsDp(const std::vector<int32_t>& nums) {
    const std::size_t n = nums.size();
    if (n <= 1) {
        return 0;
    }
    const int32_t unreachable = std::numeric_limits<int32_t>::max();
    std::vector<int32_t> best(n, unreachable);
    best[0] = 0;
    for (std::size_t i = 0; i < n; ++i) {
        if (best[i] == unreachable) {
            continue;
        }
        const int64_t limit = std::min(static_cast<int64_t>(n), static_cast<int64_t>(i) + nums[i] + 1);
        for (std::size_t j = i + 1; static_cast<int64_t>(j) < limit; ++j) {
            best[j] = std::min(best[j], best[i] + 1);
        }
    }
    if (best[n - 1] == unreachable) {
        return std::nullopt;
    }
    return best[n - 1];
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
    const std::vector<std::vector<int32_t>> inputs = {
        {6, 2, 4, 0, 5, 1, 1, 4, 2, 9},
        {},
        {0},
        {5},
        {1, 1, 1, 1},
        {2, 3, 1, 1, 4},
        {0, 1},                // stuck at the start
        {1, 0, 1},             // blocked by a zero
        {3, 2, 1, 0, 4},
        {10, 0, 0, 0, 0},      // one big jump
        {1, 2, 3, 4, 5},
    };
    const std::vector<std::optional<int32_t>> expected = {
        2, 0, 0, 0, 3, 2, std::nullopt, std::nullopt, std::nullopt, 1, 3};

    int testNumber = 0;
    for (std::size_t i = 0; i < inputs.size(); ++i) {
        ++testNumber;
        const std::optional<int32_t> result = minJumps(inputs[i]);
        check(testNumber, result == expected[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expected[i]), fmt(result)));
    }

    ++testNumber;
    JavaRandom rng(64);
    std::vector<std::string> bad;
    bool sawUnreachable = false;
    bool sawReachable = false;
    for (int round = 0; round < 600; ++round) {
        std::vector<int32_t> nums(static_cast<std::size_t>(rng.nextInt(13)));
        for (std::size_t i = 0; i < nums.size(); ++i) {
            nums[i] = rng.nextInt(5);
        }
        const std::optional<int32_t> result = minJumps(nums);
        if (!result) {
            sawUnreachable = true;
        } else {
            sawReachable = true;
        }
        if (result != minJumpsDp(nums)) {
            bad.push_back(fmt(nums));
        }
    }
    const bool ok = bad.empty() && sawUnreachable && sawReachable;
    check(testNumber, ok,
          "600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: " +
              fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())))));

    return failures > 0 ? 1 : 0;
}
