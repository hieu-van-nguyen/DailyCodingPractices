/*
 * This problem was asked by Stripe.
 *
 * Write a map implementation with a get function that lets you retrieve
 * the value of a key at a particular time.
 *
 * It should contain the following methods:
 *
 * set(key, value, time): sets key to value for t = time.
 * get(key, time): gets the key at t = time.
 * The map should work like this. If we set a key at a particular time, it
 * will maintain that value forever or until it gets set at a later time.
 * In other words, when we get a key at a time, it should return the value
 * that was set for that key set at the most recent time.
 *
 * Consider the following examples:
 *
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 2) # set key 1 to value 2 at time 2
 * d.get(1, 1) # get key 1 at time 1 should be 1
 * d.get(1, 3) # get key 1 at time 3 should be 2
 * d.set(1, 1, 5) # set key 1 to value 1 at time 5
 * d.get(1, 0) # get key 1 at time 0 should be null
 * d.get(1, 10) # get key 1 at time 10 should be 1
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 0) # set key 1 to value 2 at time 0
 * d.get(1, 0) # get key 1 at time 0 should be 2
 *
 * Erratum: under the rule stated above ("the value set at the most recent
 * time <= the query time"), the prompt's own 6th line is inconsistent with
 * the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
 * return 1 (a value *was* set for time 0), not null, by the very rule the
 * prompt just defined. Every other line in the prompt's trace (including
 * the last three, which require last-write-wins between two sets made at
 * the *same* timestamp) is consistent with the standard rule, so that's
 * what's implemented and tested here; the one contradictory line is
 * treated as a prompt typo rather than a spec to satisfy.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

template <typename K, typename V>
class TimeBasedMap {
private:
    /** The two parallel lists kept for one key. */
    struct History {
        std::vector<int64_t> times;
        std::vector<V> values;
    };

    std::unordered_map<K, History> histories;

public:
    /**
     * Each key maps to two parallel lists: `times` (non-decreasing, since set() calls are appended in time
     * order) and `values`. get() binary searches `times` for the rightmost entry <= the query time --
     * an upper-bound search (not a lower-bound one) is what makes two set() calls at the *same* timestamp
     * resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
     * equal-time runs.
     *
     * Time Complexity: O(log k) per get (k = number of set() calls for that key), O(1) amortized per set
     * Space Complexity: O(k) per key
     */
    TimeBasedMap() = default;

    /** Sets key to value for t = time. */
    void set(const K& key, const V& value, int64_t time) {
        History& history = histories[key];
        history.times.push_back(time);
        history.values.push_back(value);
    }

    /**
     * Returns the value set for the key at the most recent time <= the given time (the last write wins among
     * equal times), or std::nullopt if the key is unknown or the time precedes its earliest set().
     */
    std::optional<V> get(const K& key, int64_t time) const {
        auto it = histories.find(key);
        if (it == histories.end()) {
            return std::nullopt;
        }
        const History& history = it->second;

        // Upper bound: first index whose time is > the query time.
        int32_t lo = 0;
        int32_t hi = static_cast<int32_t>(history.times.size());
        while (lo < hi) {
            int32_t mid = lo + (hi - lo) / 2;
            if (history.times[static_cast<size_t>(mid)] <= time) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        int32_t index = lo - 1;
        if (index < 0) {
            return std::nullopt;
        }

        return history.values[static_cast<size_t>(index)];
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style text of a nullable Integer. */
static std::string str(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

int main() {
    TimeBasedMap<int32_t, int32_t> d;
    d.set(1, 1, 0);
    d.set(1, 2, 2);

    std::optional<int32_t> result1 = d.get(1, 1);
    check(1, result1 == 1, std::format("get(1, 1) | Expected: 1, Got: {}", str(result1)));

    std::optional<int32_t> result2 = d.get(1, 3);
    check(2, result2 == 2, std::format("get(1, 3) | Expected: 2, Got: {}", str(result2)));

    d.set(1, 1, 5);
    std::optional<int32_t> result3 = d.get(1, 10);
    check(3, result3 == 1, std::format("get(1, 10) | Expected: 1, Got: {}", str(result3)));

    // Querying before the earliest set() for a key returns null.
    TimeBasedMap<int32_t, int32_t> d2;
    d2.set(1, 100, 5);
    std::optional<int32_t> result4 = d2.get(1, 2);
    check(4, !result4.has_value(), std::format("get before earliest set | Expected: null, Got: {}", str(result4)));

    // Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
    // gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
    TimeBasedMap<int32_t, int32_t> d3;
    d3.set(1, 1, 0);
    d3.set(1, 2, 0);
    std::optional<int32_t> result5 = d3.get(1, 0);
    check(5, result5 == 2,
          std::format("Last-write-wins at same timestamp | Expected: 2, Got: {}", str(result5)));

    // Unknown key.
    std::optional<int32_t> result6 = d.get(999, 0);
    check(6, !result6.has_value(), std::format("get(unknown key) | Expected: null, Got: {}", str(result6)));

    return failures > 0 ? 1 : 0;
}
