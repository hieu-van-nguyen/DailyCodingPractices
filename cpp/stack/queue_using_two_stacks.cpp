/*
 * This problem was asked by Apple.
 *
 * Implement a queue using two stacks. Recall that a queue is a FIFO
 * (first-in, first-out) data structure with the following methods:
 * enqueue, which inserts an element into the queue, and dequeue, which
 * removes it.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <utility>
#include <vector>

/**
 * inStack receives every enqueue in LIFO order. outStack serves dequeues in FIFO order; it is
 * refilled by reversing inStack onto it only when it runs dry. Each element is moved from inStack to
 * outStack at most once, so the amortized cost per operation is O(1) even though a single dequeue can
 * occasionally be O(n). Like the Python original, dequeue() returns std::nullopt on an empty queue.
 *
 * Time Complexity: O(1) amortized per enqueue/dequeue
 * Space Complexity: O(n)
 */
template <typename T>
class QueueUsingTwoStacks {
public:
    void enqueue(T value) { inStack_.push_back(std::move(value)); }

    std::optional<T> dequeue() {
        if (outStack_.empty()) {
            while (!inStack_.empty()) {
                outStack_.push_back(std::move(inStack_.back()));
                inStack_.pop_back();
            }
        }
        if (outStack_.empty()) {
            return std::nullopt;
        }
        T value = std::move(outStack_.back());
        outStack_.pop_back();
        return value;
    }

private:
    std::vector<T> inStack_;
    std::vector<T> outStack_;
};

// --- Test Suite ---

static std::string fmt(const std::optional<int32_t>& v) {
    return v.has_value() ? std::to_string(*v) : "null";
}

static std::string fmt(const std::vector<std::optional<int32_t>>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(v[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    QueueUsingTwoStacks<int32_t> q;

    // Interleaved enqueue/dequeue -- this is the shape that catches a broken "only refill when fully empty"
    // implementation, since outStack still holds items when 3 is enqueued.
    q.enqueue(1);
    q.enqueue(2);
    const std::optional<int32_t> result1 = q.dequeue();
    check(1, result1 == 1, std::format("dequeue() after enqueue(1),enqueue(2) | Expected: 1, Got: {}", fmt(result1)));

    q.enqueue(3);
    const std::optional<int32_t> result2 = q.dequeue();
    const std::optional<int32_t> result3 = q.dequeue();
    check(2, result2 == 2, std::format("dequeue() | Expected: 2, Got: {}", fmt(result2)));
    check(3, result3 == 3, std::format("dequeue() | Expected: 3, Got: {}", fmt(result3)));

    // Queue is now empty.
    const std::optional<int32_t> result4 = q.dequeue();
    check(4, !result4.has_value(), std::format("dequeue() on empty queue | Expected: null, Got: {}", fmt(result4)));

    // Basic FIFO ordering over a longer run.
    QueueUsingTwoStacks<int32_t> q2;
    for (const int32_t v : {10, 20, 30, 40}) {
        q2.enqueue(v);
    }
    std::vector<std::optional<int32_t>> results(4);
    for (auto& slot : results) {
        slot = q2.dequeue();
    }
    const std::vector<std::optional<int32_t>> expected = {10, 20, 30, 40};
    check(5, results == expected,
          std::format("FIFO order | Expected: [10, 20, 30, 40], Got: {}", fmt(results)));

    return failures > 0 ? 1 : 0;
}
