/*
 * This problem was asked by Facebook.
 *
 * Write a function that rotates a list by k elements. For example,
 * [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
 *
 * Try solving this without creating a copy of the list. How many swap or
 * move operations do you need?
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

// Java's Math.floorMod(k, n) for n > 0.
static int32_t floorMod(int32_t k, int32_t n) {
    return (k % n + n) % n;
}

/**
 * Three-reversal rotation, entirely in place. To rotate left by k: reverse the first k elements, reverse
 * the remaining n - k, then reverse the whole array. Each reversal is done with pairwise swaps.
 *
 * <p>Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
 * juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
 * must move, but is trickier to get right.)
 *
 * <p>k is reduced modulo n (floor modulo), so k > n wraps around and a negative k rotates right.
 * Returns the number of swaps performed.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
int32_t rotateLeftCountSwaps(std::vector<int32_t>& nums, int32_t k) {
    const int32_t n = static_cast<int32_t>(nums.size());
    if (n == 0) {
        return 0;
    }
    const int32_t shift = floorMod(k, n);
    if (shift == 0) {
        return 0;
    }

    int32_t swaps = 0;
    const std::array<std::array<int32_t, 2>, 3> ranges = {{{0, shift - 1}, {shift, n - 1}, {0, n - 1}}};
    for (const std::array<int32_t, 2>& range : ranges) {
        int32_t lo = range[0];
        int32_t hi = range[1];
        while (lo < hi) {
            std::swap(nums[static_cast<size_t>(lo)], nums[static_cast<size_t>(hi)]);
            lo++;
            hi--;
            swaps++;
        }
    }
    return swaps;
}

/** Rotates {@code nums} left by k in place and returns the same array object (a reference to it). */
std::vector<int32_t>& rotateLeft(std::vector<int32_t>& nums, int32_t k) {
    rotateLeftCountSwaps(nums, k);
    return nums;
}

// --- Test Suite ---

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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    std::vector<std::vector<int32_t>> inputs = {
        {1, 2, 3, 4, 5, 6},
        {1, 2, 3, 4, 5, 6},
        {1, 2, 3, 4, 5, 6},      // full turn
        {1, 2, 3, 4, 5, 6},      // k > n wraps
        {},
        {7},
        {1, 2, 3},               // negative k rotates right
    };
    const std::vector<int32_t> ks = {2, 0, 6, 8, 3, 5, -1};
    const std::vector<std::vector<int32_t>> expecteds = {
        {3, 4, 5, 6, 1, 2},
        {1, 2, 3, 4, 5, 6},
        {1, 2, 3, 4, 5, 6},
        {3, 4, 5, 6, 1, 2},
        {},
        {7},
        {3, 1, 2},
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        std::vector<int32_t>& nums = inputs[i];
        std::vector<int32_t>& result = rotateLeft(nums, ks[i]);
        const bool same = &result == &nums;
        const bool ok = result == expecteds[i] && same;
        check(number, ok,
              std::format("rotate_left(k={}) | Expected: {}, Got: {}, same array object: {}", ks[i],
                          fmt(expecteds[i]), fmt(result), same));
    }

    // Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
    std::vector<std::vector<int32_t>> swapInputs = {{1, 2, 3, 4, 5, 6}, {1, 2, 3, 4, 5, 6, 7}};
    const std::vector<int32_t> swapKs = {2, 3};
    const std::vector<int32_t> expectedSwaps = {6, 6};
    for (size_t i = 0; i < swapInputs.size(); i++) {
        number++;
        const size_t n = swapInputs[i].size();
        const int32_t swaps = rotateLeftCountSwaps(swapInputs[i], swapKs[i]);
        check(number, swaps == expectedSwaps[i],
              std::format("swaps for n={}, k={} | Expected: {}, Got: {}", n, swapKs[i], expectedSwaps[i], swaps));
    }

    return failures > 0 ? 1 : 0;
}
