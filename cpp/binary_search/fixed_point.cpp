/*
 * This problem was asked by Apple.
 *
 * A fixed point in an array is an element whose value is equal to its index.
 *
 * Given a sorted array of distinct elements, return a fixed point, if one
 * exists. Otherwise, return False.
 *
 * For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
 * you should return False
 *
 * This problem was asked by Amazon.
 *
 * Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.
 *
 * For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
 *
 * (In C++, "False" in the first prompt is returned as std::nullopt by findFixedPoint, the same as the second prompt.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <numeric>
#include <optional>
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

/** Collections.shuffle(list, rnd). */
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (int32_t i = static_cast<int32_t>(list.size()); i > 1; --i) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rnd.nextInt(i))]);
    }
}

/**
 * Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ by at least 1, so
 * a[i+1] - (i+1) >= a[i] - i: the difference never decreases. A fixed point is where it equals 0, so:
 * - a[mid] - mid < 0 (a[mid] < mid): every fixed point is to the right;
 * - a[mid] - mid > 0: every fixed point is to the left;
 * - equal: found.
 * Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
 * fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
 *
 * Returns the fixed point's value (which equals its index), or std::nullopt where the prompt says False.
 * A fixed point at index 0 is returned as 0, so callers must compare with == std::nullopt, not by
 * truthiness.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
static std::optional<int32_t> findFixedPoint(const std::vector<int32_t>& sortedDistinct) {
    int32_t low = 0;
    int32_t high = static_cast<int32_t>(sortedDistinct.size()) - 1;
    while (low <= high) {
        int32_t mid = low + (high - low) / 2;
        int32_t value = sortedDistinct[static_cast<size_t>(mid)];
        if (value == mid) {
            return mid;
        }
        if (value < mid) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return std::nullopt;
}

/** Independent oracle: every index whose value equals it. */
static std::vector<int32_t> findFixedPointsLinear(const std::vector<int32_t>& values) {
    std::vector<int32_t> result;
    for (size_t i = 0; i < values.size(); i++) {
        if (values[i] == static_cast<int32_t>(i)) {
            result.push_back(static_cast<int32_t>(i));
        }
    }
    return result;
}

/**
 * The same monotone difference a[i] - i, but now searching for the LOWEST index where it is 0. Because the
 * difference never decreases, the first index with a[i] - i >= 0 is the only candidate: if its difference
 * is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so there is
 * none. A leftmost binary search finds that index.
 *
 * Returns the index (which equals the value there) or std::nullopt. Index 0 is a valid answer, so compare
 * with == std::nullopt.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
static std::optional<int32_t> findLowestFixedPoint(const std::vector<int32_t>& sortedDistinct) {
    int32_t low = 0;
    int32_t high = static_cast<int32_t>(sortedDistinct.size());
    while (low < high) {
        int32_t mid = low + (high - low) / 2;
        if (static_cast<int64_t>(sortedDistinct[static_cast<size_t>(mid)]) - mid >= 0) {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    if (low < static_cast<int32_t>(sortedDistinct.size()) && sortedDistinct[static_cast<size_t>(low)] == low) {
        return low;
    }
    return std::nullopt;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's String.valueOf(Integer): the number or "null". */
static std::string str(const std::optional<int32_t>& v) {
    return v ? std::to_string(*v) : "null";
}

/** Sorted distinct random sample of the given size from [from, to), like Python's sorted(rng.sample(range)). */
static std::vector<int32_t> sortedSample(JavaRandom& rng, int32_t from, int32_t to, int32_t size) {
    std::vector<int32_t> pool;
    for (int32_t v = from; v < to; v++) {
        pool.push_back(v);
    }
    shuffle(pool, rng);
    std::vector<int32_t> sample(pool.begin(), pool.begin() + size);
    std::sort(sample.begin(), sample.end());
    return sample;
}

int main() {
    std::optional<int32_t> result = findFixedPoint({-6, 0, 2, 40});
    check(1, result && *result == 2, "prompt example | Expected: 2, Got: " + str(result));

    result = findFixedPoint({1, 5, 7, 8});
    check(2, !result, "prompt example with no fixed point (null stands for False) | Expected: null, Got: "
                          + str(result));

    result = findFixedPoint({0, 5});
    check(3, result && *result == 0, "a fixed point at index 0 is the integer 0, not null | Got: " + str(result));

    result = findFixedPoint({});
    check(4, !result, "empty array | Got: " + str(result));

    result = findFixedPoint({-3, -1, 2, 7});
    check(5, result && *result == 2, "negatives before the fixed point | Got: " + str(result));

    result = findFixedPoint({-5, -4, -3, 3});
    check(6, result && *result == 3, "fixed point at the last index | Got: " + str(result));

    result = findFixedPoint({0, 1, 2, 3});
    check(7, result && *result >= 0 && *result <= 3, "every element is a fixed point; any one will do | Got: "
                                                         + str(result));

    std::optional<int32_t> single0 = findFixedPoint({0});
    check(8, !findFixedPoint({5}) && single0 && *single0 == 0, "single elements");
    check(9, !findFixedPoint({2, 3, 4}) && !findFixedPoint({-3, -2, -1}),
          "all values above or all below their index");

    JavaRandom rng(99);
    int bad = 0;
    int found = 0;
    int missing = 0;
    for (int round = 0; round < 3000; round++) {
        int32_t size = rng.nextInt(10);
        std::vector<int32_t> values = sortedSample(rng, -8, 14, size);
        std::optional<int32_t> r = findFixedPoint(values);
        std::vector<int32_t> expected = findFixedPointsLinear(values);
        bool wrong;
        if (!expected.empty()) {
            found++;
            wrong = !r || std::find(expected.begin(), expected.end(), *r) == expected.end();
        } else {
            missing++;
            wrong = r.has_value();
        }
        if (wrong) {
            bad++;
        }
    }
    check(10, bad == 0 && found > 300 && missing > 300,
          std::format("3000 seeded random sorted distinct arrays: finds a true fixed point exactly when one exists "
                      "({} with, {} without) | Bad: {}", found, missing, bad));

    const int32_t million = 1'000'000;
    std::vector<int32_t> below(static_cast<size_t>(million));
    std::vector<int32_t> identity(static_cast<size_t>(million));
    for (int32_t i = 0; i < million; i++) {
        below[static_cast<size_t>(i)] = i - million;
        identity[static_cast<size_t>(i)] = i;
    }
    std::optional<int32_t> fromIdentity = findFixedPoint(identity);
    check(11, !findFixedPoint(below) && fromIdentity && *fromIdentity >= 0 && *fromIdentity < million,
          "a million elements");

    // --- second prompt: the LOWEST fixed point, null when absent ---
    result = findLowestFixedPoint({-5, -3, 2, 3});
    check(12, result && *result == 2,
          "second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest is 2 | Got: " + str(result));

    std::optional<int32_t> zeroFirst = findLowestFixedPoint({0, 5});
    std::optional<int32_t> run = findLowestFixedPoint({0, 1, 2, 3});
    std::optional<int32_t> last = findLowestFixedPoint({-2, -1, 0, 3});
    bool ok = !findLowestFixedPoint({}) && !findLowestFixedPoint({1, 5, 7})
              && zeroFirst && *zeroFirst == 0 && run && *run == 0 && last && *last == 3
              && !findLowestFixedPoint({-3, -2, -1});
    check(13, ok, "empty, none, index 0 (returned as 0, not null), a run of fixed points (the first one) and the "
                  "last index");

    bad = 0;
    for (int round = 0; round < 3000; round++) {
        int32_t size = rng.nextInt(10);
        std::vector<int32_t> values = sortedSample(rng, -8, 14, size);
        std::vector<int32_t> expected = findFixedPointsLinear(values);
        std::optional<int32_t> lowest = findLowestFixedPoint(values);
        std::optional<int32_t> want = expected.empty() ? std::nullopt : std::optional<int32_t>(expected[0]);
        if (lowest != want) {
            bad++;
        }
    }
    check(14, bad == 0,
          std::format("3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit "
                      "of a linear scan | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
