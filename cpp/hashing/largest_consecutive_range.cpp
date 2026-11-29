/*
 * This problem was asked by Airbnb.
 *
 * Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
 *
 * For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
 *
 * (The range is returned as a std::optional<std::pair<int64_t, int64_t>>{low, high}; an empty array has no range and returns std::nullopt.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; --i) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rnd.nextInt(i))]);
    }
}

}  // namespace

using Range = std::pair<int64_t, int64_t>;

/**
 * Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
 * start, walk upward while the next integer is present. Each number is visited a constant number of times
 * (once as a possible start check, and at most once inside a walk, because walks only begin at range
 * starts), so the whole thing is linear. Returns {low, high}, both inclusive. Ties between ranges of equal
 * size go to the smaller range start. An empty array returns std::nullopt; duplicates are fine. The values are
 * kept as int64_t so that INT32_MAX and INT32_MIN cause no overflow.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
static std::optional<Range> largestRange(const std::vector<int32_t>& nums) {
    std::unordered_set<int64_t> present;
    for (int32_t num : nums) {
        present.insert(static_cast<int64_t>(num));
    }
    std::optional<Range> best;
    for (int64_t start : present) {
        if (present.contains(start - 1)) {
            continue;
        }
        int64_t end = start;
        while (present.contains(end + 1)) {
            end++;
        }
        if (!best.has_value() || end - start > best->second - best->first
            || (end - start == best->second - best->first && start < best->first)) {
            best = Range{start, end};
        }
    }
    return best;
}

/** Independent oracle: sort the distinct values and scan for the longest run of consecutive integers. */
static std::optional<Range> largestRangeBySorting(const std::vector<int32_t>& nums) {
    const std::set<int32_t> distinct(nums.begin(), nums.end());
    if (distinct.empty()) {
        return std::nullopt;
    }
    std::vector<int64_t> values;
    for (int32_t value : distinct) {
        values.push_back(value);
    }
    int64_t best = values[0];
    int64_t runStart = values[0];
    int64_t bestEnd = values[0];
    for (size_t i = 1; i < values.size(); ++i) {
        const int64_t previous = values[i - 1];
        const int64_t current = values[i];
        if (current != previous + 1) {
            runStart = current;
        }
        if (current - runStart > bestEnd - best) {
            best = runStart;
            bestEnd = current;
        }
    }
    return Range{best, bestEnd};
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::optional<Range>& range) {
    return range.has_value() ? std::format("({}, {})", range->first, range->second) : "null";
}

// Arrays.toString(int[])
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        out += (i > 0 ? ", " : "") + std::to_string(v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<int32_t> prompt = {9, 6, 1, 3, 8, 10, 12, 11};
    std::optional<Range> result = largestRange(prompt);
    check(1, result == Range{8, 12}, "prompt example | Expected: (8, 12), Got: " + show(result));

    const std::vector<std::vector<int32_t>> inputs = {{}, {5}, {1, 2, 3}, {3, 2, 1}, {1, 3, 5}, {10, 10, 10},
                                                      {-3, -2, -1, 0, 1}, {100, 4, 200, 1, 3, 2}, {1, 2, 10, 11},
                                                      {0, 1, 5, 6, 7, 20}};
    const std::vector<std::optional<Range>> expecteds = {std::nullopt, Range{5, 5}, Range{1, 3}, Range{1, 3},
                                                         Range{1, 1}, Range{10, 10}, Range{-3, 1}, Range{1, 4},
                                                         Range{1, 2}, Range{5, 7}};
    int number = 1;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        result = largestRange(inputs[i]);
        check(number, result == expecteds[i] && result == largestRangeBySorting(inputs[i]),
              fmt(inputs[i]) + " | Expected: " + show(expecteds[i]) + ", Got: " + show(result));
    }

    ++number;
    JavaRandom rng(193);
    int32_t bad = 0;
    for (int round = 0; round < 2000; ++round) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(21)));
        for (int32_t& num : nums) {
            num = rng.nextInt(31) - 15;
        }
        if (largestRange(nums) != largestRangeBySorting(nums)) {
            ++bad;
        }
    }
    check(number, bad == 0,
          std::format("2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: {}",
                      bad));

    ++number;
    const int32_t n = 300'000;
    std::vector<int32_t> shuffled;
    for (int32_t i = 0; i < n; i += 2) {
        shuffled.push_back(i);
    }
    for (int32_t i = 1; i < n; i += 2) {
        shuffled.push_back(i);
    }
    JavaRandom shuffleRng(7);
    shuffle(shuffled, shuffleRng);
    check(number, largestRange(shuffled) == Range{0, n - 1},
          std::format("{} shuffled numbers forming one range, in linear time", n));

    ++number;
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    check(number,
          largestRange({kMax, kMax - 1, kMin}) == Range{kMax - 1LL, kMax}
              && largestRange({kMin, kMin + 1}) == Range{kMin, kMin + 1LL},
          "extreme int values do not overflow when probing n - 1 and n + 1");

    return failures > 0 ? 1 : 0;
}
