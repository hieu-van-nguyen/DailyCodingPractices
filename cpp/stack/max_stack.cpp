/*
 * This problem was asked by Amazon.
 *
 * Implement a stack that has the following methods:
 *
 * push(val), which pushes an element onto the stack
 * pop(), which pops off and returns the topmost element of the stack. If
 *     there are no elements in the stack, then it should throw an error or
 *     return std::nullopt.
 * max(), which returns the maximum value in the stack currently. If there
 *     are no elements in the stack, then it should throw an error or return
 *     std::nullopt.
 *
 * Each method should run in constant time.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <utility>
#include <vector>

/**
 * A stack with O(1) push, pop and max. Elements must be mutually comparable (operator<). Like the Python
 * original, pop() and max() return std::nullopt on an empty stack.
 */
template <typename T>
class MaxStack {
public:
    /**
     * Pushes val; the parallel stack records the larger of val and the previous maximum.
     *
     * Time Complexity: O(1) amortized
     */
    void push(const T& val) {
        stack_.push_back(val);
        T currentMax = val;
        if (!maxStack_.empty()) {
            const T& previous = maxStack_.back();
            if (val < previous) {  // previous.compareTo(val) > 0
                currentMax = previous;
            }
        }
        maxStack_.push_back(std::move(currentMax));
    }

    /**
     * Removes and returns the top element, or std::nullopt if the stack is empty.
     *
     * Time Complexity: O(1)
     */
    std::optional<T> pop() {
        if (stack_.empty()) {
            return std::nullopt;
        }
        maxStack_.pop_back();
        T top = std::move(stack_.back());
        stack_.pop_back();
        return top;
    }

    /**
     * Returns the maximum element currently in the stack, or std::nullopt if it is empty.
     *
     * Time Complexity: O(1)
     */
    std::optional<T> max() const {
        if (maxStack_.empty()) {
            return std::nullopt;
        }
        return maxStack_.back();
    }

private:
    std::vector<T> stack_;
    // Parallel stack: maxStack_[i] is the max of stack_[0..i], so its top is always the current overall max
    // without ever rescanning.
    std::vector<T> maxStack_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's String.valueOf for a nullable Integer. */
static std::string fmt(const std::optional<int32_t>& v) {
    return v ? std::to_string(*v) : "null";
}

static void checkEquals(int number, const std::optional<int32_t>& result, const std::optional<int32_t>& expected) {
    check(number, result == expected, std::format("Expected: {}, Got: {}", fmt(expected), fmt(result)));
}

int main() {
    MaxStack<int32_t> stack;

    checkEquals(1, stack.max(), std::nullopt);  // empty stack

    stack.push(3);
    checkEquals(2, stack.max(), 3);

    stack.push(1);
    checkEquals(3, stack.max(), 3);

    stack.push(5);
    checkEquals(4, stack.max(), 5);

    checkEquals(5, stack.pop(), 5);
    checkEquals(6, stack.max(), 3);  // max reverts after popping the 5

    stack.push(5);
    stack.push(5);
    checkEquals(7, stack.max(), 5);
    checkEquals(8, stack.pop(), 5);
    checkEquals(9, stack.max(), 5);  // duplicate max still present

    checkEquals(10, stack.pop(), 5);
    checkEquals(11, stack.pop(), 1);
    checkEquals(12, stack.max(), 3);
    checkEquals(13, stack.pop(), 3);
    checkEquals(14, stack.pop(), std::nullopt);  // popping an empty stack
    checkEquals(15, stack.max(), std::nullopt);  // empty again

    return failures > 0 ? 1 : 0;
}
