/*
 * This problem was asked by Netflix.
 *
 * Implement a queue using a set of fixed-length arrays.
 *
 * The queue should support enqueue, dequeue, and getSize operations.
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

/** Thrown when dequeue is called on an empty queue (java.util.NoSuchElementException). */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * A linked chain of fixed-length arrays ("blocks") -- the C++ port of the Python FixedArrayQueue. Every
 * block is an array of exactly blockSize slots, created once and never resized, plus a link to the next block.
 *  - enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
 *    linked on.
 *  - dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
 *    its slots are consumed (it is then freed, so memory follows the queue size).
 *  - when the queue becomes empty both positions are reset so the remaining block is reused.
 * At most ceil(size / blockSize) + 1 blocks exist at any time. The size is tracked explicitly, so a "null" item
 * (T = std::optional<...>) is a perfectly valid item. Each slot is a std::optional<T> so T need not be default
 * constructible and a consumed slot really releases its item. The chain is owned through std::unique_ptr links.
 *
 * Time Complexity: O(1) per operation (amortised over the cheap block allocation)
 * Space Complexity: O(n) for n queued items
 */
template <typename T>
class QueueFromFixedArrays {
public:
    QueueFromFixedArrays() : QueueFromFixedArrays(4) {}

    /** Throws std::invalid_argument unless blockSize is at least 1. */
    explicit QueueFromFixedArrays(int32_t blockSize) : blockSize_(blockSize) {
        if (blockSize < 1) {
            throw std::invalid_argument("block_size must be a positive integer");
        }
        head_ = std::make_unique<Block>(blockSize);
        tail_ = head_.get();
    }

    QueueFromFixedArrays(const QueueFromFixedArrays&) = delete;
    QueueFromFixedArrays& operator=(const QueueFromFixedArrays&) = delete;

    ~QueueFromFixedArrays() {
        while (head_) {                                 // free the chain iteratively (no deep recursion)
            head_ = std::move(head_->next);
        }
    }

    void enqueue(T item) {
        if (tailIndex_ == blockSize_) {
            tail_->next = std::make_unique<Block>(blockSize_);
            tail_ = tail_->next.get();
            tailIndex_ = 0;
        }
        tail_->slots[static_cast<std::size_t>(tailIndex_)] = std::move(item);
        ++tailIndex_;
        ++size_;
    }

    /** Removes and returns the oldest item; throws NoSuchElementException when the queue is empty. */
    T dequeue() {
        if (size_ == 0) {
            throw NoSuchElementException("dequeue from an empty queue");
        }
        std::optional<T>& slot = head_->slots[static_cast<std::size_t>(headIndex_)];
        T item = std::move(*slot);
        slot.reset();                                   // do not keep the item alive
        ++headIndex_;
        --size_;
        if (size_ == 0) {
            headIndex_ = 0;                             // head is the tail block here: reuse it from the start
            tailIndex_ = 0;
        } else if (headIndex_ == blockSize_) {
            head_ = std::move(head_->next);
            headIndex_ = 0;
        }
        return item;
    }

    int32_t getSize() const { return size_; }

    /** Lengths of the arrays currently in use (all equal to blockSize). */
    std::vector<int32_t> blockLengths() const {
        std::vector<int32_t> lengths;
        for (const Block* block = head_.get(); block != nullptr; block = block->next.get()) {
            lengths.push_back(static_cast<int32_t>(block->slots.size()));
        }
        return lengths;
    }

private:
    struct Block {
        std::vector<std::optional<T>> slots;            // fixed length, never resized
        std::unique_ptr<Block> next;

        explicit Block(int32_t size) : slots(static_cast<std::size_t>(size)) {}
    };

    int32_t blockSize_;
    std::unique_ptr<Block> head_;
    Block* tail_ = nullptr;                             // non-owning: points into the chain
    int32_t headIndex_ = 0;                             // next slot to read in the head block
    int32_t tailIndex_ = 0;                             // next slot to write in the tail block
    int32_t size_ = 0;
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

/** A heterogeneous item: null, Integer, Boolean or String (the Java Object[] of the mixed-type test). */
using Value = std::variant<std::monostate, int32_t, bool, std::string>;

static std::string fmtValue(const Value& value) {
    if (std::holds_alternative<std::monostate>(value)) {
        return "null";
    }
    if (const auto* i = std::get_if<int32_t>(&value)) {
        return std::to_string(*i);
    }
    if (const auto* b = std::get_if<bool>(&value)) {
        return *b ? "true" : "false";
    }
    return std::get<std::string>(value);
}

/** Java's Arrays.toString(Object[]). */
static std::string fmt(const std::vector<Value>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += fmtValue(items[i]);
    }
    return out + "]";
}

int main() {
    QueueFromFixedArrays<int32_t> queue(3);
    for (int32_t value = 1; value <= 8; ++value) {
        queue.enqueue(value);
    }
    Ints first;
    for (int i = 0; i < 3; ++i) {
        first.push_back(queue.dequeue());
    }
    check(1, first == Ints({1, 2, 3}) && queue.getSize() == 5,
          std::format("enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: {}, size {}", fmt(first),
                      queue.getSize()));

    QueueFromFixedArrays<int32_t> fresh;
    bool ok = fresh.getSize() == 0;
    try {
        fresh.dequeue();
        ok = false;
    } catch (const NoSuchElementException&) {
        // expected
    }
    check(2, ok, "a new queue has size 0 and dequeue on it throws NoSuchElementException");

    QueueFromFixedArrays<Value> mixed(2);
    const std::vector<Value> items = {Value(), Value(0), Value(false), Value(std::string()), Value()};
    for (const Value& item : items) {
        mixed.enqueue(item);
    }
    std::vector<Value> got;
    for (std::size_t i = 0; i < items.size(); ++i) {
        got.push_back(mixed.dequeue());
    }
    bool same = true;
    for (std::size_t i = 0; i < items.size(); ++i) {
        // equal value and equal type (variant index), the C++ analogue of Objects.equals + getClass()
        same = same && items[i] == got[i] && items[i].index() == got[i].index();
    }
    check(3, same,
          std::format("null, 0, false and \"\" are real items, returned with their types (size is tracked, not "
                      "inferred from slots) | Got: {}",
                      fmt(got)));

    Ints accepted;
    for (int32_t bad : {0, -1, INT32_MIN}) {
        try {
            static_cast<void>(QueueFromFixedArrays<int32_t>(bad));
            accepted.push_back(bad);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    // The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an int parameter.
    check(4, accepted.empty(),
          std::format("invalid block sizes throw IllegalArgumentException | Accepted: {}", fmt(accepted)));

    int testNumber = 4;
    for (int32_t blockSize : {1, 2, 3, 7, 64}) {
        ++testNumber;
        JavaRandom rng(160 + blockSize);
        QueueFromFixedArrays<int32_t> q(blockSize);
        std::deque<int32_t> oracle;
        std::string bad;
        for (int step = 0; step < 6000; ++step) {
            if (!oracle.empty() && rng.nextDouble() < 0.48) {
                const int32_t expected = oracle.front();
                oracle.pop_front();
                if (q.dequeue() != expected) {
                    bad = std::format("dequeue differs at step {}", step);
                    break;
                }
            } else {
                const int32_t value = rng.nextInt(100);
                q.enqueue(value);
                oracle.push_back(value);
            }
            const Ints lengths = q.blockLengths();
            bool allFixed = true;
            for (int32_t length : lengths) {
                allFixed = allFixed && length == blockSize;
            }
            const auto oracleSize = static_cast<int32_t>(oracle.size());
            if (q.getSize() != oracleSize ||
                static_cast<int32_t>(lengths.size()) > (oracleSize + blockSize - 1) / blockSize + 1 || !allFixed) {
                bad = std::format("size or block invariant broken at step {}", step);
                break;
            }
        }
        check(testNumber, bad.empty(),
              std::format("block size {}: 6000 seeded random operations match std::deque; every block stays a "
                          "fixed-length array and the block count stays within ceil(size/{}) + 1 | {}",
                          blockSize, blockSize, bad));
    }

    ++testNumber;
    QueueFromFixedArrays<int32_t> big(4);
    for (int32_t value = 0; value < 10'000; ++value) {
        big.enqueue(value);
    }
    const auto peak = static_cast<int32_t>(big.blockLengths().size());
    bool drainedInOrder = true;
    for (int32_t value = 0; value < 10'000; ++value) {
        const bool match = big.dequeue() == value;
        drainedInOrder = drainedInOrder && match;
    }
    check(testNumber, drainedInOrder && peak == 2500 && big.blockLengths().size() == 1 && big.getSize() == 0,
          std::format("10000 items use 2500 blocks and drain back to one reusable block | Peak {}, now {}", peak,
                      big.blockLengths().size()));

    ++testNumber;
    QueueFromFixedArrays<int32_t> steady(4);
    std::size_t most = 0;
    for (int32_t value = 0; value < 100'000; ++value) {
        steady.enqueue(value);
        if (value >= 2) {
            steady.dequeue();
        }
        most = std::max(most, steady.blockLengths().size());
    }
    check(testNumber, most <= 2 && steady.getSize() == 2,
          std::format("100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks "
                      "(memory does not grow with traffic) | Max blocks: {}",
                      most));

    return failures > 0 ? 1 : 0;
}
