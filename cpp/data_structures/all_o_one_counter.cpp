/*
 * This problem was asked by Dropbox.
 *
 * Create a data structure that performs all the following operations in O(1)
 * time:
 *
 * plus: Add a key with value 1. If the key already exists, increment its value
 * by one.
 * minus: Decrement the value of a key. If the key's value is currently 1, remove
 * it.
 * getMax: Return a key with the highest value.
 * getMin: Return a key with the lowest value.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <variant>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

// String.valueOf(key) for the key types used below (numbers, strings, and a variant of those).
static std::string keyToString(const std::string& key) {
    return key;
}

static std::string keyToString(int32_t key) {
    return std::to_string(key);
}

template <typename... Ts>
static std::string keyToString(const std::variant<Ts...>& key) {
    return std::visit([](const auto& v) { return keyToString(v); }, key);
}

/**
 * A hash map from key to its entry, plus a doubly linked list of buckets kept in strictly increasing order of
 * count. Each bucket owns a circular doubly linked list of the keys that currently have that count. The lowest
 * bucket holds the minimum keys and the highest bucket the maximum ones, so getMax and getMin just read the end
 * buckets.
 *
 * plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
 * right after it if it does not exist. minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
 * unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
 * sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are expected
 * O(1)).
 *
 * A missing key reads as 0; minus on a missing key throws NoSuchElementException; getMax and getMin
 * return std::nullopt (Java: null) when the structure is empty.
 *
 * Memory: entries are owned by the hash map (stable heap nodes); buckets live in an arena of unique_ptrs and
 * unlinked buckets are recycled through a free list. The links between them are non-owning raw pointers.
 *
 * Time Complexity: O(1) per operation
 * Space Complexity: O(k) for k distinct keys
 */
template <typename K>
class AllOneCounter {
public:
    AllOneCounter() : low_(0), high_(0) {
        low_.next = &high_;
        high_.prev = &low_;
    }

    AllOneCounter(const AllOneCounter&) = delete;
    AllOneCounter& operator=(const AllOneCounter&) = delete;

    /** Adds the key with value 1, or increments its value by one if it already exists. */
    void plus(const K& key) {
        auto found = entries_.find(key);
        if (found == entries_.end()) {
            Entry* entry = entries_.emplace(key, std::make_unique<Entry>(key)).first->second.get();
            Bucket* bucket = low_.next;
            if (bucket->count != 1) {   // also true when that is the high sentinel (count 0)
                bucket = insertBucketAfter(&low_, 1);
            }
            attach(entry, bucket);
            return;
        }
        Entry* entry = found->second.get();
        Bucket* old = entry->bucket;
        Bucket* target = old->next;
        if (target->count != old->count + 1) {   // the high sentinel has count 0, so it never matches
            target = insertBucketAfter(old, old->count + 1);
        }
        detach(entry);
        attach(entry, target);
    }

    /** Decrements the value of the key, removing it if its value is currently 1. Throws if the key is absent. */
    void minus(const K& key) {
        auto found = entries_.find(key);
        if (found == entries_.end()) {
            throw NoSuchElementException(keyToString(key));
        }
        Entry* entry = found->second.get();
        Bucket* old = entry->bucket;
        if (old->count == 1) {
            detach(entry);
            entries_.erase(found);
            return;
        }
        Bucket* target = old->prev;
        if (target->count != old->count - 1) {   // the low sentinel has count 0, never equal to count - 1 >= 1
            target = insertBucketAfter(old->prev, old->count - 1);
        }
        detach(entry);
        attach(entry, target);
    }

    /** A key with the highest value, or std::nullopt if the structure is empty. */
    std::optional<K> getMax() const {
        const Bucket* bucket = high_.prev;
        return bucket == &low_ ? std::nullopt : std::optional<K>(bucket->head->key);
    }

    /** A key with the lowest value, or std::nullopt if the structure is empty. */
    std::optional<K> getMin() const {
        const Bucket* bucket = low_.next;
        return bucket == &high_ ? std::nullopt : std::optional<K>(bucket->head->key);
    }

    /** The key's value; a missing key reads as 0. */
    int32_t count(const K& key) const {
        auto found = entries_.find(key);
        return found == entries_.end() ? 0 : found->second->bucket->count;
    }

    /** Number of distinct keys. */
    int32_t size() const { return static_cast<int32_t>(entries_.size()); }

    /** For tests: true if no bucket exists (walks nothing, just looks at the sentinels). */
    bool hasNoBuckets() const { return low_.next == &high_; }

    /** For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket. */
    bool checkInvariants() const {
        std::size_t seen = 0;
        int32_t previous = 0;
        const Bucket* bucket = low_.next;
        while (bucket != &high_) {
            if (bucket->count <= previous || bucket->head == nullptr || bucket->next->prev != bucket) {
                return false;
            }
            const Entry* entry = bucket->head;
            while (true) {
                auto found = entries_.find(entry->key);
                if (entry->bucket != bucket || found == entries_.end() || found->second.get() != entry) {
                    return false;
                }
                ++seen;
                entry = entry->next;
                if (entry == bucket->head) {
                    break;
                }
            }
            previous = bucket->count;
            bucket = bucket->next;
        }
        return seen == entries_.size();
    }

private:
    struct Bucket;

    struct Entry {
        explicit Entry(const K& k) : key(k) {}
        const K key;
        Bucket* bucket = nullptr;
        Entry* prev = nullptr;
        Entry* next = nullptr;
    };

    struct Bucket {
        explicit Bucket(int32_t c) : count(c) {}
        int32_t count;
        Entry* head = nullptr;   // one entry of a circular list of the keys with this count
        Bucket* prev = nullptr;
        Bucket* next = nullptr;
    };

    // --- linked-list plumbing ---

    Bucket* newBucket(int32_t count) {
        if (!freeList_.empty()) {
            Bucket* recycled = freeList_.back();
            freeList_.pop_back();
            *recycled = Bucket(count);
            return recycled;
        }
        arena_.push_back(std::make_unique<Bucket>(count));
        return arena_.back().get();
    }

    Bucket* insertBucketAfter(Bucket* bucket, int32_t count) {
        Bucket* created = newBucket(count);
        created->prev = bucket;
        created->next = bucket->next;
        bucket->next->prev = created;
        bucket->next = created;
        return created;
    }

    static void attach(Entry* entry, Bucket* bucket) {
        entry->bucket = bucket;
        if (bucket->head == nullptr) {
            entry->prev = entry;
            entry->next = entry;
            bucket->head = entry;
        } else {
            Entry* tail = bucket->head->prev;
            entry->next = bucket->head;
            entry->prev = tail;
            tail->next = entry;
            bucket->head->prev = entry;
        }
    }

    void detach(Entry* entry) {
        Bucket* bucket = entry->bucket;
        if (entry->next == entry) {   // the only key: the bucket disappears
            bucket->head = nullptr;
            bucket->prev->next = bucket->next;
            bucket->next->prev = bucket->prev;
            freeList_.push_back(bucket);
        } else {
            entry->prev->next = entry->next;
            entry->next->prev = entry->prev;
            if (bucket->head == entry) {
                bucket->head = entry->next;
            }
        }
        entry->bucket = nullptr;
        entry->prev = nullptr;
        entry->next = nullptr;
    }

    std::unordered_map<K, std::unique_ptr<Entry>> entries_;
    std::vector<std::unique_ptr<Bucket>> arena_;
    std::vector<Bucket*> freeList_;
    Bucket low_;    // sentinels; real counts start at 1
    Bucket high_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool isOneOf(const std::optional<std::string>& value, const std::string& a, const std::string& b) {
    return value.has_value() && (*value == a || *value == b);
}

template <typename E, typename F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

/**
 * Deterministic generator with the exact algorithm of java.util.Random (48-bit LCG), so the seeded stream
 * is identical to the Java test's.
 */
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
        int64_t high = next(26);
        int64_t low = next(27);
        return static_cast<double>((high << 27) + low) * (1.0 / 9007199254740992.0);
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int main() {
    AllOneCounter<std::string> counter;
    bool ok = !counter.getMax() && !counter.getMin() && counter.size() == 0;
    check(1, ok, "an empty structure has no max or min");

    counter.plus("a");
    ok = counter.getMax() == "a" && counter.getMin() == "a" && counter.count("a") == 1;
    check(2, ok, "one key: it is both the max and the min with value 1");

    for (const char* key : {"a", "a", "b"}) {
        counter.plus(key);   // a=3, b=1
    }
    ok = counter.getMax() == "a" && counter.getMin() == "b" && counter.count("a") == 3;
    check(3, ok, "a=3, b=1: max a, min b");

    counter.minus("a");
    counter.minus("a");   // a=1, b=1
    ok = isOneOf(counter.getMax(), "a", "b") && isOneOf(counter.getMin(), "a", "b") && counter.count("a") == 1;
    check(4, ok, "both at 1: any key may be returned, and both are");

    counter.minus("a");   // a removed
    ok = counter.getMax() == "b" && counter.getMin() == "b" && counter.count("a") == 0 && counter.size() == 1;
    check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

    ok = throwsAs<NoSuchElementException>([&counter] { counter.minus("zzz"); });
    check(6, ok, "minus on a missing key throws NoSuchElementException");

    counter.minus("b");
    ok = !counter.getMax() && counter.size() == 0 && counter.checkInvariants() && counter.hasNoBuckets();
    check(7, ok, "removing the last key leaves no buckets behind");

    int testNumber = 7;
    const int32_t configs[][2] = {{3, 4000}, {12, 6000}, {200, 6000}};
    for (const auto& config : configs) {
        int32_t alphabetSize = config[0];
        int32_t steps = config[1];
        ++testNumber;
        JavaRandom rng(162 + alphabetSize);
        AllOneCounter<int32_t> subject;
        std::unordered_map<int32_t, int32_t> oracle;
        std::string bad;   // empty = no mismatch (Java: null)
        for (int32_t step = 0; step < steps; ++step) {
            int32_t key = rng.nextInt(alphabetSize);
            auto present = oracle.find(key);
            if (present != oracle.end() && present->second > 0 && rng.nextDouble() < 0.45) {
                subject.minus(key);
                int32_t remaining = oracle.at(key) - 1;
                if (remaining == 0) {
                    oracle.erase(key);
                } else {
                    oracle[key] = remaining;
                }
            } else {
                subject.plus(key);
                oracle[key] += 1;
            }
            std::optional<int32_t> highest;
            std::optional<int32_t> lowest;
            for (const auto& [unused, value] : oracle) {
                highest = highest ? std::max(*highest, value) : value;
                lowest = lowest ? std::min(*lowest, value) : value;
            }
            std::optional<int32_t> gotHigh = subject.getMax();
            std::optional<int32_t> gotLow = subject.getMin();
            bool mismatch = gotHigh.has_value() != highest.has_value() ||
                            (highest.has_value() && (oracle.at(*gotHigh) != *highest || oracle.at(*gotLow) != *lowest)) ||
                            subject.size() != static_cast<int32_t>(oracle.size()) ||
                            (step % 25 == 0 && !subject.checkInvariants());
            if (mismatch) {
                bad = "mismatch at step " + std::to_string(step);
                break;
            }
        }
        bool same = bad.empty();
        if (same) {
            for (const auto& [key, value] : oracle) {
                same = same && subject.count(key) == value;
            }
        }
        check(testNumber, same,
              std::format("{} seeded random plus/minus on {} keys: max and min values match a Map oracle after every "
                          "step, invariants hold | {}",
                          steps, alphabetSize, bad));
    }

    ++testNumber;
    using Key = std::variant<int32_t, std::string>;   // Java: AllOneCounter<Object> with Integer and String keys
    AllOneCounter<Key> big;
    int32_t n = 100'000;
    for (int32_t i = 0; i < n; ++i) {
        big.plus(Key(i));
    }
    for (int i = 0; i < 50; ++i) {
        big.plus(Key(std::string("hot")));
    }
    for (int32_t i = 0; i < n; ++i) {
        big.minus(Key(i));
    }
    const Key hot{std::string("hot")};
    ok = big.getMax() == hot && big.getMin() == hot && big.size() == 1 && big.count(hot) == 50 && big.checkInvariants();
    check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)");

    return failures > 0 ? 1 : 0;
}
