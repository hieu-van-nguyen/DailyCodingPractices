/*
 * This problem was asked by Sumo Logic.
 *
 * Given an unsorted array, in which all elements are distinct, find a "peak"
 * element in O(log N) time.
 *
 * An element is considered a peak if it is greater than both its left and
 * right neighbors. It is guaranteed that the first and last elements are
 * lower than all others
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java tests exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java's int arithmetic wraps here; do it unsigned to avoid signed-overflow UB.
                const int32_t probe = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                           + static_cast<uint32_t>(m));
                if (probe >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

using IntUnaryOperator = std::function<int32_t(int32_t)>;

/**
 * Same search over a read-only view: `at` returns the element at an index in [0, length). It lets the
 * tests count how many elements are read.
 */
static int32_t findPeakIndex(int32_t length, const IntUnaryOperator& at) {
    if (length < 3) {
        throw std::invalid_argument("need at least three elements");
    }
    int32_t low = 1;
    int32_t high = length - 2;
    while (low <= high) {
        const int32_t mid = low + (high - low) / 2;
        const int32_t left = at(mid - 1);
        const int32_t middle = at(mid);
        const int32_t right = at(mid + 1);
        if (left < middle && middle > right) {
            return mid;
        }
        if (middle < right) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    throw std::invalid_argument("no peak found: the array breaks the stated guarantees");
}

/**
 * Binary search on the slope. Look at the middle element:
 *  - if it is greater than both neighbours, it is a peak;
 *  - if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
 *    lower than everything else, it must come back down somewhere to the right, so a peak exists in the right
 *    half;
 *  - otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
 *    element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
 *    half.
 * Each step discards half of the candidates. The first and last elements are never candidates (they cannot
 * exceed a neighbour they lack).
 *
 * Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
 * (std::invalid_argument otherwise). If the promised guarantees do not hold and the search runs
 * out of candidates, std::invalid_argument is thrown.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
static int32_t findPeakIndex(const std::vector<int32_t>& values) {
    return findPeakIndex(static_cast<int32_t>(values.size()),
                         [&values](int32_t i) { return values[static_cast<std::size_t>(i)]; });
}

/** The peak element itself rather than its index. */
static int32_t findPeak(const std::vector<int32_t>& values) {
    return values[static_cast<std::size_t>(findPeakIndex(values))];
}

/** Independent oracle: every index that beats both neighbours, by a plain scan. */
static std::vector<int32_t> allPeakIndices(const std::vector<int32_t>& values) {
    std::vector<int32_t> peaks;
    for (std::size_t i = 1; i + 1 < values.size(); i++) {
        if (values[i - 1] < values[i] && values[i] > values[i + 1]) {
            peaks.push_back(static_cast<int32_t>(i));
        }
    }
    return peaks;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool throwsIllegalArgument(const std::vector<int32_t>& values) {
    try {
        findPeakIndex(values);
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    }
}

static bool contains(const std::vector<int32_t>& list, int32_t value) {
    return std::ranges::find(list, value) != list.end();
}

static int32_t permutationBad = 0;
static int32_t permutationChecked = 0;

/** Fills middle[position..] with every ordering of the unused values from [2, n), testing each full array. */
static void permute(std::vector<int32_t>& values, std::vector<bool>& used, int32_t position, int32_t n,
                    int32_t end0, int32_t end1) {
    if (position == n - 1) {
        values[0] = end0;
        values[static_cast<std::size_t>(n - 1)] = end1;
        permutationChecked++;
        if (!contains(allPeakIndices(values), findPeakIndex(values))) {
            permutationBad++;
        }
        return;
    }
    for (int32_t v = 2; v < n; v++) {
        if (!used[static_cast<std::size_t>(v)]) {
            used[static_cast<std::size_t>(v)] = true;
            values[static_cast<std::size_t>(position)] = v;
            permute(values, used, position + 1, n, end0, end1);
            used[static_cast<std::size_t>(v)] = false;
        }
    }
}

int main() {
    std::vector<int32_t> values = {1, 3, 5, 4, 2, 0};
    int32_t result = findPeakIndex(values);
    check(1, result == 2 && findPeak(values) == 5,
          std::format("a single mountain | Expected index 2 (value 5), Got: {}", result));

    values = {0, 5, 2, 8, 3, 1};
    result = findPeakIndex(values);
    check(2, result == 1 || result == 3,
          std::format("two peaks: either is acceptable | Got index {}, value {}", result,
                      values[static_cast<std::size_t>(result)]));

    check(3, findPeakIndex(std::vector<int32_t>{0, 9, 1}) == 1, "the smallest valid array");
    check(4, findPeak(std::vector<int32_t>{0, 1, 2, 3, 4, 5, 6, 2, 1}) == 6, "strictly rising then falling");

    int32_t accepted = 0;
    const std::vector<std::vector<int32_t>> invalid = {{}, {1}, {1, 2}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}};
    for (const std::vector<int32_t>& invalidCase : invalid) {
        if (!throwsIllegalArgument(invalidCase)) {
            accepted++;
        }
    }
    check(5, accepted == 0,
          std::format("too short, or breaking the end-point guarantee (monotone), throws "
                      "IllegalArgumentException | Accepted: {}",
                      accepted));

    for (int32_t n = 3; n < 8; n++) {
        {
            std::vector<int32_t> arr(static_cast<std::size_t>(n));
            std::vector<bool> used(static_cast<std::size_t>(n));
            permute(arr, used, 1, n, 0, 1);
        }
        {
            std::vector<int32_t> arr(static_cast<std::size_t>(n));
            std::vector<bool> used(static_cast<std::size_t>(n));
            permute(arr, used, 1, n, 1, 0);
        }
    }
    check(6, permutationBad == 0,
          std::format("every valid array of 3 to 7 elements ({} of them): the index returned really is a peak | Bad: {}",
                      permutationChecked, permutationBad));

    JavaRandom rng(125);
    int32_t bad = 0;
    for (int32_t round = 0; round < 1000; round++) {
        const int32_t n = 3 + rng.nextInt(58);
        std::unordered_set<int32_t> chosen;
        std::vector<int32_t> arr(static_cast<std::size_t>(n));
        arr[0] = rng.nextInt(2);
        for (int32_t i = 1; i < n - 1; i++) {
            int32_t v = 0;
            do {
                v = 10 + rng.nextInt(5 * n);  // distinct, values spread out
            } while (!chosen.insert(v).second);
            arr[static_cast<std::size_t>(i)] = v;
        }
        arr[static_cast<std::size_t>(n - 1)] = 1 - arr[0];
        if (!contains(allPeakIndices(arr), findPeakIndex(arr))) {
            bad++;
        }
    }
    check(7, bad == 0,
          std::format("1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: {}", bad));

    const int32_t n = 1'000'000;
    std::vector<int32_t> big(static_cast<std::size_t>(n));
    std::unordered_set<int32_t> chosen;
    chosen.reserve(static_cast<std::size_t>(n));
    big[0] = 0;
    for (int32_t i = 1; i < n - 1; i++) {
        int32_t v = 0;
        do {
            v = 2 + rng.nextInt(10 * n - 2);
        } while (!chosen.insert(v).second);
        big[static_cast<std::size_t>(i)] = v;
    }
    big[static_cast<std::size_t>(n - 1)] = 1;
    int32_t reads = 0;
    const int32_t index = findPeakIndex(n, [&](int32_t i) {
        reads++;
        return big[static_cast<std::size_t>(i)];
    });
    const int32_t limit =
        3 * static_cast<int32_t>(std::ceil(std::log(static_cast<double>(n)) / std::log(2.0))) + 6;
    const bool ok = contains(allPeakIndices(big), index) && reads <= limit;
    check(8, ok,
          std::format("a random array of a million elements: only {} reads (limit {}, a scan would need {})", reads,
                      limit, n));

    return failures > 0 ? 1 : 0;
}
