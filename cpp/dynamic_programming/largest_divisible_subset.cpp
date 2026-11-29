/*
 * This problem was asked by Google.
 *
 * Given a set of distinct positive integers, find the largest subset such
 * that every pair of elements in the subset (i, j) satisfies either
 * i % j = 0 or j % i = 0.
 *
 * For example, given the set [3, 5, 10, 20, 21], you should return
 * [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Sort ascending. If a < b < c with a | b and b | c then a | c, so divisibility is transitive along a
 * sorted chain, and it is enough to check each new element only against the last one chosen. That makes
 * this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
 * j < i with sorted[i] % sorted[j] == 0, with parent links to rebuild the subset.
 *
 * Returns the subset in ascending order; if several subsets are tied for largest, one of them is
 * returned. An empty input gives an empty list. Elements must be distinct positive integers
 * (std::invalid_argument if any element is not positive). The input array is not modified.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
static std::vector<int32_t> largestDivisibleSubset(const std::vector<int32_t>& nums) {
    for (const int32_t x : nums) {
        if (x <= 0) {
            throw std::invalid_argument("all elements must be positive integers");
        }
    }

    std::vector<int32_t> ordered = nums;
    std::sort(ordered.begin(), ordered.end());
    const size_t n = ordered.size();
    if (n == 0) {
        return {};
    }

    std::vector<int32_t> size(n, 1);
    std::vector<int32_t> parent(n, -1);
    for (size_t i = 0; i < n; i++) {
        for (size_t j = 0; j < i; j++) {
            if (ordered[i] % ordered[j] == 0 && size[j] + 1 > size[i]) {
                size[i] = size[j] + 1;
                parent[i] = static_cast<int32_t>(j);
            }
        }
    }

    size_t end = 0;
    for (size_t i = 1; i < n; i++) {
        if (size[i] > size[end]) {
            end = i;
        }
    }
    std::vector<int32_t> subset;
    int32_t at = static_cast<int32_t>(end);
    while (at != -1) {
        subset.push_back(ordered[static_cast<size_t>(at)]);
        at = parent[static_cast<size_t>(at)];
    }
    std::reverse(subset.begin(), subset.end());
    return subset;
}

static bool pairwiseDivisible(const std::vector<int32_t>& values) {
    for (size_t i = 0; i < values.size(); i++) {
        for (size_t j = i + 1; j < values.size(); j++) {
            const int32_t a = values[i];
            const int32_t b = values[j];
            if (a % b != 0 && b % a != 0) {
                return false;
            }
        }
    }
    return true;
}

/** Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another. */
static int32_t largestDivisibleSubsetSizeBruteForce(const std::vector<int32_t>& nums) {
    const size_t n = nums.size();
    size_t best = 0;
    for (uint32_t mask = 0; mask < (1u << n); mask++) {
        std::vector<int32_t> chosen;
        for (size_t i = 0; i < n; i++) {
            if ((mask >> i & 1u) == 1u) {
                chosen.push_back(nums[i]);
            }
        }
        if (pairwiseDivisible(chosen)) {
            best = std::max(best, chosen.size());
        }
    }
    return static_cast<int32_t>(best);
}

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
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
            // Java's "u - r + m < 0" relies on int overflow; do it unsigned.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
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

/** Collections.shuffle(list, rnd). */
template <typename T>
static void shuffle(std::vector<T>& items, JavaRandom& rnd) {
    for (size_t i = items.size(); i > 1; i--) {
        std::swap(items[i - 1], items[static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)))]);
    }
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <typename T>
static std::string fmt(const std::vector<T>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", items[i]);
    }
    return out + "]";
}

static bool valid(const std::vector<int32_t>& subset, const std::vector<int32_t>& nums) {
    const std::set<int32_t> source(nums.begin(), nums.end());
    const std::set<int32_t> distinct(subset.begin(), subset.end());
    const bool contained = std::all_of(subset.begin(), subset.end(),
                                       [&source](int32_t x) { return source.contains(x); });
    return contained && distinct.size() == subset.size() && pairwiseDivisible(subset);
}

int main() {
    std::vector<int32_t> result = largestDivisibleSubset({3, 5, 10, 20, 21});
    check(1, result == std::vector<int32_t>{5, 10, 20},
          "prompt example | Expected: [5, 10, 20], Got: " + fmt(result));

    result = largestDivisibleSubset({1, 3, 6, 24});
    check(2, result == std::vector<int32_t>{1, 3, 6, 24},
          "prompt example, every element | Expected: [1, 3, 6, 24], Got: " + fmt(result));

    check(3, largestDivisibleSubset({}).empty(), "empty input");
    check(4, largestDivisibleSubset({7}) == std::vector<int32_t>{7}, "single element");

    result = largestDivisibleSubset({24, 6, 1, 3});
    check(5, result == std::vector<int32_t>{1, 3, 6, 24}, "unsorted input | Got: " + fmt(result));

    result = largestDivisibleSubset({4, 6, 9, 14});
    check(6, result.size() == 1 && (result[0] == 4 || result[0] == 6 || result[0] == 9 || result[0] == 14),
          "no pair divides: any single element | Got: " + fmt(result));

    result = largestDivisibleSubset({2, 3, 4, 8, 9, 27});
    check(7, (result == std::vector<int32_t>{2, 4, 8} || result == std::vector<int32_t>{3, 9, 27})
                 && result.size() == 3,
          "two tied chains: one of them | Got: " + fmt(result));

    try {
        largestDivisibleSubset({0, 2});
        check(8, false, "zero | Expected: IllegalArgumentException, Got: no exception");
    } catch (const std::invalid_argument&) {
        check(8, true, "non-positive element raises IllegalArgumentException");
    }

    JavaRandom rng(24);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        std::vector<int32_t> pool;
        for (int32_t v = 1; v <= 30; v++) {
            pool.push_back(v);
        }
        shuffle(pool, rng);
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = pool[i];
        }
        const std::vector<int32_t> subset = largestDivisibleSubset(nums);
        if (!valid(subset, nums) || static_cast<int32_t>(subset.size()) != largestDivisibleSubsetSizeBruteForce(nums)) {
            bad.push_back(fmt(nums) + " -> " + fmt(subset));
        }
    }
    check(9, bad.empty(), "300 seeded random sets: valid subset of the maximum size | Bad: "
                              + fmt(std::vector<std::string>(bad.begin(),
                                                             bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())))));

    const std::vector<int32_t> unchanged = {24, 6, 1, 3};
    largestDivisibleSubset(unchanged);
    check(10, unchanged == std::vector<int32_t>{24, 6, 1, 3}, "the input array is not modified");

    return failures > 0 ? 1 : 0;
}
