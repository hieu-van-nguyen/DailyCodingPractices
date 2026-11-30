/*
 * This problem was asked by Google.
 *
 * Given an array of strictly the characters 'R', 'G', and 'B', segregate
 * the values of the array so that all the Rs come first, the Gs come
 * second, and the Bs come last. You can only swap elements of the array.
 *
 * Do this in linear time and in-place.
 *
 * For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
 * should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].
 */

#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/**
 * Dutch National Flag three-way partition. Three pointers: everything before `low` is confirmed 'R',
 * everything from `low` to `mid - 1` is confirmed 'G', everything after `high` is confirmed
 * 'B'; `mid` scans the unknown middle region. A single left-to-right pass classifies and swaps each
 * element into its final zone. The array (a std::string used as a char array) is rearranged in place and
 * also returned.
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1), in-place
 */
std::string& sortColors(std::string& arr) {
    size_t low = 0;
    size_t mid = 0;
    size_t highEnd = arr.size();  // one past the last unclassified element

    while (mid < highEnd) {
        if (arr[mid] == 'R') {
            std::swap(arr[low], arr[mid]);
            low++;
            mid++;
        } else if (arr[mid] == 'G') {
            mid++;
        } else {  // 'B'
            std::swap(arr[mid], arr[highEnd - 1]);
            highEnd--;
        }
    }

    return arr;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for a char array: [G, B, R]. */
static std::string fmt(const std::string& chars) {
    std::string out = "[";
    for (size_t i = 0; i < chars.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += chars[i];
    }
    return out + "]";
}

int main() {
    const std::vector<std::pair<std::string, std::string>> testCases = {
        {"GBRRBRG", "RRRGGBB"},
        {"", ""},
        {"R", "R"},
        {"BGR", "RGB"},
        {"RRR", "RRR"},
        {"BBGGRR", "RRGGBB"},
    };

    for (size_t i = 0; i < testCases.size(); i++) {
        const std::string& arr = testCases[i].first;
        const std::string& expected = testCases[i].second;
        std::string result = arr;
        sortColors(result);
        check(static_cast<int>(i) + 1, result == expected,
              std::format("Input: {} | Expected: {}, Got: {}", fmt(arr), fmt(expected), fmt(result)));
    }

    return failures > 0 ? 1 : 0;
}
