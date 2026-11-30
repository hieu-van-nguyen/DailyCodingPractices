/*
 * This problem was asked by Microsoft.
 *
 * Implement 3 stacks using a single list:
 *
 * class Stack {
 *     private final List<T> list = new ArrayList<>();
 *
 *     public T pop(int stackNumber);
 *
 *     public void push(T item, int stackNumber);
 * }
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <variant>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Interleaved layout: stack k (0, 1 or 2) stores its i-th element at index 3 * i + k of the single backing
 * list. Each stack's elements are therefore in their own residue class mod 3, so the stacks can never overlap,
 * and each push/pop only touches the end of its own slice.
 *
 * Because the list is contiguous, a shorter stack leaves unused slots ("holes", stored as an empty
 * std::optional, the analogue of Java's null) behind a longer one; `sizes` tracks each stack's real length so
 * holes are never read. Trailing holes are trimmed after a pop so the list shrinks when the top of the layout
 * empties.
 *
 * pop() on an empty stack throws NoSuchElementException; stack numbers outside 0..2 throw
 * std::invalid_argument. Null items may be stored and are returned unchanged (instantiate T as
 * std::optional<U>: the hole marker is the outer optional, so a stored null is distinct from a hole).
 *
 * Time Complexity: O(1) amortized for both operations
 * Space Complexity: O(3 * max stack size) -- the price of interleaving when one stack grows much larger
 * than the others
 */
template <typename T>
class ThreeStacksOneList {
public:
    /** Read-only view of the single backing list (including holes as empty optionals). */
    const std::vector<std::optional<T>>& backingList() const {
        return list_;
    }

    void push(T item, int32_t stackNumber) {
        checkStackNumber(stackNumber);
        const std::size_t index = 3 * static_cast<std::size_t>(sizes_[static_cast<std::size_t>(stackNumber)]) +
                                  static_cast<std::size_t>(stackNumber);
        while (list_.size() <= index) {
            list_.emplace_back(std::nullopt);
        }
        list_[index] = std::move(item);
        sizes_[static_cast<std::size_t>(stackNumber)]++;
    }

    T pop(int32_t stackNumber) {
        checkStackNumber(stackNumber);
        const auto k = static_cast<std::size_t>(stackNumber);
        if (sizes_[k] == 0) {
            throw NoSuchElementException("pop from empty stack " + std::to_string(stackNumber));
        }
        sizes_[k]--;
        const std::size_t index = 3 * static_cast<std::size_t>(sizes_[k]) + k;
        T item = std::move(*list_[index]);
        list_[index] = std::nullopt;
        const std::size_t end = liveEnd();
        while (list_.size() > end) {
            list_.pop_back();
        }
        return item;
    }

private:
    std::vector<std::optional<T>> list_;
    std::array<int32_t, 3> sizes_{0, 0, 0};

    static void checkStackNumber(int32_t stackNumber) {
        if (stackNumber < 0 || stackNumber > 2) {
            throw std::invalid_argument("stackNumber must be 0, 1 or 2");
        }
    }

    /** Smallest list length that still covers every live element. */
    std::size_t liveEnd() const {
        std::size_t end = 0;
        for (std::size_t k = 0; k < 3; k++) {
            if (sizes_[k] > 0) {
                end = std::max(end, 3 * static_cast<std::size_t>(sizes_[k]) - 3 + k + 1);
            }
        }
        return end;
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::string& item) {
    return item;
}

static std::string show(int32_t item) {
    return std::to_string(item);
}

template <typename T>
static std::string show(const std::optional<T>& item) {
    return item.has_value() ? show(*item) : "null";
}

/** Java's List.toString(): [a, b, c]. */
template <typename T>
static std::string fmt(const std::vector<T>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += show(items[i]);
    }
    return out + "]";
}

using Item = std::variant<int32_t, std::string>;

int main() {
    ThreeStacksOneList<std::string> s;
    s.push("a1", 0);
    s.push("b1", 1);
    s.push("c1", 2);
    s.push("a2", 0);
    s.push("a3", 0);
    s.push("b2", 1);

    // Java evaluates the arguments of Arrays.asList left to right; do the same explicitly.
    std::vector<std::string> got;
    got.push_back(s.pop(0));
    got.push_back(s.pop(1));
    got.push_back(s.pop(2));
    got.push_back(s.pop(0));
    got.push_back(s.pop(1));
    got.push_back(s.pop(0));
    const std::vector<std::string> expected = {"a3", "b2", "c1", "a2", "b1", "a1"};
    check(1, got == expected,
          std::format("interleaved pushes, per-stack LIFO order | Expected: {}, Got: {}", fmt(expected), fmt(got)));

    ThreeStacksOneList<int32_t> t;
    t.push(1, 0);
    t.push(2, 1);
    t.push(3, 2);
    const std::vector<std::optional<int32_t>> three = {1, 2, 3};
    check(2, t.backingList() == three,
          std::format("one backing list holds all three | Got: {}", fmt(t.backingList())));

    t.push(4, 0);
    t.push(5, 0);
    bool ok = t.pop(1) == 2 && t.pop(0) == 5 && t.pop(0) == 4 && t.pop(0) == 1 && t.pop(2) == 3;
    check(3, ok, "stacks are independent: popping one doesn't disturb the others");
    check(4, t.backingList().empty(), std::format("list shrinks back to empty | Got: {}", fmt(t.backingList())));

    ThreeStacksOneList<Item> u;
    for (int32_t i = 0; i < 5; i++) {
        u.push(Item(i), 1);
    }
    u.push(Item(std::string("x")), 0);
    ok = true;
    for (int32_t i = 4; i >= 0; i--) {
        ok = ok && u.pop(1) == Item(i);
    }
    ok = ok && u.pop(0) == Item(std::string("x"));
    check(5, ok, "one deep stack beside shallow ones");

    bool threw = false;
    try {
        ThreeStacksOneList<int32_t>().pop(0);
    } catch (const NoSuchElementException&) {
        threw = true;
    }
    check(6, threw, "pop from empty raises NoSuchElementException");

    threw = false;
    try {
        ThreeStacksOneList<int32_t>().push(1, 3);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(7, threw, "bad stack number raises IllegalArgumentException");

    ThreeStacksOneList<std::optional<int32_t>> v;
    v.push(std::nullopt, 0);
    v.push(std::nullopt, 0);
    ok = !v.pop(0).has_value() && !v.pop(0).has_value();
    check(8, ok, "null values are stored and returned, not mistaken for holes");

    return failures > 0 ? 1 : 0;
}
