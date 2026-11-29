/*
 * This problem was asked by Twitter.
 *
 * You are given an array of length 24, where each element represents the
 * number of new subscribers during the corresponding hour. Implement a data
 * structure that efficiently supports the following:
 *
 * update(hour: int, value: int): Increment the element at index hour by
 * value.
 * query(start: int, end: int): Retrieve the number of subscribers that have
 * signed up between start and end (inclusive).
 *
 * You can assume that all values get cleared at the end of the day, and
 * that you will not be asked for start and end values that wrap around
 * midnight
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
 * is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
 * range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
 * tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
 *
 * Counts are int64_t; arithmetic uses __builtin_*_overflow, so an overflow throws std::overflow_error (the Java
 * ArithmeticException) instead of silently wrapping (the Python integers are unbounded).
 *
 * Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
 * Space Complexity: O(n)
 */
class HourlySubscribers {
public:
    static constexpr int32_t HOURS = 24;

    HourlySubscribers() : HourlySubscribers(HOURS) {}

    explicit HourlySubscribers(int32_t hours) : size_(hours), tree_(static_cast<std::size_t>(hours) + 1, 0) {}

    /** Adds `value` to the given hour (0..23). */
    void update(int32_t hour, int64_t value) {
        checkHour(hour);
        int32_t index = hour + 1;
        while (index <= size_) {
            int64_t& slot = tree_[static_cast<std::size_t>(index)];
            slot = addExact(slot, value);
            index += lowBit(index);
        }
    }

    /** Total subscribers for hours start..end inclusive. */
    int64_t query(int32_t start, int32_t end) const {
        checkHour(start);
        checkHour(end);
        if (start > end) {
            throw std::invalid_argument("start must not be after end (no wrapping past midnight)");
        }
        int64_t result = 0;
        if (__builtin_sub_overflow(prefix(end + 1), prefix(start), &result)) {
            throw std::overflow_error("long overflow");
        }
        return result;
    }

    /** Resets every hour to 0 (the end-of-day reset). */
    void clear() { tree_.assign(static_cast<std::size_t>(size_) + 1, 0); }

private:
    int32_t size_;
    std::vector<int64_t> tree_;     // 1-based; slot 0 unused

    static int32_t lowBit(int32_t index) { return index & -index; }

    static int64_t addExact(int64_t a, int64_t b) {
        int64_t result = 0;
        if (__builtin_add_overflow(a, b, &result)) {
            throw std::overflow_error("long overflow");
        }
        return result;
    }

    /** Sum of the first `count` hours. */
    int64_t prefix(int32_t count) const {
        int64_t total = 0;
        while (count > 0) {
            total = addExact(total, tree_[static_cast<std::size_t>(count)]);
            count -= lowBit(count);
        }
        return total;
    }

    void checkHour(int32_t hour) const {
        if (hour < 0 || hour >= size_) {
            throw std::invalid_argument(std::format("hour must be between 0 and {}", size_ - 1));
        }
    }
};

// --- Test Suite ---

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString() for strings: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += items[i];
    }
    return out + "]";
}

int main() {
    HourlySubscribers subs;
    subs.update(3, 5);
    subs.update(4, 2);
    subs.update(3, 1);
    bool ok = subs.query(3, 3) == 6 && subs.query(3, 4) == 8 && subs.query(0, 23) == 8 && subs.query(5, 10) == 0;
    check(1, ok,
          std::format("updates accumulate and ranges are inclusive | Got: {}, {}, {}", subs.query(3, 3),
                      subs.query(3, 4), subs.query(0, 23)));

    subs.update(0, 1);
    subs.update(23, 4);
    ok = subs.query(0, 0) == 1 && subs.query(23, 23) == 4 && subs.query(0, 23) == 13;
    check(2, ok,
          std::format("the first and last hours work | Got: {}, {}, {}", subs.query(0, 0), subs.query(23, 23),
                      subs.query(0, 23)));

    subs.update(3, -2);
    check(3, subs.query(3, 3) == 4, std::format("negative updates (corrections) | Expected: 4, Got: {}", subs.query(3, 3)));

    subs.clear();
    check(4, subs.query(0, 23) == 0, "clear() resets the whole day");

    std::vector<std::string> errors;
    const std::vector<std::string> names = {"hour 24", "hour -1", "query with start > end", "query past 23"};
    const std::vector<std::function<void()>> calls = {
        [&] { subs.update(24, 1); },
        [&] { subs.update(-1, 1); },
        [&] { static_cast<void>(subs.query(5, 2)); },
        [&] { static_cast<void>(subs.query(0, 24)); },
    };
    for (std::size_t i = 0; i < calls.size(); ++i) {
        try {
            calls[i]();
            errors.push_back(names[i]);
        } catch (const std::invalid_argument&) {
            // rejected, as required
        }
    }
    check(5, errors.empty(),
          std::format("invalid hours and ranges throw IllegalArgumentException | Not rejected: {}", fmt(errors)));

    JavaRandom rng(62);
    HourlySubscribers random;
    std::vector<int64_t> reference(24, 0);
    std::vector<std::string> bad;
    for (int i = 0; i < 3000; ++i) {
        if (rng.nextDouble() < 0.5) {
            int32_t hour = rng.nextInt(24);
            int32_t value = rng.nextInt(26) - 5;
            random.update(hour, value);
            reference[static_cast<std::size_t>(hour)] += value;
        } else {
            int32_t start = rng.nextInt(24);
            int32_t end = start + rng.nextInt(24 - start);
            int64_t expected = 0;
            for (int32_t h = start; h <= end; ++h) {
                expected += reference[static_cast<std::size_t>(h)];
            }
            if (random.query(start, end) != expected) {
                bad.push_back(std::format("({}, {})", start, end));
            }
        }
    }
    check(6, bad.empty(), std::format("3000 seeded random operations match a plain array | Bad: {}", fmt(bad)));

    HourlySubscribers wide(1000);
    int64_t expectedRange = 0;
    int64_t expectedAll = 0;
    for (int32_t i = 0; i < 1000; ++i) {
        wide.update(i, i);
        expectedAll += i;
        if (i >= 10 && i <= 19) {
            expectedRange += i;
        }
    }
    check(7, wide.query(10, 19) == expectedRange && wide.query(0, 999) == expectedAll,
          "the same structure scales to 1000 buckets");

    // Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
    HourlySubscribers huge;
    huge.update(5, 4'000'000'000LL);
    huge.update(5, 4'000'000'000LL);
    bool sumOk = huge.query(5, 5) == 8'000'000'000LL;
    bool overflowThrown = false;
    try {
        huge.update(5, INT64_MAX);
    } catch (const std::overflow_error&) {
        overflowThrown = true;
    }
    check(8, sumOk && overflowThrown,
          "counts beyond the int range work; a long overflow throws ArithmeticException instead of wrapping");

    return failures > 0 ? 1 : 0;
}
