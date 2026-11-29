/*
 * This problem was asked by Google.
 *
 * You are given an array of length n + 1 whose elements belong to the set
 * {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
 * Find it in linear time and space.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * Returns a duplicated value, or std::nullopt if no value repeats.
 *
 * <p>The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
 * duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
std::optional<int32_t> findDuplicate(const std::vector<int32_t>& nums) {
    std::unordered_set<int32_t> seen;
    for (const int32_t num : nums) {
        if (!seen.insert(num).second) {
            return num;
        }
    }
    return std::nullopt;
}

// Bounds-checked nums[index] (Java's ArrayIndexOutOfBoundsException -> std::out_of_range); a negative index
// converts to a huge size_t and is rejected too.
static int32_t at(const std::vector<int32_t>& nums, int32_t index) {
    return nums.at(static_cast<size_t>(index));
}

/**
 * Bonus beyond what the prompt requires: O(1) space, without modifying the array. Because every value is
 * in 1..n and the array has n + 1 slots, treating nums[i] as a "next pointer" from index i gives a
 * functional graph that must contain a cycle, and the cycle's entry point is a duplicated value (two
 * different indices point into it). Floyd's tortoise-and-hare finds that entry point.
 *
 * <p>The array must be non-empty with every value in 1..n (a std::out_of_range is thrown for an empty
 * array or an out-of-range value).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
int32_t findDuplicateConstantSpace(const std::vector<int32_t>& nums) {
    int32_t slow = at(nums, 0);
    int32_t fast = at(nums, 0);
    while (true) {
        slow = at(nums, slow);
        fast = at(nums, at(nums, fast));
        if (slow == fast) {
            break;
        }
    }

    slow = at(nums, 0);
    while (slow != fast) {
        slow = at(nums, slow);
        fast = at(nums, fast);
    }
    return slow;
}

// --- Test Suite ---

// Formats a vector like Java's Arrays.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static int count(const std::vector<int32_t>& nums, int32_t value) {
    int c = 0;
    for (const int32_t num : nums) {
        if (num == value) {
            c++;
        }
    }
    return c;
}

int main() {
    using Ints = std::vector<int32_t>;
    const std::vector<Ints> testCases{
        {1, 3, 4, 2, 2},
        {3, 1, 3, 4, 2},
        {1, 1},
        {2, 2, 2, 2, 2},
        {1, 2, 3, 4, 5, 6, 6},
        {4, 3, 1, 4, 2},
        {1, 4, 4, 2, 4},        // a value repeated more than twice
        {2, 1, 2},
    };

    int testNumber = 0;
    for (const Ints& nums : testCases) {
        testNumber++;
        const Ints snapshot(nums);
        const std::optional<int32_t> found = findDuplicate(nums);
        const int32_t foundConstant = findDuplicateConstantSpace(nums);
        const bool ok = found.has_value() && count(nums, *found) > 1 && count(nums, foundConstant) > 1
                        && nums == snapshot;
        check(testNumber, ok, "nums=" + fmt(nums) + " | set: " + (found ? std::to_string(*found) : std::string("null"))
                                  + ", Floyd: " + std::to_string(foundConstant) + " (each must occur at least twice)");
    }

    testNumber++;
    const Ints nums{5, 3, 1, 4, 2, 3};
    const std::optional<int32_t> viaSet = findDuplicate(nums);
    check(testNumber, viaSet.has_value() && *viaSet == 3 && findDuplicateConstantSpace(nums) == 3,
          "single duplicate: both methods return 3");

    return failures > 0 ? 1 : 0;
}
