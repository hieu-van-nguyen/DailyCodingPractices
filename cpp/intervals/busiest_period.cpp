/*
 * This problem was asked by Amazon.
 *
 * You are given a list of data entries that represent entries and exits of
 * groups of people into a building. An entry looks like this:
 *
 * {"timestamp": 1526579928, count: 3, "type": "enter"}
 *
 * This means 3 people entered the building. An exit looks like this:
 *
 * {"timestamp": 1526580382, count: 2, "type": "exit"}
 *
 * This means that 2 people exited the building. timestamp is in Unix time.
 *
 * Find the busiest period in the building, that is, the time with the most
 * people in the building. Return it as a pair of (start, end) timestamps.
 * You can assume the building always starts off and ends up empty, i.e.
 * with 0 people inside.
 *
 * (The prompt's example writes `count` without quotes; the key is "count"
 * in the data used here. In C++ each entry is an Entry struct with the
 * fields timestamp, count and type.)
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

/** One data entry: `type` is "enter" or "exit" (anything other than "enter" counts as an exit). */
struct Entry {
    int64_t timestamp;
    int64_t count;
    std::string type;

    bool operator==(const Entry&) const = default;
};

/** Math.addExact for long. */
static int64_t addExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_add_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * Sweep line. Events are grouped by timestamp and sorted; after applying *every* event at one timestamp
 * the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is a
 * candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
 * counts, so a momentary enters-first peak that never really existed is not reported.
 *
 * Returns {start, end} of the first period (earliest) that holds the maximum occupancy, or std::nullopt for no
 * entries. The input need not be sorted and is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
static std::optional<std::array<int64_t, 2>> busiestPeriod(const std::vector<Entry>& entries) {
    if (entries.empty()) {
        return std::nullopt;
    }

    std::map<int64_t, int64_t> netChange;
    for (const Entry& entry : entries) {
        const int64_t delta = entry.type == "enter" ? entry.count : -entry.count;
        auto [it, inserted] = netChange.try_emplace(entry.timestamp, delta);
        if (!inserted) {
            it->second = addExact(it->second, delta);
        }
    }

    std::vector<int64_t> timestamps;
    timestamps.reserve(netChange.size());
    for (const auto& [timestamp, change] : netChange) {
        timestamps.push_back(timestamp);
    }
    int64_t occupancy = 0;
    int64_t bestCount = -1;
    std::optional<std::array<int64_t, 2>> bestPeriod;
    for (size_t i = 0; i + 1 < timestamps.size(); i++) {
        const int64_t timestamp = timestamps[i];
        occupancy += netChange.at(timestamp);
        if (occupancy > bestCount) {
            bestCount = occupancy;
            bestPeriod = std::array<int64_t, 2>{timestamp, timestamps[i + 1]};
        }
    }
    return bestPeriod;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString(long[]) with null: [3, 5] or null. */
static std::string fmt(const std::optional<std::array<int64_t, 2>>& period) {
    if (!period) {
        return "null";
    }
    return "[" + std::to_string((*period)[0]) + ", " + std::to_string((*period)[1]) + "]";
}

/** True if `period` holds exactly {start, end}. */
static bool is(const std::optional<std::array<int64_t, 2>>& period, int64_t start, int64_t end) {
    return period && (*period)[0] == start && (*period)[1] == end;
}

static Entry enter(int64_t ts, int64_t count) {
    return Entry{ts, count, "enter"};
}

static Entry leave(int64_t ts, int64_t count) {
    return Entry{ts, count, "exit"};
}

int main() {
    // occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
    std::vector<Entry> entries = {enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4)};
    auto result = busiestPeriod(entries);
    check(1, is(result, 3, 5), "single peak | Expected: (3, 5), Got: " + fmt(result));

    const std::vector<Entry> shuffled = {leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)};
    const std::vector<Entry> snapshot = shuffled;
    result = busiestPeriod(shuffled);
    check(2, is(result, 3, 5) && shuffled == snapshot, "unsorted input, input unchanged | Got: " + fmt(result));

    // Two equal peaks -> the earliest is returned.
    entries = {enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2)};
    result = busiestPeriod(entries);
    check(3, is(result, 1, 3), "tie goes to the earliest period | Expected: (1, 3), Got: " + fmt(result));

    // At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
    // would see a phantom peak of 5.
    entries = {enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3)};
    result = busiestPeriod(entries);
    check(4, is(result, 4, 9),
          "simultaneous enter/exit uses the net change | Expected: (4, 9), Got: " + fmt(result));

    check(5, !busiestPeriod(std::vector<Entry>{}).has_value(), "no entries | Expected: null");

    result = busiestPeriod(std::vector<Entry>{enter(10, 4), leave(20, 4)});
    check(6, is(result, 10, 20), "a single visit | Expected: (10, 20), Got: " + fmt(result));

    // Realistic Unix timestamps.
    entries = {enter(1526579928LL, 3), enter(1526580000LL, 1), leave(1526580382LL, 2), leave(1526580500LL, 2)};
    result = busiestPeriod(entries);
    check(7, is(result, 1526580000LL, 1526580382LL), "Unix timestamps | Got: " + fmt(result));

    return failures > 0 ? 1 : 0;
}
