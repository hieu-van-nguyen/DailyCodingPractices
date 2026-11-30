/*
 * This problem was asked by Google.
 *
 * Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
 *
 * Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
 *
 * For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
 *
 * Hint: Try working backwards from the end state.
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/** The only operations the algorithm may use on the stack: push, pop and size. */
template <typename T>
class Stack {
public:
    virtual ~Stack() = default;
    virtual void push(T item) = 0;
    virtual T pop() = 0;
    virtual int32_t size() const = 0;
};

/**
 * Interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5 on top. The only
 * operations used are push, pop and size on the stack, plus enqueue and dequeue on one helper queue. Working
 * backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen in the order
 * s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is left.
 *  1. Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
 *     s(n-1), ..., s1, s0.
 *  2. Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
 *     rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue it
 *     and push it; the front is then the next element of the old top end: dequeue it and push it (if any is
 *     left).
 * For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
 * stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
 * operations, with no memory besides the one queue.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n) for the queue (the stack itself is reused)
 */
template <typename T>
static void interleaveStack(Stack<T>& stack) {
    std::deque<T> queue;  // used only as a queue: push_back = enqueue, pop_front = dequeue
    auto dequeue = [&queue]() {
        T front = std::move(queue.front());
        queue.pop_front();
        return front;
    };
    while (stack.size() > 0) {
        queue.push_back(stack.pop());
    }
    while (!queue.empty()) {
        for (auto i = static_cast<int32_t>(queue.size()) - 1; i > 0; --i) {  // bring the back element to the front
            queue.push_back(dequeue());
        }
        stack.push(dequeue());
        if (!queue.empty()) {
            stack.push(dequeue());
        }
    }
}

/** Adapts a std::deque used as a stack (top = first element: push/pop work at the head). */
template <typename T>
class DequeStack : public Stack<T> {
public:
    explicit DequeStack(std::deque<T>& deque) : deque_(deque) {}

    void push(T item) override { deque_.push_front(std::move(item)); }

    T pop() override {
        T item = std::move(deque_.front());
        deque_.pop_front();
        return item;
    }

    int32_t size() const override { return static_cast<int32_t>(deque_.size()); }

private:
    std::deque<T>& deque_;
};

/** Convenience overload for a std::deque used as a stack (top = first element: push/pop work at the head). */
template <typename T>
static void interleaveStack(std::deque<T>& stack) {
    DequeStack<T> adapter(stack);
    interleaveStack<T>(adapter);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString: [a, b, c] (nested lists work too). */
static std::string fmt(const std::string& s) {
    return s;
}

static std::string fmt(int32_t v) {
    return std::to_string(v);
}

template <typename T>
static std::string fmt(const std::vector<T>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(items[i]);
    }
    return out + "]";
}

/** Builds a stack from bottom-to-top items (the last item ends up on top). */
template <typename T>
static std::deque<T> stackOf(const std::vector<T>& bottomToTopItems) {
    std::deque<T> stack;
    for (const T& item : bottomToTopItems) {
        stack.push_front(item);
    }
    return stack;
}

/** The stack's contents read bottom to top. */
template <typename T>
static std::vector<T> bottomToTop(const std::deque<T>& stack) {
    std::vector<T> items(stack.begin(), stack.end());  // iteration runs top to bottom
    std::reverse(items.begin(), items.end());
    return items;
}

/** A stack that offers only push, pop and size (nothing else can even be called on it). */
template <typename T>
class StackOnly : public Stack<T> {
public:
    void push(T item) override { items_.push_back(std::move(item)); }

    T pop() override {
        T item = std::move(items_.back());
        items_.pop_back();
        return item;
    }

    int32_t size() const override { return static_cast<int32_t>(items_.size()); }

private:
    std::vector<T> items_;
};

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java version exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >=
                0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

int main() {
    std::deque<int32_t> stack = stackOf<int32_t>({1, 2, 3, 4, 5});
    interleaveStack(stack);
    check(1, bottomToTop(stack) == std::vector<int32_t>({1, 5, 2, 4, 3}),
          "prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: " + fmt(bottomToTop(stack)));

    stack = stackOf<int32_t>({1, 2, 3, 4});
    interleaveStack(stack);
    check(2, bottomToTop(stack) == std::vector<int32_t>({1, 4, 2, 3}),
          "prompt example, even length | Expected: [1, 4, 2, 3], Got: " + fmt(bottomToTop(stack)));

    const std::vector<std::vector<std::string>> inputs = {{},
                                                          {"7"},
                                                          {"1", "2"},
                                                          {"1", "2", "3"},
                                                          {"1", "2", "3", "4", "5", "6"},
                                                          {"a", "b", "c", "d", "e", "f", "g"}};
    const std::vector<std::vector<std::string>> expecteds = {{},
                                                             {"7"},
                                                             {"1", "2"},
                                                             {"1", "3", "2"},
                                                             {"1", "6", "2", "5", "3", "4"},
                                                             {"a", "g", "b", "f", "c", "e", "d"}};
    int number = 2;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        std::deque<std::string> strings;
        for (const std::string& item : inputs[i]) {
            strings.push_front(item);
        }
        interleaveStack(strings);
        check(number, bottomToTop(strings) == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(bottomToTop(strings))));
    }

    ++number;
    StackOnly<int32_t> restricted;
    for (int32_t value = 1; value <= 5; ++value) {
        restricted.push(value);
    }
    interleaveStack(restricted);
    std::vector<int32_t> popped;
    while (restricted.size() > 0) {
        popped.push_back(restricted.pop());
    }
    check(number, popped == std::vector<int32_t>({3, 4, 2, 5, 1}),
          "the algorithm runs on a stack that only offers push, pop and size (nothing else is available) | Popped: " +
              fmt(popped));

    ++number;
    JavaRandom rng(573);
    std::vector<std::vector<int32_t>> bad;
    for (int round = 0; round < 500; ++round) {
        int32_t n = rng.nextInt(26);
        std::vector<int32_t> items;
        for (int32_t i = 0; i < n; ++i) {
            items.push_back(rng.nextInt(100));
        }
        std::vector<int32_t> expected;
        for (int32_t i = 0; i < n; ++i) {
            expected.push_back(i % 2 == 0 ? items[i / 2] : items[n - 1 - i / 2]);
        }
        std::deque<int32_t> s;
        for (int32_t item : items) {
            s.push_front(item);
        }
        interleaveStack(s);
        if (bottomToTop(s) != expected) {
            bad.push_back(items);
        }
    }
    bad.resize(std::min<size_t>(1, bad.size()));
    check(number, bad.empty(),
          "500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: " + fmt(bad));

    ++number;
    std::deque<int32_t> big;
    for (int32_t i = 0; i < 300; ++i) {
        big.push_front(i);
    }
    const std::deque<int32_t>* same = &big;
    interleaveStack(big);
    std::vector<int32_t> sorted = bottomToTop(big);
    std::sort(sorted.begin(), sorted.end());
    std::vector<int32_t> everyOnce;
    for (int32_t i = 0; i < 300; ++i) {
        everyOnce.push_back(i);
    }
    check(number, &big == same && sorted == everyOnce,
          "it works in place on the same stack object and keeps every element once");

    return failures > 0 ? 1 : 0;
}
