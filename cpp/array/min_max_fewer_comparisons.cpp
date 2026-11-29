/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers of length N, find both the minimum and maximum
 * using less than 2 * (N - 2) comparisons
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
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

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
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

}  // namespace

/** The smallest and the largest element found. */
template <typename T>
struct MinMax {
    T min;
    T max;
};

/**
 * Finds the minimum and maximum of a list, processing the elements in PAIRS. Comparing the two members of a pair
 * first tells which is the smaller and which the larger; only the smaller can set a new minimum and only the
 * larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing each element against both
 * extremes would take. (An odd length starts from the first element as both extremes; an even length starts from
 * the first pair's single comparison.) The total is ceil(3N / 2) - 2 comparisons.
 *
 * Only "less than" (comparator(a, b) < 0) is used, so every comparison made is counted by a caller
 * who wraps the comparator in a counting one (see the tests). The comparator returns a negative, zero or
 * positive int like Java's Comparator.
 *
 * About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N <= 5 the prompt's
 * bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding both
 * extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
 *
 * Returns the (min, max) pair; an empty list throws std::invalid_argument.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
template <typename T, typename Comparator>
MinMax<T> findMinMax(const std::vector<T>& nums, Comparator&& comparator) {
    const std::size_t n = nums.size();
    if (n == 0) {
        throw std::invalid_argument("array is empty");
    }

    T smallest = nums[0];
    T largest = nums[0];
    std::size_t start = 0;
    if (n % 2 == 1) {
        start = 1;
    } else {
        if (comparator(nums[1], nums[0]) < 0) {
            smallest = nums[1];
            largest = nums[0];
        } else {
            smallest = nums[0];
            largest = nums[1];
        }
        start = 2;
    }

    for (std::size_t i = start; i < n; i += 2) {
        const T& a = nums[i];
        const T& b = nums[i + 1];
        const T* low = nullptr;
        const T* high = nullptr;
        if (comparator(a, b) < 0) {
            low = &a;
            high = &b;
        } else {
            low = &b;
            high = &a;
        }
        if (comparator(*low, smallest) < 0) {
            smallest = *low;
        }
        if (comparator(largest, *high) < 0) {
            largest = *high;
        }
    }
    return MinMax<T>{smallest, largest};
}

/**
 * Convenience version for an int vector: returns {minimum, maximum}; an empty vector throws
 * std::invalid_argument. Same algorithm and comparison count as the generic version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) (no boxed copy is needed in C++)
 */
std::vector<int32_t> findMinMax(const std::vector<int32_t>& nums) {
    const MinMax<int32_t> result = findMinMax(nums, [](int32_t a, int32_t b) { return a < b ? -1 : (a > b ? 1 : 0); });
    return {result.min, result.max};
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Counts every comparison made through the comparators it hands out (the Python 'Counted' class). */
static int comparisons = 0;

template <typename T>
static auto counting() {
    return [](const T& a, const T& b) {
        ++comparisons;
        return a < b ? -1 : (a > b ? 1 : 0);
    };
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {3, 1, 4, 1, 5, 9, 2, 6}, {7}, {2, 1}, {5, 5, 5}, {-3, -8, 0, 12, -1}, {1, 2, 3, 4, 5, 6, 7},
        {7, 6, 5, 4, 3, 2, 1}};
    const std::vector<std::vector<int32_t>> expected = {{1, 9}, {7, 7}, {1, 2}, {5, 5}, {-8, 12}, {1, 7}, {1, 7}};

    int number = 0;
    for (std::size_t c = 0; c < inputs.size(); ++c) {
        ++number;
        const std::vector<int32_t> result = findMinMax(inputs[c]);
        check(number, result == expected[c],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[c]), fmt(expected[c]), fmt(result)));
    }

    JavaRandom rng(54);
    ++number;
    std::vector<std::string> bad;
    for (int n = 1; n < 60; ++n) {
        for (int rep = 0; rep < 5; ++rep) {
            std::vector<int32_t> nums;
            int32_t min = std::numeric_limits<int32_t>::max();
            int32_t max = std::numeric_limits<int32_t>::min();
            for (int i = 0; i < n; ++i) {
                const int32_t v = rng.nextInt(41) - 20;
                nums.push_back(v);
                min = std::min(min, v);
                max = std::max(max, v);
            }
            comparisons = 0;
            const MinMax<int32_t> result = findMinMax(nums, counting<int32_t>());
            const int used = comparisons;
            const int ceilBound = (3 * n + 1) / 2 - 2;
            if (result.min != min || result.max != max || used != ceilBound) {
                bad.push_back(std::format("({}, {}, {})", n, used, ceilBound));
            }
        }
    }
    check(number, bad.empty(),
          "N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: " +
              fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())))));

    ++number;
    std::vector<int32_t> badN;
    for (int n = 6; n < 200; ++n) {
        std::vector<double> nums;
        for (int i = 0; i < n; ++i) {
            nums.push_back(rng.nextDouble());
        }
        comparisons = 0;
        (void)findMinMax(nums, counting<double>());
        if (!(comparisons < 2 * (n - 2))) {
            badN.push_back(n);
        }
    }
    check(number, badN.empty(),
          "the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: " +
              fmt(std::vector<int32_t>(badN.begin(), badN.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, badN.size())))));

    ++number;
    // Insertion-ordered like Java's LinkedHashMap: keys are 1..5 in increasing order.
    std::string small = "{";
    bool ok = true;
    for (int n = 1; n < 6; ++n) {
        std::vector<int32_t> nums;
        for (int i = 0; i < n; ++i) {
            nums.push_back(i);
        }
        comparisons = 0;
        (void)findMinMax(nums, counting<int32_t>());
        const int bound = 2 * (n - 2);
        if (n > 1) {
            small += ", ";
        }
        small += std::format("{}=({}, {})", n, comparisons, bound);
        if (bound > 0 && comparisons < bound) {
            ok = false;
        }
    }
    small += "}";
    check(number, ok, "for N = 1..5 the prompt's bound cannot be met (used, bound): " + small);

    ++number;
    bool threw = false;
    try {
        (void)findMinMax(std::vector<int32_t>{});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "empty list raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
