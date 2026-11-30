/*
 * This problem was asked by Amazon.
 *
 * Implement a stack API using only a heap. A stack implements the
 * following methods:
 *
 * push(item), which adds an element to the stack
 * pop(), which removes and returns the most recently added element (or
 * throws an error if there is nothing on the stack)
 * Recall that a heap has the following operations:
 *
 * push(item), which adds a new key to the heap
 * pop(), which removes and returns the max value of the heap
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <queue>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <variant>
#include <vector>

/** java.util.NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * The only structure the stack may use: push(item) and pop() returning the maximum. It is a thin wrapper over
 * a std::priority_queue (which is a max-heap in C++; Java's PriorityQueue is a min-heap by default, hence the
 * reversed comparator there). The heap holds plain `int64_t` keys.
 */
class MaxHeap {
public:
    void push(int64_t item) {
        data_.push(item);
    }

    /** Removes and returns the maximum; throws NoSuchElementException when empty. */
    int64_t pop() {
        if (data_.empty()) {
            throw NoSuchElementException("pop from empty heap");
        }
        const int64_t top = data_.top();
        data_.pop();
        return top;
    }

    size_t size() const {
        return data_.size();
    }

private:
    std::priority_queue<int64_t> data_;
};

/**
 * "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
 * sequence number and the heap is ordered by that number: the newest push always has the largest number and
 * therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
 * key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
 * arbitrary, even non-comparable (or null) values.
 *
 * pop() on an empty stack throws NoSuchElementException (Python: IndexError).
 *
 * Time Complexity: O(log n) per push/pop
 * Space Complexity: O(n)
 */
template <typename T>
class HeapStack {
public:
    void push(T item) {
        counter_++;
        values_.insert_or_assign(counter_, std::move(item));
        heap_.push(counter_);
    }

    T pop() {
        if (heap_.size() == 0) {
            throw NoSuchElementException("pop from empty stack");
        }
        const int64_t key = heap_.pop();
        auto node = values_.extract(key);
        return std::move(node.mapped());
    }

private:
    MaxHeap heap_;
    std::unordered_map<int64_t, T> values_;
    int64_t counter_ = 0;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString: [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", items[i]);
    }
    return out + "]";
}

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test in unsigned.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const auto sum = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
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

int main() {
    HeapStack<std::string> s;
    s.push("a");
    s.push("b");
    s.push("c");
    std::vector<std::string> got;
    for (int i = 0; i < 3; i++) {
        got.push_back(s.pop());
    }
    check(1, got == std::vector<std::string>{"c", "b", "a"}, "LIFO order | Expected: [c, b, a], Got: " + fmt(got));

    // Interleaved push/pop is the shape that catches an implementation that only works for
    // push-all-then-pop-all.
    HeapStack<int32_t> t;
    t.push(1);
    t.push(2);
    const int32_t first = t.pop();
    t.push(3);
    t.push(4);
    std::vector<int32_t> rest;
    for (int i = 0; i < 3; i++) {
        rest.push_back(t.pop());
    }
    check(2, first == 2 && rest == std::vector<int32_t>{4, 3, 1},
          "interleaved push/pop | Expected: 2 then [4, 3, 1], Got: " + std::to_string(first) + " then " + fmt(rest));

    // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
    // values would get this wrong).
    HeapStack<int32_t> u;
    for (int32_t value : {50, 10, 99, 1}) {
        u.push(value);
    }
    std::vector<int32_t> gotU;
    for (int i = 0; i < 4; i++) {
        gotU.push_back(u.pop());
    }
    check(3, gotU == std::vector<int32_t>{1, 99, 10, 50},
          "order follows arrival, not value | Expected: [1, 99, 10, 50], Got: " + fmt(gotU));

    // Duplicates.
    HeapStack<std::string> v;
    v.push("x");
    v.push("x");
    {
        const bool firstX = v.pop() == "x";
        const bool secondX = v.pop() == "x";
        check(4, firstX && secondX, "duplicate values both returned");
    }

    bool threw = false;
    try {
        HeapStack<int32_t>().pop();
    } catch (const NoSuchElementException&) {
        threw = true;
    }
    check(5, threw, "pop on empty throws NoSuchElementException");

    // Emptying the stack and reusing it.
    HeapStack<int32_t> w;
    w.push(1);
    w.pop();
    bool emptied = false;
    try {
        w.pop();
    } catch (const NoSuchElementException&) {
        emptied = true;
    }
    w.push(7);
    check(6, emptied && w.pop() == 7, "pop after emptying throws, and the stack is reusable after being emptied");

    // Arbitrary (non-numeric, non-comparable) values work, including null (std::monostate stands in for null).
    using Map = std::map<std::string, int32_t>;
    using Object = std::variant<std::monostate, Map>;
    HeapStack<Object> x;
    const Map map = {{"k", 1}};
    x.push(Object(map));
    x.push(Object(std::monostate{}));
    {
        const bool nullFirst = std::holds_alternative<std::monostate>(x.pop());
        const Object second = x.pop();
        check(7, nullFirst && std::holds_alternative<Map>(second) && std::get<Map>(second) == map,
              "non-comparable values (map, null)");
    }

    // Larger run against a plain list used as a reference stack.
    JavaRandom rng(3);
    HeapStack<int32_t> heapStack;
    std::vector<int32_t> reference;
    bool ok = true;
    for (int step = 0; step < 500; step++) {
        if (!reference.empty() && rng.nextDouble() < 0.45) {
            if (ok) {
                const int32_t expected = reference.back();
                reference.pop_back();
                ok = heapStack.pop() == expected;
            } else {
                reference.pop_back();
            }
        } else {
            const int32_t value = rng.nextInt(1001);
            heapStack.push(value);
            reference.push_back(value);
        }
    }
    check(8, ok, "500 seeded random operations agree with a plain list stack");

    return failures > 0 ? 1 : 0;
}
