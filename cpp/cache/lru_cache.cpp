/*
 * This problem was asked by Google.
 *
 * Implement an LRU (Least Recently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * recently used item.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <list>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>

template <typename K, typename V>
class LruCache {
public:
    /**
     * Backed by a std::list (kept in least-to-most-recently-used order, like a Java LinkedHashMap's insertion
     * order) plus a hash index of list iterators, which gives O(1) move-to-end (splice) and O(1) removal of the
     * front entry -- exactly what is needed to track recency.
     *
     * get(key): O(1) -- move the accessed key to the "most recent" end.
     * set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
     * over capacity.
     *
     * Time Complexity: O(1) for both get and set
     * Space Complexity: O(n)
     */
    explicit LruCache(int32_t n) : capacity_(n) {}

    /** Returns the value for the key (marking it most recently used), or std::nullopt if there is no such key. */
    std::optional<V> get(const K& key) {
        auto it = index_.find(key);
        if (it == index_.end()) {
            return std::nullopt;
        }
        entries_.splice(entries_.end(), entries_, it->second);
        return it->second->second;
    }

    /** Sets key to value (marking it most recently used), evicting the least recently used entry if over capacity. */
    void set(const K& key, const V& value) {
        auto it = index_.find(key);
        if (it != index_.end()) {
            entries_.erase(it->second);
            index_.erase(it);
        }
        entries_.emplace_back(key, value);
        index_.emplace(key, std::prev(entries_.end()));
        if (static_cast<int64_t>(entries_.size()) > capacity_) {
            index_.erase(entries_.front().first);
            entries_.pop_front();
        }
    }

private:
    int32_t capacity_;
    std::list<std::pair<K, V>> entries_;
    std::unordered_map<K, typename std::list<std::pair<K, V>>::iterator> index_;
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
    LruCache<int32_t, std::string> cache(2);
    cache.set(1, "a");
    cache.set(2, "b");
    std::optional<std::string> result = cache.get(1);
    check(1, result == std::string("a"), std::format("get(1) | Expected: a, Got: {}", show(result)));

    // Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
    cache.set(3, "c");
    result = cache.get(2);
    check(2, !result.has_value(), std::format("get(2) after eviction | Expected: null, Got: {}", show(result)));

    result = cache.get(1);
    check(3, result == std::string("a"), std::format("get(1) survives | Expected: a, Got: {}", show(result)));

    result = cache.get(3);
    check(4, result == std::string("c"), std::format("get(3) | Expected: c, Got: {}", show(result)));

    // Missing key.
    result = cache.get(99);
    check(5, !result.has_value(), std::format("get(missing) | Expected: null, Got: {}", show(result)));

    // Overwriting an existing key updates its value and refreshes recency.
    LruCache<std::string, int32_t> cache2(2);
    cache2.set("x", 1);
    cache2.set("y", 2);
    cache2.set("x", 100);   // 'x' now most recent
    cache2.set("z", 3);     // evicts 'y', not 'x'
    bool yGone = !cache2.get("y").has_value();
    bool xKept = cache2.get("x") == 100;
    bool zKept = cache2.get("z") == 3;
    check(6, yGone && xKept && zKept, "Overwrite refreshes recency");

    return failures > 0 ? 1 : 0;
}
