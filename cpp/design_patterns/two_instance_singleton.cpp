/*
 * This problem was asked by Microsoft.
 *
 * Implement the singleton pattern with a twist. First, instead of storing
 * one instance, store two instances. And in every even call of
 * getInstance(), return the first instance and in every odd call of
 * getInstance(), return the second instance
 */

#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <unordered_set>
#include <vector>

/**
 * Holds at most two instances for the whole class and alternates between them on every getInstance() call.
 *
 * Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
 * the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
 *
 * Instances are created lazily, only when their slot is first needed. The class lock makes the call counter and
 * creation thread-safe, so exactly two instances ever exist even under concurrent callers.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
class TwoInstanceSingleton {
public:
    TwoInstanceSingleton(const TwoInstanceSingleton&) = delete;
    TwoInstanceSingleton& operator=(const TwoInstanceSingleton&) = delete;

    /** Which of the two slots (0 = first, 1 = second) this instance occupies. */
    int slot() const {
        return slot_;
    }

    static TwoInstanceSingleton& getInstance() {
        std::lock_guard<std::mutex> lock(mutex_);
        int slot = static_cast<int>(calls_ % 2);
        calls_++;
        std::unique_ptr<TwoInstanceSingleton>& entry = instances_[static_cast<size_t>(slot)];
        if (!entry) {
            // make_unique cannot reach the private constructor, so the owning pointer is built directly.
            entry.reset(new TwoInstanceSingleton(slot));
        }
        return *entry;
    }

    /** Test helper: forget all instances and the call counter. */
    static void reset() {
        std::lock_guard<std::mutex> lock(mutex_);
        instances_[0].reset();
        instances_[1].reset();
        calls_ = 0;
    }

    /** Test helper (Java's test reads the private array directly): has this slot's instance been created yet? */
    static bool created(int slot) {
        std::lock_guard<std::mutex> lock(mutex_);
        return instances_[static_cast<size_t>(slot)] != nullptr;
    }

private:
    // Use getInstance(); the private constructor keeps callers from bypassing the pattern.
    explicit TwoInstanceSingleton(int slot) : slot_(slot) {}

    // Defined after the class: an in-class initialiser would instantiate unique_ptr<TwoInstanceSingleton> (and its
    // deleter's sizeof) while the class is still incomplete.
    static std::array<std::unique_ptr<TwoInstanceSingleton>, 2> instances_;
    static int64_t calls_;
    static std::mutex mutex_;

    int slot_;
};

inline std::array<std::unique_ptr<TwoInstanceSingleton>, 2> TwoInstanceSingleton::instances_{};
inline int64_t TwoInstanceSingleton::calls_ = 0;
inline std::mutex TwoInstanceSingleton::mutex_;

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    // One class, five consecutive calls (the alternation is global state, so a fresh object per case would
    // hide a broken implementation).
    TwoInstanceSingleton::reset();
    std::vector<TwoInstanceSingleton*> got;
    for (int i = 0; i < 5; i++) {
        got.push_back(&TwoInstanceSingleton::getInstance());
    }

    std::vector<int> slots;
    for (const TwoInstanceSingleton* instance : got) {
        slots.push_back(instance->slot());
    }
    check(1, slots == std::vector<int>{0, 1, 0, 1, 0},
          "five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: " + fmt(slots));

    bool samePattern = got[0] == got[2] && got[2] == got[4] && got[1] == got[3];
    check(2, samePattern, "even calls share one object, odd calls the other");

    check(3, got[0] != got[1], "the two instances are distinct objects");

    TwoInstanceSingleton::reset();
    std::unordered_set<const TwoInstanceSingleton*> unique;   // identity set (pointer keys)
    for (int i = 0; i < 20; i++) {
        unique.insert(&TwoInstanceSingleton::getInstance());
    }
    check(4, unique.size() == 2, std::format("only two instances ever exist over 20 calls | Expected: 2, Got: {}", unique.size()));

    TwoInstanceSingleton::reset();
    TwoInstanceSingleton::getInstance();
    bool lazy = TwoInstanceSingleton::created(0) && !TwoInstanceSingleton::created(1);
    check(5, lazy, "second instance not created until needed");

    // 10 threads x 10 calls = 100 calls. Whatever the interleaving, the lock makes the counter alternate
    // globally: each slot is returned exactly 50 times and only two objects are ever created.
    TwoInstanceSingleton::reset();
    std::vector<const TwoInstanceSingleton*> results;
    std::mutex resultsMutex;   // Collections.synchronizedList equivalent
    std::vector<std::thread> threads;
    for (int t = 0; t < 10; t++) {
        threads.emplace_back([&results, &resultsMutex] {
            for (int i = 0; i < 10; i++) {
                const TwoInstanceSingleton* instance = &TwoInstanceSingleton::getInstance();
                std::lock_guard<std::mutex> lock(resultsMutex);
                results.push_back(instance);
            }
        });
    }
    for (std::thread& thread : threads) {
        thread.join();
    }
    std::array<int, 2> perSlot = {0, 0};
    std::unordered_set<const TwoInstanceSingleton*> distinct;
    for (const TwoInstanceSingleton* instance : results) {
        perSlot[static_cast<size_t>(instance->slot())]++;
        distinct.insert(instance);
    }
    bool ok = perSlot[0] == 50 && perSlot[1] == 50 && distinct.size() == 2;
    check(6, ok, std::format("thread-safe: 100 concurrent calls | Expected: {{0: 50, 1: 50}}, Got: {{0: {}, 1: {}}}",
                             perSlot[0], perSlot[1]));

    return failures > 0 ? 1 : 0;
}
