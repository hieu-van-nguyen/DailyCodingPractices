/*
 * This problem was asked by Mailchimp.
 *
 * You are given an array representing the heights of neighboring buildings on
 * a city street, from east to west. The city assessor would like you to write
 * an algorithm that returns how many of these buildings have a view of the
 * setting sun, in order to properly value the street.
 *
 * For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
 * the top floors of the buildings with heights 8, 6, and 1 all have an
 * unobstructed view to the west.
 *
 * Can you do this using just one forward pass through the array?
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * The array runs east to west, so the sun sets beyond the END of the array and a building sees it only if it
 * is strictly taller than every building after it (a building of equal height blocks the view of its top
 * floor).
 *
 * One forward pass with a monotonic stack of the buildings that still have a view so far. A new building
 * blocks every earlier building that is not taller than it, so pop those, then push the new one. The
 * buildings left on the stack at the end are exactly those nothing later blocks, so the answer is the
 * stack's size. The stack is strictly decreasing from bottom to top. (The stack is kept in a vector
 * with a size counter.)
 *
 * Time Complexity: O(n); each building is pushed and popped at most once
 * Space Complexity: O(n)
 */
static int32_t countSunsetViews(const std::vector<int32_t>& heights) {
    std::vector<int32_t> stack(heights.size());
    std::size_t size = 0;
    for (const int32_t height : heights) {
        while (size > 0 && stack[size - 1] <= height) {
            size--;
        }
        stack[size++] = height;
    }
    return static_cast<int32_t>(size);
}

/** Independent oracle: for each building, look at everything to its west. */
static int32_t countSunsetViewsByScanning(const std::vector<int32_t>& heights) {
    int32_t count = 0;
    for (std::size_t i = 0; i < heights.size(); i++) {
        bool sees = true;
        for (std::size_t j = i + 1; j < heights.size(); j++) {
            if (heights[j] >= heights[i]) {
                sees = false;
                break;
            }
        }
        if (sees) {
            count++;
        }
    }
    return count;
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded streams reproduce Java's exactly.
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 (int overflow) means the draw fell in the biased tail; retry.
            if (static_cast<int64_t>(u) - r + m <= std::numeric_limits<int32_t>::max()) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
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
    const std::vector<std::vector<int32_t>> heightsCases = {
        {3, 7, 8, 3, 6, 1},
        {},
        {5},
        {1, 2, 3, 4},  // only the westernmost building sees the sun
        {4, 3, 2, 1},  // a staircase down towards the west: everyone sees it
        {5, 5, 5},  // equal heights block each other
        {2, 2, 3},
        {3, 2, 2},
        {1, 3, 2, 4, 1},
        {9, 1, 9},
    };
    const std::vector<int32_t> expecteds = {3, 0, 1, 1, 4, 1, 1, 2, 2, 1};
    int number = 0;
    for (std::size_t i = 0; i < heightsCases.size(); i++) {
        number++;
        const int32_t result = countSunsetViews(heightsCases[i]);
        check(number, result == expecteds[i],
              std::format("heights={} | Expected: {}, Got: {}", fmt(heightsCases[i]), expecteds[i], result));
    }

    number++;
    JavaRandom rng(107);
    int32_t bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::vector<int32_t> heights(static_cast<std::size_t>(rng.nextInt(13)));
        for (int32_t& h : heights) {
            h = 1 + rng.nextInt(8);
        }
        if (countSunsetViews(heights) != countSunsetViewsByScanning(heights)) {
            bad++;
        }
    }
    check(number, bad == 0,
          std::format("1000 seeded random streets match the look-at-everything-west oracle | Bad: {}", bad));

    number++;
    const int32_t n = 200'000;
    std::vector<int32_t> falling(static_cast<std::size_t>(n));
    std::vector<int32_t> rising(static_cast<std::size_t>(n));
    for (int32_t i = 0; i < n; i++) {
        falling[static_cast<std::size_t>(i)] = n - i;
        rising[static_cast<std::size_t>(i)] = i;
    }
    check(number, countSunsetViews(falling) == n && countSunsetViews(rising) == 1,
          std::format("{} buildings, strictly falling and strictly rising", n));

    // Extra Java-only check beyond the Python tests.
    number++;
    check(number,
          countSunsetViews({std::numeric_limits<int32_t>::min(), std::numeric_limits<int32_t>::max(),
                            std::numeric_limits<int32_t>::min()}) == 2,
          "extreme heights (Integer.MIN_VALUE / MAX_VALUE) compare correctly");

    return failures > 0 ? 1 : 0;
}
