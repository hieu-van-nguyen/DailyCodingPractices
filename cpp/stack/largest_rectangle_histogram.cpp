/*
 * This problem was asked by Square.
 *
 * You are given a histogram consisting of rectangles of different heights.
 * These heights are represented in an input list, such that [1, 3, 2, 5]
 * corresponds to the following diagram:
 *
 *       x
 *       x
 *   x   x
 *   x x x
 * x x x x
 *
 * Determine the area of the largest rectangle that can be formed only from
 * the bars of the histogram. For the diagram above, for example, this would
 * be six, representing the 2 x 3 area at the bottom right
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Monotonic stack. A rectangle's height is limited by its shortest bar, so for each bar consider the widest
 * rectangle in which that bar is the shortest: it stretches left and right until it meets a lower bar. Keep a
 * stack of (start position, height) with heights increasing. When a bar lower than the top arrives, the top's
 * rectangle cannot extend any further right: pop it, compute height x (current position - its start), and
 * let the new bar inherit the popped start (the new bar can extend left as far as the popped bar did). A
 * sentinel height of 0 at the end flushes the stack. Each bar is pushed and popped once.
 *
 * Heights must be non-negative numbers (std::invalid_argument for a negative height or NaN).
 * An empty histogram has area 0. Heights are doubles (the Python version accepts ints and floats); integer
 * heights and areas are exact up to 2^53. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static double largestRectangle(const std::vector<double>& heights) {
    for (double h : heights) {
        if (h < 0 || std::isnan(h)) {
            throw std::invalid_argument("heights must not be negative");
        }
    }
    auto n = static_cast<int32_t>(heights.size());
    double best = 0;
    std::vector<int32_t> starts(heights.size() + 1);  // leftmost index the bar extends to, heights increasing
    std::vector<double> stackHeights(heights.size() + 1);
    int32_t size = 0;
    for (int32_t position = 0; position <= n; ++position) {
        double height = position < n ? heights[position] : 0;  // the sentinel 0 flushes the stack
        int32_t start = position;
        while (size > 0 && stackHeights[size - 1] >= height) {
            --size;
            start = starts[size];
            best = std::max(best, stackHeights[size] * (position - start));
        }
        starts[size] = start;
        stackHeights[size] = height;
        ++size;
    }
    return best;
}

/** Independent oracle: every choice of left and right bar, with the height of the lowest bar in between. */
static double largestRectangleByBruteForce(const std::vector<double>& heights) {
    double best = 0;
    for (size_t left = 0; left < heights.size(); ++left) {
        double lowest = heights[left];
        for (size_t right = left; right < heights.size(); ++right) {
            lowest = std::min(lowest, heights[right]);
            best = std::max(best, lowest * static_cast<double>(right - left + 1));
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

/** Java's Double.toString for the values used here: whole numbers print as 6.0, others as the shortest form. */
static std::string jd(double d) {
    if (d == std::floor(d) && std::fabs(d) < 1e7) {
        return std::format("{:.1f}", d);
    }
    return std::format("{}", d);
}

/** Java's Arrays.toString(double[]). */
static std::string fmt(const std::vector<double>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += jd(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::vector<double>>& lists) {
    std::string out = "[";
    for (size_t i = 0; i < lists.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(lists[i]);
    }
    return out + "]";
}

static std::vector<double> doubles(const std::vector<int32_t>& values) {
    std::vector<double> result;
    result.reserve(values.size());
    for (int32_t v : values) {
        result.push_back(v);
    }
    return result;
}

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java version exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >=
                0) {
                break;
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

int main() {
    double result = largestRectangle(doubles({1, 3, 2, 5}));
    check(1, result == 6,
          std::format("prompt example: the 2 x 3 block at the bottom right | Expected: 6, Got: {}", jd(result)));

    const std::vector<std::vector<double>> inputs = {
        {},
        doubles({0}),
        doubles({5}),
        doubles({2, 2, 2}),
        doubles({1, 2, 3, 4, 5}),
        doubles({5, 4, 3, 2, 1}),
        doubles({2, 1, 5, 6, 2, 3}),
        doubles({6, 2, 5, 4, 5, 1, 6}),
        doubles({0, 0, 0}),
        doubles({3, 0, 3}),
        {2.5, 2.5},
        doubles({1, 1, 1, 1, 10}),
    };
    const std::vector<double> expecteds = {0, 0, 5, 6, 9, 9, 10, 12, 0, 3, 5.0, 10};
    int number = 1;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        double got = largestRectangle(inputs[i]);
        check(number, got == expecteds[i] && expecteds[i] == largestRectangleByBruteForce(inputs[i]),
              std::format("heights={} | Expected: {}, Got: {}", fmt(inputs[i]), jd(expecteds[i]), jd(got)));
    }

    ++number;
    try {
        largestRectangle(doubles({1, -2}));
        check(number, false, "negative height | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "negative heights throw IllegalArgumentException");
    }

    ++number;
    JavaRandom rng(158);
    std::vector<std::vector<double>> bad;
    for (int round = 0; round < 2000; ++round) {
        std::vector<double> heights(static_cast<size_t>(rng.nextInt(15)));
        for (double& h : heights) {
            h = rng.nextInt(10);
        }
        if (largestRectangle(heights) != largestRectangleByBruteForce(heights)) {
            bad.push_back(heights);
        }
    }
    bad.resize(std::min<size_t>(2, bad.size()));
    check(number, bad.empty(),
          std::format("2000 seeded random histograms match the O(n^2) brute force | Bad: {}", fmt(bad)));

    ++number;
    int32_t n = 200'000;
    std::vector<double> staircase(static_cast<size_t>(n));
    std::vector<double> wall(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; ++i) {
        staircase[i] = i + 1;
        wall[i] = 7;
    }
    check(number, largestRectangle(staircase) == static_cast<double>(n / 2) * (n / 2 + 1) && largestRectangle(wall) == 7.0 * n,
          std::format("{} bars in linear time (a staircase and a flat wall)", n));

    ++number;
    const std::vector<double> original = {1, 3, 2, 5};
    std::vector<double> copy = original;
    largestRectangle(copy);
    check(number, copy == original, "the input array is not modified");

    return failures > 0 ? 1 : 0;
}
