/*
 * This problem was asked by Google.
 *
 * Implement an LFU (Least Frequently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * frequently used item. If there is a tie, then the least recently used
 * key should be removed.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <list>
#include <optional>
#include <string>
#include <unordered_map>

/**
 * Insertion-ordered set with O(1) add / remove / pop-oldest: the C++ stand-in for java.util.LinkedHashSet
 * (re-adding a present key does not change its position).
 */
template <typename K>
class LinkedSet {
public:
    void add(const K& key) {
        if (index_.find(key) != index_.end()) {
            return;
        }
        order_.push_back(key);
        index_.emplace(key, std::prev(order_.end()));
    }

    void remove(const K& key) {
        auto it = index_.find(key);
        if (it == index_.end()) {
            return;
        }
        order_.erase(it->second);
        index_.erase(it);
    }

    /** Removes and returns the oldest key; the set must not be empty. */
    K popFront() {
        K key = order_.front();
        order_.pop_front();
        index_.erase(key);
        return key;
    }

    bool empty() const { return order_.empty(); }

private:
    std::list<K> order_;
    std::unordered_map<K, typename std::list<K>::iterator> index_;
};

template <typename K, typename V>
class LfuCache {
public:
    /**
     * Four structures work together to keep every operation O(1):
     *  - values: key -> value
     *  - freq: key -> its current use count
     *  - buckets: freq -> the keys currently at that frequency, in least-to-most-recently-used order
     *    (insertion order of the LinkedSet doubles as recency order within a bucket, giving the LRU tie-break
     *    for free)
     *  - minFreq: the smallest frequency that currently has any keys, so eviction never has to scan for
     *    the minimum
     * Bumping a key's frequency means: remove it from buckets[oldFreq] (and if that empties the bucket that
     * happened to be minFreq, advance minFreq by 1), then insert it at the end of buckets[oldFreq + 1].
     * Eviction just removes the front (oldest) entry of buckets[minFreq].
     *
     * Time Complexity: O(1) for both get and set
     * Space Complexity: O(n)
     */
    explicit LfuCache(int32_t n) : capacity_(n) {}

    /** Returns the value for the key (counting as a use), or std::nullopt if there is no such key. */
    std::optional<V> get(const K& key) {
        auto it = values_.find(key);
        if (it == values_.end()) {
            return std::nullopt;
        }
        bump(key);
        return it->second;
    }

    /**
     * Sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
     * frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
     * nothing.
     */
    void set(const K& key, const V& value) {
        if (capacity_ <= 0) {
            return;
        }

        auto it = values_.find(key);
        if (it != values_.end()) {
            it->second = value;
            bump(key);
            return;
        }

        if (values_.size() >= static_cast<size_t>(capacity_)) {
            K evictKey = bucket(minFreq_).popFront();
            values_.erase(evictKey);
            freq_.erase(evictKey);
        }

        values_.insert_or_assign(key, value);
        freq_.insert_or_assign(key, 1);
        bucket(1).add(key);
        minFreq_ = 1;
    }

private:
    LinkedSet<K>& bucket(int32_t frequency) { return buckets_[frequency]; }

    void bump(const K& key) {
        int32_t oldFreq = freq_.at(key);
        LinkedSet<K>& old = bucket(oldFreq);
        old.remove(key);
        if (old.empty() && minFreq_ == oldFreq) {
            ++minFreq_;
        }

        int32_t newFreq = oldFreq + 1;
        freq_.insert_or_assign(key, newFreq);
        bucket(newFreq).add(key);
    }

    int32_t capacity_;
    std::unordered_map<K, V> values_;
    std::unordered_map<K, int32_t> freq_;
    std::unordered_map<int32_t, LinkedSet<K>> buckets_;
    int32_t minFreq_ = 0;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java string concatenation of a nullable value: the value, or "null". */
static std::string show(const std::optional<std::string>& value) {
    return value ? *value : "null";
}

int main() {
    LfuCache<int32_t, std::string> cache(2);
    cache.set(1, "a");
    cache.set(2, "b");
    std::optional<std::string> result1 = cache.get(1);   // freq(1) -> 2
    check(1, result1 == std::string("a"), std::format("get(1) | Expected: a, Got: {}", show(result1)));

    // 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
    cache.set(3, "c");
    std::optional<std::string> result2 = cache.get(2);
    check(2, !result2.has_value(), std::format("get(2) after LFU eviction | Expected: null, Got: {}", show(result2)));

    std::optional<std::string> result3 = cache.get(1);
    std::optional<std::string> result4 = cache.get(3);
    check(3, result3 == std::string("a"), std::format("get(1) survives | Expected: a, Got: {}", show(result3)));
    check(4, result4 == std::string("c"), std::format("get(3) survives | Expected: c, Got: {}", show(result4)));

    // Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
    // freq-1 (and thus LRU-among-ties) entry.
    LfuCache<std::string, int32_t> tieCache(2);
    tieCache.set("a", 1);
    tieCache.set("b", 2);
    tieCache.get("a");          // freq(a)=2, freq(b)=1
    tieCache.set("d", 4);       // evicts 'b' (b is the only freq-1 entry here)
    bool evictedB = !tieCache.get("b").has_value();
    bool keptA = tieCache.get("a") == 1;
    bool keptD = tieCache.get("d") == 4;
    check(5, evictedB && keptA && keptD, "Frequency-based eviction | b evicted, a and d retained");

    // Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
    // empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
    // LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
    // against.
    LfuCache<std::string, int32_t> tie2(2);
    tie2.set("a", 1);
    tie2.set("b", 2);
    tie2.get("a");       // a: freq 2
    tie2.get("b");       // b: freq 2 -- bucket[2] order is [a, b]
    tie2.set("c", 3);    // cap full -> evict from minFreq=2 -> a (front of bucket[2])
    bool evictedA = !tie2.get("a").has_value();
    bool keptB2 = tie2.get("b") == 2;
    bool keptC = tie2.get("c") == 3;
    check(6, evictedA && keptB2 && keptC,
          "Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained");

    // Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
    // three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
    // insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
    // tie), not original insertion order (which would have evicted a).
    LfuCache<std::string, int32_t> tie3(3);
    tie3.set("a", 1);
    tie3.set("b", 2);
    tie3.set("x", 3);
    tie3.get("a");
    tie3.get("b");
    tie3.get("x");       // all three now at freq 2, bucket[2] order: a, b, x
    tie3.get("a");       // a -> freq 3; bucket[2] order is now: b, x
    tie3.set("d", 4);    // cap full -> evict from minFreq=2 -> b (LRU of the tie)
    evictedB = !tie3.get("b").has_value();
    bool keptX = tie3.get("x") == 3;
    bool keptA3 = tie3.get("a") == 1;
    keptD = tie3.get("d") == 4;
    check(7, evictedB && keptX && keptA3 && keptD,
          "LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained");

    // Missing key.
    std::optional<std::string> missing = cache.get(99);
    check(8, !missing.has_value(), std::format("get(missing) | Expected: null, Got: {}", show(missing)));

    return failures > 0 ? 1 : 0;
}
