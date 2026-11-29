/*
 * This problem was asked by Uber.
 *
 * Implement a 2D iterator class. It will be initialized with an array of
 * arrays, and should implement the following methods:
 *
 * next(): returns the next element in the array of arrays. If there are no
 * more elements, raise an exception.
 * hasNext(): returns whether or not the iterator still has elements left.
 * For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
 * next() repeatedly should output 1, 2, 3, 4, 5, 6.
 *
 * Do not use flatten or otherwise clone the arrays. Some of the arrays can
 * be empty
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <variant>
#include <vector>

/** Thrown when next() is called on an exhausted iterator (java.util.NoSuchElementException). */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** The hasNext()/next() interface (java.util.Iterator). */
template <typename T>
class Iterator {
public:
    virtual ~Iterator() = default;
    virtual bool hasNext() = 0;
    virtual T next() = 0;
};

/**
 * Holds a reference to the original list of lists plus two cursors: which row we're in and which column inside
 * it. Nothing is copied or flattened -- elements are read straight from the caller's vectors when asked for -- so
 * changes the caller makes before the cursor reaches a row are visible. The caller's vectors must outlive the
 * iterator (a temporary cannot be passed in).
 *
 * `advance` moves the cursors forward past any exhausted or empty rows, leaving them on a real element
 * (or past the last row). hasNext() and next() both call it, so empty rows anywhere (leading, trailing,
 * consecutive) are skipped.
 *
 * next() throws NoSuchElementException (the Python StopIteration) when nothing is left. The class
 * implements Iterator, so it also works in generic iterator code.
 *
 * Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
 * Space Complexity: O(1)
 */
template <typename T>
class Iterator2D : public Iterator<T> {
public:
    explicit Iterator2D(const std::vector<std::vector<T>>& arrays) : arrays_(&arrays) {}
    explicit Iterator2D(std::vector<std::vector<T>>&&) = delete;

    bool hasNext() override {
        advance();
        return row_ < arrays_->size();
    }

    T next() override {
        if (!hasNext()) {
            throw NoSuchElementException("no more elements");
        }
        T value = (*arrays_)[row_][col_];
        ++col_;
        return value;
    }

    /** Collects everything the iterator still holds, in order. */
    static std::vector<T> drain(Iterator2D<T> iterator) {
        std::vector<T> values;
        while (iterator.hasNext()) {
            values.push_back(iterator.next());
        }
        return values;
    }

private:
    const std::vector<std::vector<T>>* arrays_;
    std::size_t row_ = 0;
    std::size_t col_ = 0;

    void advance() {
        while (row_ < arrays_->size() && col_ >= (*arrays_)[row_].size()) {
            ++row_;
            col_ = 0;
        }
    }
};

/** Free-function form of Iterator2D<T>::drain. */
template <typename T>
static std::vector<T> drain(const Iterator2D<T>& iterator) {
    return Iterator2D<T>::drain(iterator);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

using Ints = std::vector<int32_t>;
using Rows = std::vector<std::vector<int32_t>>;

/** Java's List.toString() for ints: [1, 2, 3]. */
static std::string fmt(const Ints& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(items[i]);
    }
    return out + "]";
}

/** A heterogeneous element: null, Integer, Boolean or String. */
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

static std::string fmt(const std::vector<Value>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += fmtValue(items[i]);
    }
    return out + "]";
}

int main() {
    const Rows promptRows = {{1, 2}, {3}, {}, {4, 5, 6}};
    Ints result = drain(Iterator2D<int32_t>(promptRows));
    check(1, result == Ints({1, 2, 3, 4, 5, 6}),
          std::format("prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: {}", fmt(result)));

    // Leading, trailing and consecutive empty rows.
    const Rows gappy = {{}, {1}, {}, {}, {2}, {}};
    result = drain(Iterator2D<int32_t>(gappy));
    check(2, result == Ints({1, 2}),
          std::format("leading/trailing/consecutive empty rows | Expected: [1, 2], Got: {}", fmt(result)));

    const Rows noRows;
    check(3, drain(Iterator2D<int32_t>(noRows)).empty(), "no rows at all");
    const Rows onlyEmpty = {{}, {}, {}};
    check(4, drain(Iterator2D<int32_t>(onlyEmpty)).empty(), "only empty rows");

    // Interleaving hasNext/next, and calling hasNext repeatedly, must not skip elements.
    const Rows interleaved = {{1}, {}, {2, 3}};
    Iterator2D<int32_t> it(interleaved);
    std::vector<std::variant<bool, int32_t>> seen;
    seen.emplace_back(it.hasNext());
    seen.emplace_back(it.hasNext());
    seen.emplace_back(it.next());
    seen.emplace_back(it.hasNext());
    seen.emplace_back(it.next());
    seen.emplace_back(it.next());
    seen.emplace_back(it.hasNext());
    const std::vector<std::variant<bool, int32_t>> wanted = {true, true, 1, true, 2, 3, false};
    std::string seenText = "[";
    for (std::size_t i = 0; i < seen.size(); ++i) {
        seenText += i == 0 ? "" : ", ";
        if (const auto* b = std::get_if<bool>(&seen[i])) {
            seenText += *b ? "true" : "false";
        } else {
            seenText += std::to_string(std::get<int32_t>(seen[i]));
        }
    }
    seenText += "]";
    check(5, seen == wanted, std::format("repeated hasNext is idempotent | Got: {}", seenText));

    const Rows singleRows = {{7}};
    Iterator2D<int32_t> single(singleRows);
    single.next();
    try {
        single.next();
        check(6, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
    } catch (const NoSuchElementException&) {
        check(6, true, "next() when exhausted throws NoSuchElementException");
    }

    // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
    // show up. A flattening implementation would have snapshotted the data in the constructor.
    Rows arrays;
    arrays.push_back({1});
    arrays.push_back({2});
    Iterator2D<int32_t> lazy(arrays);
    arrays[1].push_back(3);
    arrays.push_back({4});
    result = drain(lazy);
    check(7, result == Ints({1, 2, 3, 4}),
          std::format("reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: {}",
                      fmt(result)));

    // Falsy-like elements (0, false, empty string and null) are real elements.
    const std::vector<std::vector<Value>> falsyRows = {
        {Value(0), Value()},
        {Value(false), Value(std::string())},
    };
    const std::vector<Value> falsy = drain(Iterator2D<Value>(falsyRows));
    const std::vector<Value> falsyExpected = {Value(0), Value(), Value(false), Value(std::string())};
    check(8, falsy == falsyExpected,
          std::format("falsy values (0, null, false, \"\") are returned | Got: {}", fmt(falsy)));

    // Extra Java cases: use as a plain Iterator interface, and a very large input with many empty rows.
    const Rows sumRows = {{1, 2}, {}, {3}};
    Iterator2D<int32_t> concrete(sumRows);
    Iterator<int32_t>& asIterator = concrete;
    int32_t sum = 0;
    while (asIterator.hasNext()) {
        sum += asIterator.next();
    }
    check(9, sum == 6, std::format("works through the java.util.Iterator interface | Sum: {}", sum));

    Rows large;
    for (int32_t i = 0; i < 100'000; ++i) {
        large.push_back(i % 1000 == 999 ? Ints{i} : Ints{});
    }
    const Ints largeResult = drain(Iterator2D<int32_t>(large));
    check(10, largeResult.size() == 100 && largeResult[0] == 999 && largeResult[99] == 99'999,
          std::format("100000 rows (mostly empty) are skipped iteratively | Got size: {}", largeResult.size()));

    return failures > 0 ? 1 : 0;
}
