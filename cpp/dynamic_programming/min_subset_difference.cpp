/*
 * This problem was asked by Microsoft.
 *
 * Given an array of positive integers, divide the array into two subsets
 * such that the difference between the sum of the subsets is as small as
 * possible.
 *
 * For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
 * {5, 15, 20}, which has a difference of 5, which is the smallest possible
 * difference.
 */

#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <format>
#include <iostream>
#include <limits>
#include <map>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

/** Java's java.util.Random 48-bit linear congruential generator (exact stream). */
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
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 in wrapping int arithmetic.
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

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** The two subsets (each in the original order) and the difference of their sums. */
struct Split {
    std::vector<int32_t> smaller;
    std::vector<int32_t> larger;
    int64_t difference;
};

/**
 * Subset-sum DP. If one subset has sum s, the other has total - s, and
 * the difference is total - 2s; so find the reachable s <= total / 2
 * that is largest. how[s] stores the index of the item whose
 * processing first made sum s reachable; the previous sum s - nums[i]
 * was reachable BEFORE item i, so walking back through how
 * uses each item at most once and recovers an actual subset.
 *
 * Returns (smaller subset, larger subset, difference), each subset
 * listed in the original order. The split is one optimal answer; when
 * several exist, which one is returned is not specified. Elements must
 * be positive integers, otherwise std::invalid_argument (Java's
 * IllegalArgumentException). Sums are held in int64_t.
 *
 * Time Complexity: O(n * total)
 * Space Complexity: O(total)
 */
Split minSubsetDifference(const std::vector<int32_t>& nums) {
    for (const int32_t x : nums) {
        if (x <= 0) {
            throw std::invalid_argument("all elements must be positive integers");
        }
    }

    int64_t total = 0;
    for (const int32_t x : nums) {
        total += x;
    }
    const int64_t half = total / 2;
    std::map<int64_t, int32_t> how;
    how[0] = -1;
    for (size_t i = 0; i < nums.size(); i++) {
        std::vector<int64_t> snapshot;   // sums reachable before item i
        snapshot.reserve(how.size());
        for (const auto& entry : how) {
            snapshot.push_back(entry.first);
        }
        for (const int64_t s : snapshot) {
            const int64_t newSum = s + nums[i];
            if (newSum <= half && !how.contains(newSum)) {
                how[newSum] = static_cast<int32_t>(i);
            }
        }
    }

    int64_t best = 0;
    for (const auto& entry : how) {
        best = std::max(best, entry.first);
    }
    std::vector<bool> chosen(nums.size(), false);
    int64_t s = best;
    while (s > 0) {
        const auto i = static_cast<size_t>(how.at(s));
        chosen[i] = true;
        s -= nums[i];
    }

    Split result{{}, {}, total - 2 * best};
    for (size_t i = 0; i < nums.size(); i++) {
        (chosen[i] ? result.smaller : result.larger).push_back(nums[i]);
    }
    return result;
}

/** Independent oracle: try every subset. */
int64_t minSubsetDifferenceBruteForce(const std::vector<int32_t>& nums) {
    int64_t total = 0;
    for (const int32_t x : nums) {
        total += x;
    }
    int64_t best = std::numeric_limits<int64_t>::max();
    for (int32_t mask = 0; mask < (1 << nums.size()); mask++) {
        int64_t sum = 0;
        for (size_t k = 0; k < nums.size(); k++) {
            if (((mask >> k) & 1) == 1) {
                sum += nums[k];
            }
        }
        best = std::min(best, std::abs(total - 2 * sum));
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

/** Formats a vector the way Java prints a List / Arrays.toString: [1, 2, 3]. */
template <class T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        if constexpr (std::is_same_v<T, std::string>) {
            out += v[i];
        } else {
            out += std::to_string(v[i]);
        }
    }
    return out + "]";
}

/** Java's list.subList(0, min(count, size)). */
template <class T>
static std::vector<T> head(const std::vector<T>& v, size_t count) {
    return std::vector<T>(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min(count, v.size())));
}

static int64_t sum(const std::vector<int32_t>& list) {
    int64_t total = 0;
    for (const int32_t x : list) {
        total += x;
    }
    return total;
}

static bool isPartition(const std::vector<int32_t>& nums, const std::vector<int32_t>& a,
                        const std::vector<int32_t>& b) {
    std::vector<int32_t> merged(a);
    merged.insert(merged.end(), b.begin(), b.end());
    std::sort(merged.begin(), merged.end());
    std::vector<int32_t> expected(nums);
    std::sort(expected.begin(), expected.end());
    return merged == expected;
}

static std::string show(const Split& r) {
    return fmt(r.smaller) + ", " + fmt(r.larger) + ", " + std::to_string(r.difference);
}

int main() {
    std::vector<int32_t> nums = {5, 10, 15, 20, 25};
    Split r = minSubsetDifference(nums);
    const int64_t sa = sum(r.smaller);
    const int64_t sb = sum(r.larger);
    bool ok = r.difference == 5 && isPartition(nums, r.smaller, r.larger) && std::min(sa, sb) == 35 &&
              std::max(sa, sb) == 40 && sb - sa == r.difference;
    check(1, ok, "prompt example: sums 35 and 40, difference 5 | Got: " + show(r));

    r = minSubsetDifference({});
    check(2, r.smaller.empty() && r.larger.empty() && r.difference == 0, "empty array | Got: " + show(r));

    r = minSubsetDifference({7});
    check(3, r.smaller.empty() && r.larger == std::vector<int32_t>{7} && r.difference == 7,
          "single element | Got: " + show(r));

    r = minSubsetDifference({4, 4});
    check(4, r.difference == 0 && r.smaller == std::vector<int32_t>{4} && r.larger == std::vector<int32_t>{4},
          "perfect split | Got: " + show(r));

    nums = {1, 2, 3, 9};
    r = minSubsetDifference(nums);
    ok = r.difference == 3 && isPartition(nums, r.smaller, r.larger) && r.larger == std::vector<int32_t>{9};
    check(5, ok, "one huge element dominates | Got: " + show(r));

    nums = {3, 1, 4, 2, 2};
    r = minSubsetDifference(nums);
    ok = r.difference == 0 && isPartition(nums, r.smaller, r.larger) && sum(r.smaller) == 6 && sum(r.larger) == 6;
    check(6, ok, "duplicates, perfect split to 6 and 6 | Got: " + show(r));

    const std::vector<std::vector<int32_t>> invalid = {{1, -2}, {0, 3}};
    for (size_t i = 0; i < invalid.size(); i++) {
        bool raised = false;
        try {
            minSubsetDifference(invalid[i]);
        } catch (const std::invalid_argument&) {
            raised = true;
        }
        check(7 + static_cast<int>(i), raised,
              "non-positive element " + fmt(invalid[i]) + " raises IllegalArgumentException");
    }

    JavaRandom rng(6);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        std::vector<int32_t> arr(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < arr.size(); i++) {
            arr[i] = 1 + rng.nextInt(12);
        }
        const Split s = minSubsetDifference(arr);
        if (s.difference != minSubsetDifferenceBruteForce(arr) || !isPartition(arr, s.smaller, s.larger) ||
            sum(s.larger) - sum(s.smaller) != s.difference || s.difference < 0) {
            bad.push_back(fmt(arr));
        }
    }
    check(9, bad.empty(),
          "300 seeded random arrays: optimal difference, valid partition | Bad: " + fmt(head(bad, 2)));

    return failures > 0 ? 1 : 0;
}
