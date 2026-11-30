/*
 * This problem was asked by Google.
 *
 * Implement a PrefixMapSum class with the following methods:
 *
 * - insert(String key, long value): Set a given key's value in the map. If
 *   the key already exists, overwrite the value.
 * - sum(String prefix): Return the sum of all values of keys that begin with
 *   a given prefix.
 *
 * For example, you should be able to run the following code:
 *
 * mapsum.insert("columnar", 3);
 * assert mapsum.sum("col") == 3;
 *
 * mapsum.insert("column", 2);
 * assert mapsum.sum("col") == 5;
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <map>
#include <stdexcept>
#include <string>
#include <unordered_map>

namespace {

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

/** Equivalent of Java's ArithmeticException for the *Exact helpers. */
struct ArithmeticException : std::overflow_error {
    using std::overflow_error::overflow_error;
};

int64_t subtractExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_sub_overflow(a, b, &r)) {
        throw ArithmeticException("long overflow");
    }
    return r;
}

int64_t addExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_add_overflow(a, b, &r)) {
        throw ArithmeticException("long overflow");
    }
    return r;
}

}  // namespace

/**
 * A trie in which every node stores the running total of the values of all keys passing through it, so
 * sum(prefix) is a walk down the prefix followed by one read. Overwriting a key adds only the difference
 * between the new and old value to each node on its path, and a separate map remembers the current value of every
 * key. Keys are compared by bytes (the Java version compares UTF-16 chars; the tests are ASCII). Values and totals
 * are int64_t; an update that would overflow a total throws ArithmeticException and leaves the map unchanged.
 *
 * insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
 */
class PrefixMapSum {
public:
    void insert(const std::string& key, int64_t value) {
        const auto existing = values_.find(key);
        const int64_t delta = subtractExact(value, existing == values_.end() ? 0 : existing->second);

        // First pass: make sure no total on the path would overflow, before changing anything.
        addExact(root_->total, delta);
        const Node* probe = root_;
        for (size_t i = 0; i < key.size() && probe != nullptr; i++) {
            const auto it = probe->children.find(key[i]);
            probe = it == probe->children.end() ? nullptr : it->second;
            if (probe != nullptr) {
                addExact(probe->total, delta);
            }
        }

        values_[key] = value;
        Node* node = root_;
        node->total += delta;
        for (const char c : key) {
            auto it = node->children.find(c);
            if (it == node->children.end()) {
                arena_.emplace_back();
                it = node->children.emplace(c, &arena_.back()).first;
            }
            node = it->second;
            node->total += delta;
        }
    }

    /** Sum of the values of every key starting with prefix (0 if none; "" means all keys). */
    int64_t sum(const std::string& prefix) const {
        const Node* node = root_;
        for (const char c : prefix) {
            const auto it = node->children.find(c);
            if (it == node->children.end()) {
                return 0;
            }
            node = it->second;
        }
        return node->total;
    }

    PrefixMapSum() {
        arena_.emplace_back();
        root_ = &arena_.back();
    }

    PrefixMapSum(const PrefixMapSum&) = delete;
    PrefixMapSum& operator=(const PrefixMapSum&) = delete;

private:
    struct Node {
        std::unordered_map<char, Node*> children;
        int64_t total = 0;
    };

    std::deque<Node> arena_;
    Node* root_ = nullptr;
    std::unordered_map<std::string, int64_t> values_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string randomWord(JavaRandom& rng, int length) {
    std::string word;
    for (int i = 0; i < length; i++) {
        word += "abc"[rng.nextInt(3)];
    }
    return word;
}

int main() {
    PrefixMapSum mapsum;
    mapsum.insert("columnar", 3);
    bool ok = mapsum.sum("col") == 3;
    mapsum.insert("column", 2);
    ok = ok && mapsum.sum("col") == 5;
    check(1, ok, "prompt example: 3, then 5");

    mapsum.insert("columnar", 10);
    ok = mapsum.sum("col") == 12 && mapsum.sum("columnar") == 10;
    check(2, ok, std::format("overwriting a key replaces its value rather than adding | Got: {}", mapsum.sum("col")));

    ok = mapsum.sum("x") == 0 && mapsum.sum("columnarx") == 0;
    check(3, ok, "unknown prefixes sum to 0");

    check(4, mapsum.sum("") == 12, std::format("the empty prefix covers every key | Got: {}", mapsum.sum("")));

    PrefixMapSum fresh;
    fresh.insert("a", 5);
    fresh.insert("ab", -2);
    fresh.insert("abc", 4);
    ok = fresh.sum("a") == 7 && fresh.sum("ab") == 2 && fresh.sum("abc") == 4;
    check(5, ok,
          std::format("nested keys and negative values | Got: {}, {}, {}", fresh.sum("a"), fresh.sum("ab"),
                      fresh.sum("abc")));

    fresh.insert("a", 0);
    ok = fresh.sum("a") == 2 && fresh.sum("") == 2;
    check(6, ok, std::format("overwriting with 0 removes the contribution | Got: {}", fresh.sum("a")));

    JavaRandom rng(52);
    PrefixMapSum random;
    std::map<std::string, int64_t> reference;
    int bad = 0;
    for (int round = 0; round < 2000; round++) {
        if (rng.nextDouble() < 0.6) {
            const std::string key = randomWord(rng, 1 + rng.nextInt(4));
            const int64_t value = rng.nextInt(15) - 5;
            random.insert(key, value);
            reference[key] = value;
        } else {
            const std::string prefix = randomWord(rng, rng.nextInt(4));
            int64_t expected = 0;
            for (const auto& [key, value] : reference) {
                if (key.starts_with(prefix)) {
                    expected += value;
                }
            }
            if (random.sum(prefix) != expected) {
                bad++;
            }
        }
    }
    check(7, bad == 0, std::format("2000 seeded random operations match a plain map scan | Bad: {}", bad));

    // Extra (Java): an update that would overflow a long total is rejected and changes nothing.
    PrefixMapSum huge;
    huge.insert("k", std::numeric_limits<int64_t>::max());
    bool overflowed = false;
    try {
        huge.insert("kk", 1);
    } catch (const ArithmeticException&) {
        overflowed = true;
    }
    check(8, overflowed && huge.sum("") == std::numeric_limits<int64_t>::max() && huge.sum("kk") == 0,
          "a long overflow throws ArithmeticException and leaves the map unchanged");

    return failures > 0 ? 1 : 0;
}
