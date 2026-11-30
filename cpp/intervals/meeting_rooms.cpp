/*
 * This problem was asked by Snapchat.
 *
 * Given an array of time intervals (start, end) for classroom lectures
 * (possibly overlapping), find the minimum number of rooms required.
 *
 * For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

/**
 * Split starts and ends into two sorted arrays and sweep them together. Every start we encounter needs a
 * room; every end we encounter before the next start frees one up. The running count's peak is the answer.
 * Each interval is a {start, end} pair; the input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
static int32_t minMeetingRooms(const std::vector<std::vector<int64_t>>& intervals) {
    if (intervals.empty()) {
        return 0;
    }

    std::vector<int64_t> starts(intervals.size());
    std::vector<int64_t> ends(intervals.size());
    for (size_t i = 0; i < intervals.size(); i++) {
        starts[i] = intervals[i][0];
        ends[i] = intervals[i][1];
    }
    std::sort(starts.begin(), starts.end());
    std::sort(ends.begin(), ends.end());

    int32_t rooms = 0;
    int32_t maxRooms = 0;
    size_t s = 0;
    size_t e = 0;

    while (s < starts.size()) {
        if (starts[s] < ends[e]) {
            rooms++;
            maxRooms = std::max(maxRooms, rooms);
            s++;
        } else {
            rooms--;
            e++;
        }
    }

    return maxRooms;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString for long[][]: [[30, 75], [0, 50]]. */
static std::string deepToString(const std::vector<std::vector<int64_t>>& intervals) {
    std::string out = "[";
    for (size_t i = 0; i < intervals.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t j = 0; j < intervals[i].size(); j++) {
            if (j > 0) {
                out += ", ";
            }
            out += std::to_string(intervals[i][j]);
        }
        out += "]";
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<std::vector<int64_t>>> inputs = {
        {{30, 75}, {0, 50}, {60, 150}},
        {},
        {{0, 10}},
        {{0, 10}, {10, 20}},                 // back-to-back, not overlapping
        {{0, 10}, {5, 15}, {10, 20}},
        {{0, 30}, {5, 10}, {15, 20}},
        {{0, 5}, {0, 5}, {0, 5}},            // all identical, fully overlapping
    };
    const std::vector<int32_t> expecteds = {2, 0, 1, 1, 2, 2, 3};
    for (size_t i = 0; i < inputs.size(); i++) {
        const int32_t result = minMeetingRooms(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              "Input: " + deepToString(inputs[i]) + " | Expected: " + std::to_string(expecteds[i]) + ", Got: "
                  + std::to_string(result));
    }

    return failures > 0 ? 1 : 0;
}
