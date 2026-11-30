/*
 * This problem was asked by Google.
 *
 * Given an array of elements, return the length of the longest subarray
 * where all its elements are distinct.
 *
 * For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
 * longest subarray of distinct elements is [5, 2, 3, 4, 1]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <ranges>
#include <span>
#include <stdexcept>
#include <string>
#include <string_view>
#include <type_traits>
#include <unordered_map>
#include <unordered_set>
#include <variant>
#include <vector>

/** java.util.Random: the exact 48-bit LCG so seeded streams reproduce Java's. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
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

/**
 * Sliding window [left, right] that always holds distinct elements. `lastSeen` maps each value to the
 * index where it most recently appeared. When nums[right] was seen at an index inside the current window,
 * jump `left` just past that earlier occurrence; the window is distinct again without ever moving
 * `left` backwards. Works for any element type with equality and std::hash.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), k = distinct values
 */
template <typename T>
int32_t longestDistinctSubarray(const std::vector<T>& nums) {
    std::unordered_map<T, int32_t> lastSeen;
    int32_t left = 0;
    int32_t best = 0;
    for (std::size_t index = 0; index < nums.size(); index++) {
        const int32_t right = static_cast<int32_t>(index);
        const T& value = nums[index];
        const auto previous = lastSeen.find(value);
        if (previous != lastSeen.end() && previous->second >= left) {
            left = previous->second + 1;
        }
        lastSeen[value] = right;
        best = std::max(best, right - left + 1);
    }
    return best;
}

/** Convenience overload for int arrays (Java int[]; here a span over contiguous ints). */
int32_t longestDistinctSubarray(std::span<const int32_t> nums) {
    const std::vector<int32_t> boxed(nums.begin(), nums.end());
    return longestDistinctSubarray(boxed);
}

/** Independent oracle: try every start and extend while elements stay distinct. */
template <typename T>
int32_t longestDistinctSubarrayBruteForce(const std::vector<T>& nums) {
    int32_t best = 0;
    for (std::size_t start = 0; start < nums.size(); start++) {
        std::unordered_set<T> seen;
        for (std::size_t i = start; i < nums.size(); i++) {
            if (!seen.insert(nums[i]).second) {
                break;
            }
        }
        best = std::max(best, static_cast<int32_t>(seen.size()));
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

/** Java's List.toString(): [1, 2, 3], [a, b], nested lists too. */
template <typename T>
static std::string fmt(const T& value) {
    if constexpr (std::ranges::range<T> && !std::is_convertible_v<const T&, std::string_view>) {
        std::string out = "[";
        bool first = true;
        for (const auto& item : value) {
            if (!first) {
                out += ", ";
            }
            first = false;
            out += fmt(item);
        }
        return out + "]";
    } else {
        return std::format("{}", value);
    }
}

int main() {
    using Input = std::variant<std::vector<int32_t>, std::vector<std::string>>;
    const std::vector<Input> inputs = {
        std::vector<int32_t>{5, 1, 3, 5, 2, 3, 4, 1},
        std::vector<int32_t>{},
        std::vector<int32_t>{7},
        std::vector<int32_t>{1, 1, 1, 1},
        std::vector<int32_t>{1, 2, 3, 4},                  // already all distinct
        std::vector<int32_t>{1, 2, 1, 3, 4, 2, 3},         // [1, 3, 4, 2]
        std::vector<int32_t>{2, 1, 2, 1, 2},
        std::vector<int32_t>{1, 2, 3, 1, 2, 3},
        std::vector<std::string>{"a", "b", "a", "c"},      // not limited to numbers
    };
    const std::vector<int32_t> expecteds = {5, 0, 1, 1, 4, 4, 2, 3, 3};

    int number = 0;
    for (std::size_t i = 0; i < inputs.size(); i++) {
        number++;
        const int32_t result = std::visit([](const auto& list) { return longestDistinctSubarray(list); }, inputs[i]);
        const std::string text = std::visit([](const auto& list) { return fmt(list); }, inputs[i]);
        check(number, result == expecteds[i], std::format("nums={} | Expected: {}, Got: {}", text, expecteds[i], result));
    }

    number++;
    JavaRandom rng(9);
    std::vector<std::vector<int32_t>> bad;
    for (int round = 0; round < 500; round++) {
        std::vector<int32_t> nums;
        const int32_t length = rng.nextInt(15);
        for (int32_t i = 0; i < length; i++) {
            nums.push_back(rng.nextInt(6));
        }
        if (longestDistinctSubarray(nums) != longestDistinctSubarrayBruteForce(nums)) {
            bad.push_back(nums);
        }
    }
    const std::vector<std::vector<int32_t>> badHead(
        bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(number, bad.empty(), "500 seeded random arrays match the oracle | Bad: " + fmt(badHead));

    number++;
    const std::vector<int32_t> sample = {5, 1, 3, 5, 2, 3, 4, 1};
    check(number, longestDistinctSubarray(std::span<const int32_t>(sample)) == 5
            && longestDistinctSubarray(std::span<const int32_t>{}) == 0,
        "the int[] overload agrees with the list version");

    return failures > 0 ? 1 : 0;
}
