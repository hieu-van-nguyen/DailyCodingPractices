/*
 * This problem was asked by Twitter.
 *
 * You run an e-commerce website and want to record the last N order ids in a
 * log. Implement a data structure to accomplish this, with the following API:
 *
 * record(orderId): adds the orderId to the log
 * getLast(i): gets the ith last element from the log. i is guaranteed to be
 * smaller than or equal to N.
 *
 * You should be as efficient with time and space as possible.
 *
 * Design note: getLast uses 1-based indexing, matching "the 1st last / most
 * recent element" as i=1, up through i=N for the oldest element still
 * retained in the last-N window.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

template <typename T>
class OrderLog {
public:
    /**
     * Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
     * overwritten in place. A capacity of zero or less throws std::invalid_argument.
     *
     * Time Complexity: O(1) for both record and getLast
     * Space Complexity: O(N)
     */
    explicit OrderLog(int32_t capacity) : capacity_(capacity) {
        if (capacity <= 0) {
            throw std::invalid_argument("capacity must be positive");
        }
        buffer_.resize(static_cast<size_t>(capacity));
    }

    /** Adds the order id to the log, overwriting the oldest one once N have been recorded. */
    void record(const T& orderId) {
        auto idx = static_cast<size_t>(totalRecorded_ % capacity_);
        buffer_[idx] = orderId;
        ++totalRecorded_;
    }

    /**
     * Returns the ith last order id (1 = most recent). Throws std::out_of_range unless
     * 1 <= i <= min(recorded so far, N).
     */
    T getLast(int32_t i) const {
        int64_t available = std::min<int64_t>(totalRecorded_, capacity_);
        if (i < 1 || i > available) {
            throw std::out_of_range("i must be between 1 and " + std::to_string(available) + ", got " +
                                    std::to_string(i));
        }

        auto idx = static_cast<size_t>((totalRecorded_ - i) % capacity_);
        return *buffer_[idx];
    }

private:
    int64_t capacity_;
    std::vector<std::optional<T>> buffer_;
    int64_t totalRecorded_ = 0;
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
    // Test 1: basic most-recent lookup (i=1).
    OrderLog<int32_t> log(3);
    for (int32_t orderId : {10, 20, 30, 40, 50}) {
        log.record(orderId);
    }
    check(1, log.getLast(1) == 50, "most recent lookup (i=1)");

    // Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
    // 10 and 20).
    check(2, log.getLast(3) == 30, "i=N returns the oldest retained order");

    // Test 3: middle index.
    check(3, log.getLast(2) == 40, "middle index");

    // Test 4: log with fewer records than capacity.
    OrderLog<int32_t> smallLog(5);
    smallLog.record(1);
    smallLog.record(2);
    check(4, smallLog.getLast(1) == 2 && smallLog.getLast(2) == 1, "log with fewer records than capacity");

    // Test 5: out-of-range i raises.
    bool raised = false;
    try {
        smallLog.getLast(3);
    } catch (const std::out_of_range&) {
        raised = true;
    }
    check(5, raised, "out-of-range i raises IndexOutOfBoundsException");

    // Test 6: i=0 raises.
    raised = false;
    try {
        log.getLast(0);
    } catch (const std::out_of_range&) {
        raised = true;
    }
    check(6, raised, "i=0 raises IndexOutOfBoundsException");

    return failures > 0 ? 1 : 0;
}
