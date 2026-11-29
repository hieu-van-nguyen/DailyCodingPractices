/*
 * This question was asked by Riot Games.
 *
 * Design and implement a HitCounter class that keeps track of requests (or
 * hits). It should support the following operations:
 *
 * record(timestamp): records a hit that happened at timestamp
 * total(): returns the total number of hits recorded
 * range(lower, upper): returns the number of hits that occurred between
 * timestamps lower and upper (inclusive)
 * Follow-up: What if our system has limited memory
 */

#include <array>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

class HitCounter {
public:
    /**
     * Hits are kept in a sorted array of timestamps. Timestamps normally arrive in order, so record() is an
     * amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the array
     * stays sorted. range(lower, upper) is then two binary searches: the number of timestamps <= upper minus
     * the number < lower.
     *
     * Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
     * second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
     * becomes proportional to the window length, at the cost of range() answers being exact only at bucket
     * boundaries.
     *
     * Time Complexity: record O(1) amortized (O(n) if out of order), total O(1), range O(log n)
     * Space Complexity: O(n)
     */
    HitCounter() { timestamps_.reserve(16); }

    /** Records a hit that happened at the given timestamp. */
    void record(int64_t timestamp) {
        if (!timestamps_.empty() && timestamp < timestamps_.back()) {
            size_t at = bisectRight(timestamp);
            timestamps_.insert(timestamps_.begin() + static_cast<std::ptrdiff_t>(at), timestamp);
        } else {
            timestamps_.push_back(timestamp);
        }
    }

    /** Returns the total number of hits recorded. */
    int32_t total() const { return static_cast<int32_t>(timestamps_.size()); }

    /** Returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper. */
    int32_t range(int64_t lower, int64_t upper) const {
        if (lower > upper) {
            return 0;
        }
        return static_cast<int32_t>(bisectRight(upper) - bisectLeft(lower));
    }

private:
    /** Number of timestamps strictly less than value. */
    size_t bisectLeft(int64_t value) const {
        size_t low = 0;
        size_t high = timestamps_.size();
        while (low < high) {
            size_t mid = low + (high - low) / 2;
            if (timestamps_[mid] < value) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    /** Number of timestamps less than or equal to value. */
    size_t bisectRight(int64_t value) const {
        size_t low = 0;
        size_t high = timestamps_.size();
        while (low < high) {
            size_t mid = low + (high - low) / 2;
            if (value < timestamps_[mid]) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        return low;
    }

    std::vector<int64_t> timestamps_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    HitCounter counter;
    check(1, counter.total() == 0 && counter.range(0, 100) == 0, "empty counter");

    for (int64_t t : {1, 2, 2, 5, 9, 9, 9, 20}) {
        counter.record(t);
    }

    check(2, counter.total() == 8, "total after 8 hits | Expected: 8, Got: " + std::to_string(counter.total()));

    const std::array<std::array<int64_t, 3>, 7> cases = {{
        {2, 9, 6},
        {3, 8, 1},
        {10, 19, 0},
        {0, 100, 8},
        {9, 9, 3},
        {20, 20, 1},
        {9, 2, 0},
    }};
    const std::array<std::string, 7> names = {
        "both ends inclusive, duplicates counted",
        "only the hit at 5",
        "empty window between hits",
        "window covering everything",
        "single-timestamp window",
        "last timestamp",
        "lower > upper",
    };
    int testNumber = 2;
    for (size_t i = 0; i < cases.size(); i++) {
        testNumber++;
        int32_t result = counter.range(cases[i][0], cases[i][1]);
        check(testNumber, result == cases[i][2],
              "range(" + std::to_string(cases[i][0]) + ", " + std::to_string(cases[i][1]) + ") " + names[i]
                  + " | Expected: " + std::to_string(cases[i][2]) + ", Got: " + std::to_string(result));
    }

    // Out-of-order arrival must not break later range queries.
    testNumber++;
    counter.record(4);
    bool ok = counter.total() == 9 && counter.range(3, 5) == 2 && counter.range(2, 9) == 7;
    check(testNumber, ok, "out-of-order record(4) keeps ranges correct");

    return failures > 0 ? 1 : 0;
}
