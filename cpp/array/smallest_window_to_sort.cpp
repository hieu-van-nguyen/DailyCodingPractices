/*
 * This problem was asked by WhatsApp.
 *
 * Given an array of integers out of order, determine the bounds of the
 * smallest window that must be sorted in order for the entire array to be
 * sorted.
 *
 * For example, given [3, 7, 5, 6, 9], you should return (1, 3)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

// {start, end} inclusive indices; std::nullopt plays the role of Java's null (already sorted).
using Window = std::optional<std::array<int32_t, 2>>;

/**
 * Two scans decide the window's edges.
 * <ul>
 * <li>Scanning left to right with a running maximum, any element smaller than the maximum before it is out
 * of place; the LAST such index is the window's right edge (everything after it is already at least as
 * large as everything before it).</li>
 * <li>Scanning right to left with a running minimum, any element larger than the minimum after it is out of
 * place; the LAST such index found (the leftmost) is the window's left edge.</li>
 * </ul>
 * Sorting exactly that window, and nothing smaller, sorts the whole array.
 *
 * <p>Returns {@code {start, end}} as inclusive indices, or std::nullopt if the array is already sorted (no
 * window needed). The input array is not modified.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
Window smallestWindowToSort(const std::vector<int32_t>& nums) {
    const int32_t n = static_cast<int32_t>(nums.size());
    int32_t start = -1;
    int32_t end = -1;

    int64_t runningMax = std::numeric_limits<int64_t>::min();
    for (int32_t i = 0; i < n; i++) {
        if (nums[static_cast<size_t>(i)] < runningMax) {
            end = i;
        } else {
            runningMax = nums[static_cast<size_t>(i)];
        }
    }

    int64_t runningMin = std::numeric_limits<int64_t>::max();
    for (int32_t i = n - 1; i >= 0; i--) {
        if (nums[static_cast<size_t>(i)] > runningMin) {
            start = i;
        } else {
            runningMin = nums[static_cast<size_t>(i)];
        }
    }

    if (end == -1) {
        return std::nullopt;
    }
    return std::array<int32_t, 2>{start, end};
}

/**
 * Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
 * {@code {start, end}} (inclusive) or std::nullopt if the array is already sorted.
 */
Window smallestWindowBruteForce(const std::vector<int32_t>& nums) {
    std::vector<int32_t> target = nums;
    std::sort(target.begin(), target.end());
    if (nums == target) {
        return std::nullopt;
    }
    const int32_t n = static_cast<int32_t>(nums.size());
    for (int32_t length = 1; length <= n; length++) {
        for (int32_t start = 0; start + length <= n; start++) {
            std::vector<int32_t> candidate = nums;
            std::sort(candidate.begin() + start, candidate.begin() + start + length);
            if (candidate == target) {
                return std::array<int32_t, 2>{start, start + length - 1};
            }
        }
    }
    return std::nullopt;
}

// --- Test Suite ---

// Java's java.util.Random: the exact 48-bit LCG, so the seeded stream matches the Java test's.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Java's Arrays.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

// Java's Arrays.toString(int[]) for a possibly-null window: "null" or [start, end].
static std::string fmt(const Window& window) {
    if (!window) {
        return "null";
    }
    return std::format("[{}, {}]", (*window)[0], (*window)[1]);
}

static Window win(int32_t start, int32_t end) {
    return std::array<int32_t, 2>{start, end};
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {3, 7, 5, 6, 9},
        {1, 2, 3, 4},
        {},
        {5},
        {4, 3, 2, 1},
        {2, 1},
        {1, 3, 2, 4},
        {1, 2, 2, 1},                // duplicates: the equal 2s still have to move
        {1, 2, 5, 3, 4, 6},
        {10, 1, 2, 3},
        {1, 2, 3, 0},
        {2, 2, 2, 2},
    };
    const std::vector<Window> expecteds = {
        win(1, 3), std::nullopt, std::nullopt, std::nullopt, win(0, 3), win(0, 1),
        win(1, 2), win(1, 3), win(2, 4), win(0, 3), win(0, 3), std::nullopt,
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const std::vector<int32_t> snapshot = inputs[i];
        const Window result = smallestWindowToSort(inputs[i]);
        const bool ok = result == expecteds[i] && inputs[i] == snapshot;
        check(number, ok,
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    number++;
    JavaRandom rng(76);
    int bad = 0;
    for (int round = 0; round < 600; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(7);
        }
        if (smallestWindowToSort(nums) != smallestWindowBruteForce(nums)) {
            bad++;
        }
    }
    check(number, bad == 0,
          std::format("600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
