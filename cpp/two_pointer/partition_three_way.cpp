/*
 * This problem was asked by Amazon.
 *
 * Given a pivot x, and a list lst, partition the list into three parts.
 *
 * The first part contains all elements in lst that are less than x
 * The second part contains all elements in lst that are equal to x
 * The third part contains all elements in lst that are larger than x
 * Ordering within a part can be arbitrary.
 *
 * For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
 * partition may be [9, 3, 5, 10, 10, 12, 14]
 *
 * (This is the same three-way partition as `SortColors`, generalized
 * from the fixed values 0/1/2 to an arbitrary pivot.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Exact port of java.util.Random's 48-bit LCG (only what this file needs). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 means int overflow, so reject (computed unsigned to wrap).
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                     + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

}  // namespace

/**
 * Dutch national flag with three pointers: `lo` is the end of the "less than x" region, `hi` is the
 * start of the "greater than x" region, and `i` scans the unclassified middle. A smaller element is
 * swapped into the low region, a larger one into the high region (and NOT advanced past, since the swapped-in
 * element is still unclassified), and an equal one is left in place.
 *
 * Mutates `lst` in place and returns it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
std::vector<int32_t>& partitionAround(std::vector<int32_t>& lst, int32_t x) {
    size_t lo = 0;
    size_t i = 0;
    // hi is one past the last unclassified element, so that an empty list needs no signed index.
    size_t hiEnd = lst.size();
    while (i < hiEnd) {
        if (lst[i] < x) {
            std::swap(lst[lo], lst[i]);
            lo++;
            i++;
        } else if (lst[i] > x) {
            std::swap(lst[i], lst[hiEnd - 1]);
            hiEnd--;
        } else {
            i++;
        }
    }
    return lst;
}

/** Independent check: same multiset, and the three regions are in order. */
bool isValidPartition(const std::vector<int32_t>& result, const std::vector<int32_t>& original, int32_t x) {
    std::vector<int32_t> sortedResult = result;
    std::vector<int32_t> sortedOriginal = original;
    std::sort(sortedResult.begin(), sortedResult.end());
    std::sort(sortedOriginal.begin(), sortedOriginal.end());
    if (sortedResult != sortedOriginal) {
        return false;
    }
    int stage = 0;  // 0: expecting < x, 1: expecting == x, 2: expecting > x
    for (int32_t value : result) {
        int kind = value < x ? 0 : (value == x ? 1 : 2);
        if (kind < stage) {
            return false;
        }
        stage = kind;
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int array. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<int32_t> pivots = {10, 5, 5, 5, 5, 0, 4, 7};
    std::vector<std::vector<int32_t>> lists = {
        {9, 12, 3, 5, 14, 10, 10},
        {},
        {5, 5, 5},
        {1, 2, 3},                    // nothing equal or larger
        {9, 8, 7},                    // nothing smaller or equal
        {3, -1, 0, 2, -5, 0, 1},      // negatives and zero pivot
        {4, 9, 1, 4, 9, 1, 4},
        {7},
    };

    int number = 0;
    for (size_t i = 0; i < lists.size(); i++) {
        number++;
        std::vector<int32_t>& lst = lists[i];
        const std::vector<int32_t> original = lst;
        std::vector<int32_t>& result = partitionAround(lst, pivots[i]);
        bool ok = &result == &lst && isValidPartition(result, original, pivots[i]);
        check(number, ok, std::format("x={}, lst={} | Got: {}", pivots[i], fmt(original), fmt(result)));
    }

    // Extra (Java): random arrays, including extreme values.
    number++;
    JavaRandom rng(19);
    int bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::vector<int32_t> lst(static_cast<size_t>(rng.nextInt(20)));
        for (size_t i = 0; i < lst.size(); i++) {
            lst[i] = rng.nextInt(9) - 4;
        }
        int32_t x = rng.nextInt(9) - 4;
        const std::vector<int32_t> original = lst;
        if (!isValidPartition(partitionAround(lst, x), original, x)) {
            bad++;
        }
    }
    std::vector<int32_t> extremes = {INT32_MAX, INT32_MIN, 0, INT32_MAX, INT32_MIN};
    const std::vector<int32_t> extremesOriginal = extremes;
    bool extremesOk = isValidPartition(partitionAround(extremes, 0), extremesOriginal, 0);
    check(number, bad == 0 && extremesOk,
          std::format("1000 seeded random arrays and extreme int values partition correctly | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
