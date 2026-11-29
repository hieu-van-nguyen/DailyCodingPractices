/*
 * This problem was asked by Google.
 *
 * Given an iterator with methods next() and hasNext(), create a wrapper
 * iterator, PeekableIterator (named PeekableInterface in the original prompt),
 * which also implements peek(). peek shows the next element that would be
 * returned on next().
 *
 * Here is the interface:
 *
 * template <typename T>
 * class PeekableIterator {
 * public:
 *     PeekableIterator(Iterator<T>& iterator);
 *     T peek();
 *     T next();
 *     bool hasNext();
 * };
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Thrown when an exhausted iterator is asked for an element (java.util.NoSuchElementException). */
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
 * Wraps an iterator (held by reference, so it must outlive the wrapper) and buffers at most one element. peek()
 * pulls the next element out of the underlying iterator into the buffer (only if the buffer is empty) and returns
 * it without consuming it; next() returns the buffered element if there is one, otherwise reads straight from the
 * underlying iterator. Repeated peek() calls therefore return the same value and never advance the iteration.
 *
 * peek() and next() throw NoSuchElementException (the Python StopIteration) when the iterator is
 * exhausted. The buffer is a std::optional<T> (the Java private sentinel), so "null" elements (a T that is itself
 * an optional) are handled correctly.
 *
 * Time Complexity: O(1) per operation
 * Space Complexity: O(1)
 */
template <typename T>
class PeekableIterator : public Iterator<T> {
public:
    explicit PeekableIterator(Iterator<T>& iterator) : iterator_(iterator) {}

    /** Returns the element next() would return, without consuming it. */
    T peek() {
        if (!buffer_.has_value()) {
            buffer_.emplace(iterator_.next());
        }
        return *buffer_;
    }

    T next() override {
        if (buffer_.has_value()) {
            T value = std::move(*buffer_);
            buffer_.reset();
            return value;
        }
        return iterator_.next();
    }

    bool hasNext() override { return buffer_.has_value() || iterator_.hasNext(); }

private:
    Iterator<T>& iterator_;
    std::optional<T> buffer_;
};

// --- Test Suite ---

/** The underlying iterator the prompt assumes: next() and hasNext(). */
template <typename E>
class ListIterator : public Iterator<E> {
public:
    explicit ListIterator(std::vector<E> items) : items_(std::move(items)) {}

    bool hasNext() override { return position_ < items_.size(); }

    E next() override {
        if (!hasNext()) {
            throw NoSuchElementException("no more elements");
        }
        return items_[position_++];
    }

private:
    std::vector<E> items_;
    std::size_t position_ = 0;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString() for nullable ints: [1, null, 0]. */
static std::string fmt(const std::vector<std::optional<int32_t>>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += items[i] ? std::to_string(*items[i]) : "null";
    }
    return out + "]";
}

using Ints = std::vector<int32_t>;

static std::string fmt(const Ints& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    ListIterator<int32_t> pSource({1, 2, 3});
    PeekableIterator<int32_t> p(pSource);

    // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
    // advances on peek().
    Ints sequence;
    sequence.push_back(p.peek());
    sequence.push_back(p.peek());
    sequence.push_back(p.next());
    sequence.push_back(p.peek());
    sequence.push_back(p.next());
    check(1, sequence == Ints({1, 1, 1, 2, 2}),
          std::format("peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: {}", fmt(sequence)));

    check(2, p.hasNext() && p.next() == 3, "last element still available");
    check(3, !p.hasNext(), "hasNext false once exhausted");

    try {
        p.peek();
        check(4, false, "peek() when exhausted | Expected: NoSuchElementException, Got: no exception");
    } catch (const NoSuchElementException&) {
        check(4, true, "peek() when exhausted throws NoSuchElementException");
    }
    try {
        p.next();
        check(5, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
    } catch (const NoSuchElementException&) {
        check(5, true, "next() when exhausted throws NoSuchElementException");
    }

    ListIterator<int32_t> qSource({10, 20});
    PeekableIterator<int32_t> q(qSource);
    bool ok = q.hasNext() && q.peek() == 10 && q.hasNext() && q.next() == 10;
    check(6, ok, "hasNext is true with a peeked element buffered");

    // peek of the final element, then hasNext must still be true until consumed.
    q.peek();
    ok = q.hasNext() && q.next() == 20 && !q.hasNext();
    check(7, ok, "final element peeked, then consumed");

    ListIterator<int32_t> rSource{Ints{}};
    PeekableIterator<int32_t> r(rSource);
    check(8, !r.hasNext(), "empty iterator");

    using Nullable = std::optional<int32_t>;
    ListIterator<Nullable> sSource({Nullable(), Nullable(0)});
    PeekableIterator<Nullable> s(sSource);
    std::vector<Nullable> seen;
    seen.push_back(s.peek());
    seen.push_back(s.next());
    seen.push_back(s.peek());
    seen.push_back(s.next());
    const std::vector<Nullable> expectedSeen = {Nullable(), Nullable(), Nullable(0), Nullable(0)};
    check(9, seen == expectedSeen && !s.hasNext(),
          std::format("null and 0 elements are not mistaken for 'empty' | Got: {}", fmt(seen)));

    // Extra Java case: a peeked element is not lost when the iterator is used through the Iterator interface.
    ListIterator<std::string> wordsSource({"a", "b", "c"});
    PeekableIterator<std::string> words(wordsSource);
    words.peek();
    Iterator<std::string>& asIterator = words;
    std::string joined;
    while (asIterator.hasNext()) {
        joined += asIterator.next();
    }
    check(10, joined == "abc",
          std::format("wrapping a java.util.Iterator after a peek still yields every element | Got: {}", joined));

    return failures > 0 ? 1 : 0;
}
