/*
 * This problem was asked by Google.
 *
 * Implement a key value store, where keys and values are integers, with the following methods:
 *
 * update(key, vl): updates the value at key to val, or sets it if doesn't exist
 * get(key): returns the value with key, or std::nullopt if no such value exists
 * maxKey(val): returns the largest key with value val, or std::nullopt if no key with that value exists
 * For example, if we ran the following calls:
 *
 * kv.update(1, 1)
 * kv.update(2, 1)
 * And then called kv.maxKey(1), it should return 2, since it's the largest key with value 1
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <queue>
#include <string>
#include <unordered_map>

/**
 * A hash map key -> value answers get in O(1). For maxKey we also keep, for every value, a max-heap of the keys
 * that have been given that value (a std::priority_queue, which is a max-heap by default; keys are not negated,
 * so INT64_MIN is safe).
 *
 * update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
 * the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
 * maxKey(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
 * duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
 * cost is amortised O(log n) per operation.
 *
 * Keys and values are int64_t (a superset of the int range); get and maxKey return std::nullopt for "no such
 * value".
 *
 * Time Complexity: get O(1); update and maxKey O(log n) amortised
 * Space Complexity: O(number of updates) because stale entries wait to be purged
 */
class IntegerKeyValueStore {
public:
    /** Updates the value at key to val, or sets it if it does not exist. */
    void update(int64_t key, int64_t val) {
        const auto current = values_.find(key);
        if (current != values_.end() && current->second == val) {
            return;
        }
        values_[key] = val;
        keysByValue_[val].push(key);
    }

    /** Returns the value stored at key, or std::nullopt if no such key exists (a stored 0 is a real value). */
    std::optional<int64_t> get(int64_t key) const {
        const auto it = values_.find(key);
        if (it == values_.end()) {
            return std::nullopt;
        }
        return it->second;
    }

    /** Returns the largest key with value val, or std::nullopt if no key holds that value. */
    std::optional<int64_t> maxKey(int64_t val) {
        const auto found = keysByValue_.find(val);
        if (found == keysByValue_.end()) {
            return std::nullopt;
        }
        std::priority_queue<int64_t>& heap = found->second;
        while (!heap.empty() && get(heap.top()) != std::optional<int64_t>(val)) {
            heap.pop();
        }
        if (heap.empty()) {
            keysByValue_.erase(found);
            return std::nullopt;
        }
        return heap.top();
    }

private:
    std::unordered_map<int64_t, int64_t> values_;
    std::unordered_map<int64_t, std::priority_queue<int64_t>> keysByValue_;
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

static bool is(const std::optional<int64_t>& actual, int64_t expected) {
    return actual.has_value() && *actual == expected;
}

/** Java's printing of a nullable Long: the number or "null". */
static std::string fmt(const std::optional<int64_t>& value) {
    return value ? std::to_string(*value) : "null";
}

int main() {
    IntegerKeyValueStore kv;
    kv.update(1, 1);
    kv.update(2, 1);
    check(1, is(kv.maxKey(1), 2),
          std::format("prompt example: keys 1 and 2 hold 1, so maxKey(1) is 2 | Got: {}", fmt(kv.maxKey(1))));

    check(2, is(kv.get(1), 1) && is(kv.get(2), 1) && !kv.get(3).has_value(),
          "get returns the value, or null for a missing key");

    check(3, !kv.maxKey(99).has_value() && !IntegerKeyValueStore().maxKey(0).has_value(),
          "maxKey of a value nobody holds is null");

    kv.update(2, 5);
    check(4, is(kv.maxKey(1), 1) && is(kv.maxKey(5), 2) && is(kv.get(2), 5),
          std::format("updating a key moves it to its new value (maxKey(1) falls back to 1) | Got: {}, {}",
                      fmt(kv.maxKey(1)), fmt(kv.maxKey(5))));

    kv.update(2, 1);
    kv.update(2, 1);
    check(5, is(kv.maxKey(1), 2) && !kv.maxKey(5).has_value(),
          "a key moving back to a value is found again, and repeating an update changes nothing");

    kv.update(-4, 1);
    kv.update(0, 1);
    check(6, is(kv.maxKey(1), 2) && is(kv.get(-4), 1), "negative keys and zero are fine; the largest key still wins");

    kv = IntegerKeyValueStore();
    kv.update(7, 0);
    check(7, is(kv.get(7), 0) && is(kv.maxKey(0), 7) && !kv.get(8).has_value(),
          "a stored value of 0 is a real value, not 'missing'");

    int testNumber = 7;
    const int64_t configs[3][3] = {{173, 6, 3}, {174, 40, 5}, {175, 500, 20}};
    for (const auto& config : configs) {
        const int64_t seed = config[0];
        const auto keyRange = static_cast<int32_t>(config[1]);
        const auto valueRange = static_cast<int32_t>(config[2]);
        ++testNumber;
        JavaRandom rng(seed);
        IntegerKeyValueStore subject;
        std::unordered_map<int64_t, int64_t> oracle;
        std::string bad;
        for (int step = 0; step < 5000; ++step) {
            const int64_t key = rng.nextInt(2 * keyRange + 1) - keyRange;
            const int64_t val = rng.nextInt(valueRange + 1);
            subject.update(key, val);
            oracle[key] = val;
            const int64_t query = rng.nextInt(valueRange + 2);
            std::optional<int64_t> expected;
            for (const auto& [k, v] : oracle) {
                if (v == query && (!expected || k > *expected)) {
                    expected = k;
                }
            }
            const std::optional<int64_t> got = subject.maxKey(query);
            if (got != expected || !is(subject.get(key), val) || subject.get(1'000'000'000LL).has_value()) {
                bad = std::format("mismatch at step {}", step);
                break;
            }
        }
        check(testNumber, bad.empty(),
              std::format("5000 seeded random updates and queries ({} keys, {} values) match a plain map scan | {}",
                          2 * keyRange + 1, valueRange + 1, bad));
    }

    ++testNumber;
    kv = IntegerKeyValueStore();
    const int32_t n = 100'000;
    for (int32_t k = 0; k < n; ++k) {
        kv.update(k, 1);
    }
    for (int32_t k = 0; k < n; ++k) {
        kv.update(k, 2);
    }
    check(testNumber, !kv.maxKey(1).has_value() && is(kv.maxKey(2), n - 1),
          std::format("{} keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right",
                      n));

    // Extra Java case: extreme long keys and values (no negation trick, so INT64_MIN works).
    ++testNumber;
    kv = IntegerKeyValueStore();
    kv.update(INT64_MIN, INT64_MAX);
    kv.update(INT64_MAX, INT64_MAX);
    kv.update(0, INT64_MIN);
    bool ok = is(kv.maxKey(INT64_MAX), INT64_MAX) && is(kv.maxKey(INT64_MIN), 0);
    kv.update(INT64_MAX, 0);
    ok = ok && is(kv.maxKey(INT64_MAX), INT64_MIN) && is(kv.maxKey(0), INT64_MAX);
    check(testNumber, ok, "extreme keys and values (Long.MIN_VALUE / Long.MAX_VALUE) are handled");

    return failures > 0 ? 1 : 0;
}
