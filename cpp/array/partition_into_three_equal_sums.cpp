/*
 * This problem was asked by Facebook.
 *
 * Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.
 *
 * For example, given the following list:
 *
 * ```python
 * [3, 5, 8, 0, 8]
 * ```
 *
 * Return the following 3 partitions:
 *
 * ```python
 * [[3, 5],
 *  [8, 0],
 *  [8]]
 * ```
 *
 * Which each add up to 8.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

using Parts = std::vector<std::vector<int32_t>>;

static std::vector<int32_t> slice(const std::vector<int32_t>& nums, size_t from, size_t to) {
    return std::vector<int32_t>(nums.begin() + static_cast<std::ptrdiff_t>(from),
                                nums.begin() + static_cast<std::ptrdiff_t>(to));
}

/**
 * One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
 * reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
 * LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
 * keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
 * than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
 * the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
 *
 * <p>The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
 * accepted (negative numbers throw std::invalid_argument). When the whole array sums to zero (all zeros) any
 * three non-empty parts work; the first two elements and the rest are returned, if there are at least three
 * elements. Otherwise returns std::nullopt (the C++ form of the prompt's "null"), including arrays shorter than
 * three, where three non-empty partitions cannot exist. The total is accumulated in an int64_t.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n) for the returned slices
 */
std::optional<Parts> partitionInThree(const std::vector<int32_t>& nums) {
    for (const int32_t x : nums) {
        if (x < 0) {
            throw std::invalid_argument("nums must be non-negative integers");
        }
    }
    const size_t n = nums.size();
    int64_t total = 0;
    for (const int32_t x : nums) {
        total += x;
    }
    if (n < 3 || total % 3 != 0) {
        return std::nullopt;
    }
    const int64_t target = total / 3;
    if (target == 0) {
        return Parts{slice(nums, 0, 1), slice(nums, 1, 2), slice(nums, 2, n)};
    }
    std::optional<size_t> firstCut;
    std::optional<size_t> secondCut;
    int64_t running = 0;
    for (size_t index = 0; index < n; index++) {
        running += nums[index];
        if (running == target) {
            firstCut = index;
        } else if (running == 2 * target) {
            secondCut = index;
        }
    }
    if (!firstCut || !secondCut) {
        return std::nullopt;
    }
    return Parts{slice(nums, 0, *firstCut + 1), slice(nums, *firstCut + 1, *secondCut + 1),
                 slice(nums, *secondCut + 1, n)};
}

static int64_t sum(const std::vector<int32_t>& nums, size_t from, size_t to) {
    int64_t s = 0;
    for (size_t i = from; i < to; i++) {
        s += nums[i];
    }
    return s;
}

/** Independent oracle: try every pair of cut points. */
bool canPartitionByBruteForce(const std::vector<int32_t>& nums) {
    const size_t n = nums.size();
    for (size_t i = 1; i < n; i++) {
        for (size_t j = i + 1; j < n; j++) {
            const int64_t a = sum(nums, 0, i);
            if (a == sum(nums, i, j) && a == sum(nums, j, n)) {
                return true;
            }
        }
    }
    return false;
}

// --- Test Suite ---

// Java's toString for lists: [1, 2, 3], nested lists [[1], [2]]; std::nullopt prints as null.
template <typename T>
static std::string fmt(const T& value) {
    if constexpr (std::is_same_v<T, std::string>) {
        return value;
    } else if constexpr (requires { value.begin(); }) {
        std::string out = "[";
        bool first = true;
        for (const auto& element : value) {
            if (!first) {
                out += ", ";
            }
            first = false;
            out += fmt(element);
        }
        out += ']';
        return out;
    } else {
        return std::format("{}", value);
    }
}

static std::string fmt(const std::optional<Parts>& value) {
    return value ? fmt(*value) : "null";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Random: the exact 48-bit LCG so the seeded streams match the Java tests.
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
            // Java's "u - r + m < 0" int-overflow test, done on the unsigned type.
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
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

/** Null, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums. */
static bool valid(const std::vector<int32_t>& nums, const std::optional<Parts>& result) {
    if (!result) {
        return true;
    }
    if (result->size() != 3) {
        return false;
    }
    std::vector<int32_t> joined;
    int64_t sums[3] = {0, 0, 0};
    for (size_t p = 0; p < 3; p++) {
        if ((*result)[p].empty()) {
            return false;
        }
        for (const int32_t x : (*result)[p]) {
            sums[p] += x;
        }
        joined.insert(joined.end(), (*result)[p].begin(), (*result)[p].end());
    }
    return sums[0] == sums[1] && sums[1] == sums[2] && joined == nums;
}

int main() {
    const std::optional<Parts> result = partitionInThree({3, 5, 8, 0, 8});
    check(1, result && *result == Parts{{3, 5}, {8, 0}, {8}}, std::format("prompt example | Got: {}", fmt(result)));

    const std::vector<std::vector<int32_t>> inputs = {
        {1, 1, 1}, {1, 2, 3}, {2, 2, 2, 2}, {}, {9}, {3, 3},
        {1, 2, 1, 2, 1, 2}, {6, 3, 4, 5}, {6, 3, 3, 6}, {4, 4, 4}, {1, 1, 2, 0, 2},
        {0, 0, 0}, {0, 0, 0, 0, 0}, {0, 5, 0, 5, 0, 5, 0},
        {5, 5, 5, 5, 5, 5, 5, 5, 5},
    };
    const std::vector<std::optional<Parts>> expected = {
        Parts{{1}, {1}, {1}}, std::nullopt, std::nullopt, std::nullopt, std::nullopt, std::nullopt,
        Parts{{1, 2}, {1, 2}, {1, 2}}, std::nullopt, Parts{{6}, {3, 3}, {6}}, Parts{{4}, {4}, {4}},
        Parts{{1, 1}, {2, 0}, {2}},
        Parts{{0}, {0}, {0}}, Parts{{0}, {0}, {0, 0, 0}}, Parts{{0, 5, 0}, {5, 0}, {5, 0}},
        Parts{{5, 5, 5}, {5, 5, 5}, {5, 5, 5}},
    };
    int number = 1;
    for (size_t c = 0; c < inputs.size(); c++) {
        number++;
        const std::vector<int32_t>& nums = inputs[c];
        const std::optional<Parts> got = partitionInThree(nums);
        const std::optional<Parts>& want = expected[c];
        const bool same = want == got;
        const bool ok = same && valid(nums, got) && got.has_value() == canPartitionByBruteForce(nums);
        check(number, ok, std::format("{} | Expected: {}, Got: {}", fmt(nums), fmt(want), fmt(got)));
    }

    number++;
    std::vector<std::string> errors;
    // Python also rejects floats / bools / strings; those cannot be expressed in an int[], so only negatives remain.
    const std::vector<std::vector<int32_t>> badInputs = {{1, -1, 2}, {-5, 1, 1}, {1, 1, -1}, {0, 0, INT32_MIN}};
    for (const auto& bad : badInputs) {
        try {
            partitionInThree(bad);
            errors.push_back(fmt(bad));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(), std::format("negative values raise IllegalArgumentException | Accepted: {}", fmt(errors)));

    number++;
    JavaRandom rng(198);
    std::vector<std::string> badLists;
    int32_t found = 0;
    for (int round = 0; round < 3000; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(12)));
        for (auto& value : nums) {
            value = rng.nextInt(5);
        }
        const std::optional<Parts> got = partitionInThree(nums);
        if (got) {
            found++;
        }
        if (!valid(nums, got) || got.has_value() != canPartitionByBruteForce(nums)) {
            badLists.push_back(fmt(nums));
        }
    }
    const std::vector<std::string> badHead(badLists.begin(),
                                           badLists.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, badLists.size())));
    check(number, badLists.empty() && found > 100,
          std::format("3000 seeded random lists with zeros ({} partitionable): possible/impossible matches brute force "
                      "over all cut pairs and each answer is three non-empty contiguous equal-sum parts | Bad: {}",
                      found, fmt(badHead)));

    number++;
    std::vector<int32_t> big(300000);
    for (size_t i = 0; i < big.size(); i += 2) {
        big[i] = 1;
        big[i + 1] = 2;
    }
    const std::optional<Parts> bigResult = partitionInThree(big);
    check(number, bigResult && (*bigResult)[0].size() == 100000 && (*bigResult)[1].size() == 100000
                      && (*bigResult)[2].size() == 100000,
          "300000 numbers in one pass");

    return failures > 0 ? 1 : 0;
}
