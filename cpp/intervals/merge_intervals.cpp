/*
 * This problem was asked by Snapchat.
 *
 * Given a list of possibly overlapping intervals, return a new list of
 * intervals where all overlapping intervals have been merged.
 *
 * The input list is not necessarily ordered in any way.
 *
 * For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
 * return [(1, 3), (4, 10), (20, 25)].
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

/**
 * Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
 * current merged interval's end whenever the next interval starts at or before it; otherwise the current
 * merged interval is final and a new one begins. Each interval is a {start, end} pair; the input (and the
 * pairs in it) is not modified.
 *
 * Time Complexity: O(n log n), dominated by the sort
 * Space Complexity: O(n) for the output
 */
static std::vector<std::vector<int64_t>> mergeIntervals(const std::vector<std::vector<int64_t>>& intervals) {
    if (intervals.empty()) {
        return {};
    }

    std::vector<std::vector<int64_t>> sorted = intervals;
    // Java's Arrays.sort on objects is stable; keep that so ties on start behave identically.
    std::stable_sort(sorted.begin(), sorted.end(),
                     [](const std::vector<int64_t>& a, const std::vector<int64_t>& b) { return a[0] < b[0]; });
    std::vector<std::vector<int64_t>> merged;
    merged.push_back({sorted[0][0], sorted[0][1]});

    for (size_t i = 1; i < sorted.size(); i++) {
        const int64_t start = sorted[i][0];
        const int64_t end = sorted[i][1];
        std::vector<int64_t>& last = merged.back();
        if (start <= last[1]) {
            last[1] = std::max(last[1], end);
        } else {
            merged.push_back({start, end});
        }
    }

    return merged;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString for long[][]: [[1, 3], [5, 8]]. */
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
    using Intervals = std::vector<std::vector<int64_t>>;
    const std::vector<Intervals> inputs = {
        {{1, 3}, {5, 8}, {4, 10}, {20, 25}},
        {},
        {{1, 5}},
        {{1, 4}, {4, 5}},                    // touching endpoints merge
        {{1, 10}, {2, 3}, {4, 5}},           // fully nested intervals
        {{5, 6}, {1, 2}},                    // unordered input, no overlap
    };
    const std::vector<Intervals> expecteds = {
        {{1, 3}, {4, 10}, {20, 25}},
        {},
        {{1, 5}},
        {{1, 5}},
        {{1, 10}},
        {{1, 2}, {5, 6}},
    };
    for (size_t i = 0; i < inputs.size(); i++) {
        const Intervals result = mergeIntervals(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              "intervals=" + deepToString(inputs[i]) + " | Expected: " + deepToString(expecteds[i])
                  + ", Got: " + deepToString(result));
    }

    return failures > 0 ? 1 : 0;
}
