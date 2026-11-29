/*
 * This problem was asked by Google.
 *
 * A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
 *
 * push(x): add a new item x to the left end of the list
 * pop(): remove and return the item on the left end of the list
 * pull(): remove the item on the right end of the list.
 * Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Thrown when pop/pull is called on an empty quack (java.util.NoSuchElementException). */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Read as a list from left to right, the quack is: left stack (top = left end), then right stack
 * (bottom -> top = left -> right). push and pop work on the left stack, pull on the right stack, so each is O(1)
 * while its stack has items. When one side runs dry, the third (helper) stack lets us rebalance using only stack
 * moves (pop one, push onto another) and a few integer counters (O(1) extra memory): all the items are on the
 * other stack, and we deal the half of them nearest the empty end across to the empty stack, lifting the other
 * half out of the way onto the helper and back. After that both sides hold about half, so at least n/2 cheap
 * operations must happen before the next rebalance of that size: the O(n) rebalance is paid for by those
 * operations, giving O(1) amortised cost (potential = | left size - right size |). The helper is empty between
 * operations.
 *
 * pull returns the removed item too (the prompt only says to remove it). pop or pull on an empty quack throws
 * NoSuchElementException (the Python IndexError). Items may be "null" (use T = std::optional<...>; the stacks are
 * std::vectors used only at their end).
 *
 * Time Complexity: O(1) amortised for push, pop and pull
 * Space Complexity: O(n) for the items, O(1) beyond the three stacks
 */
template <typename T>
class Quack {
public:
    /** Adds a new item to the left end of the list. */
    void push(T item) { left_.push_back(std::move(item)); }

    /** Removes and returns the item on the left end of the list. */
    T pop() {
        if (left_.empty()) {
            if (right_.empty()) {
                throw NoSuchElementException("pop from an empty quack");
            }
            rebalance(right_, left_);
        }
        return take(left_);
    }

    /** Removes and returns the item on the right end of the list. */
    T pull() {
        if (right_.empty()) {
            if (left_.empty()) {
                throw NoSuchElementException("pull from an empty quack");
            }
            rebalance(left_, right_);
        }
        return take(right_);
    }

    /** Number of items. */
    int32_t size() const { return static_cast<int32_t>(left_.size() + right_.size()); }

    /** Number of element transfers between stacks so far (for measuring the amortised cost). */
    int64_t moves() const { return moves_; }

    /** For tests: the helper stack must be empty between operations. */
    bool helperIsEmpty() const { return helper_.empty(); }

    /** Left to right (for inspection and tests). */
    std::vector<T> toList() const {
        std::vector<T> result(left_.rbegin(), left_.rend());
        result.insert(result.end(), right_.begin(), right_.end());
        return result;
    }

private:
    std::vector<T> left_;
    std::vector<T> right_;
    std::vector<T> helper_;
    int64_t moves_ = 0;                 // element transfers, to measure the amortised cost

    static T take(std::vector<T>& stack) {
        T value = std::move(stack.back());
        stack.pop_back();
        return value;
    }

    void move(std::vector<T>& source, std::vector<T>& target) {
        target.push_back(take(source));
        ++moves_;
    }

    /**
     * Move the half of `full` that is nearest to the empty side onto `empty`, keeping the order of
     * everything. In `full` that half is the BOTTOM part, because the empty side's end of the list is at
     * the bottom of the full stack.
     */
    void rebalance(std::vector<T>& full, std::vector<T>& empty) {
        const std::size_t n = full.size();
        const std::size_t keepTop = n / 2;                  // items staying in `full` (the far half)
        for (std::size_t i = 0; i < keepTop; ++i) {
            move(full, helper_);                            // lift the far half out of the way
        }
        while (!full.empty()) {
            move(full, empty);                              // deal the near half across (this reverses it, as needed)
        }
        while (!helper_.empty()) {
            move(helper_, full);                            // put the far half back, order restored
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

using Ints = std::vector<int32_t>;

/** Java's List.toString() for ints: [1, 2, 3]. */
static std::string fmt(const Ints& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    Quack<int32_t> quack;
    for (int32_t value = 1; value <= 4; ++value) {
        quack.push(value);                          // list is now 4 3 2 1 (left to right)
    }
    bool ok = quack.toList() == Ints({4, 3, 2, 1}) && quack.pop() == 4 && quack.pull() == 1 &&
              quack.toList() == Ints({3, 2});
    check(1, ok,
          std::format("push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: {}",
                      fmt(quack.toList())));

    quack = Quack<int32_t>();
    ok = quack.size() == 0;
    try {
        quack.pop();
        ok = false;
    } catch (const NoSuchElementException&) {
        // expected
    }
    try {
        quack.pull();
        ok = false;
    } catch (const NoSuchElementException&) {
        // expected
    }
    check(2, ok, "pop and pull on an empty quack throw NoSuchElementException");

    quack = Quack<int32_t>();
    for (int32_t value = 1; value <= 7; ++value) {
        quack.push(value);
    }
    Ints pulled;
    for (int i = 0; i < 7; ++i) {
        pulled.push_back(quack.pull());
    }
    check(3, pulled == Ints({1, 2, 3, 4, 5, 6, 7}) && quack.size() == 0,
          std::format("pulling everything returns the oldest first (queue behaviour) | Got: {}", fmt(pulled)));

    quack = Quack<int32_t>();
    for (int32_t value = 1; value <= 7; ++value) {
        quack.push(value);
    }
    Ints popped;
    for (int i = 0; i < 7; ++i) {
        popped.push_back(quack.pop());
    }
    check(4, popped == Ints({7, 6, 5, 4, 3, 2, 1}),
          std::format("popping everything returns the newest first (stack behaviour) | Got: {}", fmt(popped)));

    int testNumber = 4;
    const int32_t configs[4][4] = {{167, 1, 1, 1}, {168, 3, 1, 1}, {169, 1, 3, 1}, {170, 1, 1, 3}};
    for (const auto& config : configs) {
        ++testNumber;
        JavaRandom rng(config[0]);
        const int32_t total = config[1] + config[2] + config[3];
        Quack<int32_t> subject;
        std::deque<int32_t> oracle;
        std::string bad;
        for (int32_t step = 0; step < 5000; ++step) {
            const int32_t roll = rng.nextInt(total);
            const int action = roll < config[1] ? 0 : roll < config[1] + config[2] ? 1 : 2;   // push, pop, pull
            if (action == 0) {
                subject.push(step);
                oracle.push_front(step);
            } else if (oracle.empty()) {
                continue;
            } else if (action == 1) {
                const int32_t expected = oracle.front();
                oracle.pop_front();
                if (subject.pop() != expected) {
                    bad = std::format("pop mismatch at step {}", step);
                    break;
                }
            } else {
                const int32_t expected = oracle.back();
                oracle.pop_back();
                if (subject.pull() != expected) {
                    bad = std::format("pull mismatch at step {}", step);
                    break;
                }
            }
            if (!subject.helperIsEmpty() || subject.toList() != Ints(oracle.begin(), oracle.end())) {
                bad = std::format("state mismatch or helper not empty at step {}", step);
                break;
            }
        }
        check(testNumber, bad.empty(),
              std::format("5000 seeded random operations (weights push/pop/pull = {}, {}, {}) match std::deque; the "
                          "helper stack is empty after every operation | {}",
                          config[1], config[2], config[3], bad));
    }

    ++testNumber;
    Quack<int32_t> measured;
    int64_t operations = 0;
    for (int32_t value = 0; value < 20'000; ++value) {
        measured.push(value);
        ++operations;
    }
    for (int i = 0; i < 10'000; ++i) {
        measured.pull();
        measured.pop();
        operations += 2;
    }
    check(testNumber, measured.moves() <= 4 * operations,
          std::format("alternating pull and pop after 20000 pushes: {} element moves over {} operations (amortised "
                      "under 4 per operation)",
                      measured.moves(), operations));

    ++testNumber;
    measured = Quack<int32_t>();
    operations = 0;
    for (int32_t value = 0; value < 1000; ++value) {
        measured.push(value);
        ++operations;
    }
    for (int i = 0; i < 200'000; ++i) {             // a pull then a push, over and over, from a full queue-like state
        measured.pull();
        measured.push(0);
        operations += 2;
    }
    for (int i = 0; i < 200'000; ++i) {             // then a pop and a pull alternating on the same quack
        measured.pop();
        measured.pull();
        measured.push(0);
        measured.push(0);
        operations += 4;
    }
    check(testNumber, measured.moves() <= 4 * operations,
          std::format("repeated worst-case patterns stay amortised O(1): {} moves over {} operations",
                      measured.moves(), operations));

    // Extra Java case: null items are ordinary items (modelled as an empty std::optional).
    ++testNumber;
    using Nullable = std::optional<std::string>;
    Quack<Nullable> withNulls;
    withNulls.push(Nullable());
    withNulls.push(Nullable("x"));
    withNulls.push(Nullable());
    ok = withNulls.size() == 3 && !withNulls.pull().has_value() && withNulls.pull() == Nullable("x") &&
         !withNulls.pop().has_value() && withNulls.size() == 0;
    check(testNumber, ok, "null items are stored and returned like any other item");

    return failures > 0 ? 1 : 0;
}
