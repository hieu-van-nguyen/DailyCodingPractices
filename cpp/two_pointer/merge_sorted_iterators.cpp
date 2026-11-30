/*
 * This problem was asked by Two Sigma.
 *
 * Given two sorted iterators, merge it into one iterator.
 *
 * For example, given these two iterators:
 *
 * Iterator<Integer> foo = List.of(5, 10, 15).iterator();
 * Iterator<Integer> bar = List.of(3, 8, 9).iterator();
 *
 * You should be able to do:
 *
 * Iterator<Integer> merged = mergeIterators(foo, bar);
 * while (merged.hasNext()) {
 *     System.out.println(merged.next());
 * }
 *
 * // 3
 * // 5
 * // 8
 * // 9
 * // 10
 * // 15
 *
 * Bonus: Make it work without pulling in the contents of the iterators in memory.
 */

#include <algorithm>
#include <concepts>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <limits>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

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

}  // namespace

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    NoSuchElementException() : std::runtime_error("no such element") {}
};

/** Java's Iterator<T> interface: hasNext() / next(), next() throws NoSuchElementException when exhausted. */
template <typename T>
class Iterator {
public:
    virtual ~Iterator() = default;
    virtual bool hasNext() = 0;
    virtual T next() = 0;
};

template <typename T>
using IteratorPtr = std::unique_ptr<Iterator<T>>;

namespace {

/** Items that can be ordered with operator< (the C++ counterpart of Java's Comparable). */
template <typename T>
concept Comparable = requires(const T& x, const T& y) {
    { y < x } -> std::convertible_to<bool>;
};

template <Comparable T>
class MergedIterator final : public Iterator<T> {
public:
    MergedIterator(IteratorPtr<T> first, IteratorPtr<T> second)
        : first_(std::move(first)), second_(std::move(second)) {}

    bool hasNext() override {
        fill();
        return a_.has_value() || b_.has_value();
    }

    T next() override {
        fill();
        std::optional<T>* source = nullptr;
        if (a_ && b_) {
            source = (*b_ < *a_) ? &b_ : &a_;
        } else if (a_) {
            source = &a_;
        } else if (b_) {
            source = &b_;
        } else {
            throw NoSuchElementException();
        }
        T result = std::move(**source);
        source->reset();
        return result;
    }

private:
    IteratorPtr<T> first_;
    IteratorPtr<T> second_;
    std::optional<T> a_;
    std::optional<T> b_;
    bool aDone_ = false;
    bool bDone_ = false;

    /** Makes sure each head slot holds its next element, unless that source is exhausted. */
    void fill() {
        if (!a_ && !aDone_) {
            if (first_->hasNext()) {
                a_ = first_->next();
            } else {
                aDone_ = true;
            }
        }
        if (!b_ && !bDone_) {
            if (second_->hasNext()) {
                b_ = second_->next();
            } else {
                bDone_ = true;
            }
        }
    }
};

}  // namespace

/**
 * Returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer merge, with the
 * "pointers" being the iterators themselves). Each next() returns the smaller of the two heads and
 * advances only that iterator (on the following call), so the inputs are consumed lazily, one element at a
 * time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On equal heads the first
 * iterator's element comes first (stable). When one iterator ends, the rest of the other is passed through.
 * Nothing is read from either source until the result is first queried.
 *
 * The result takes ownership of both sources; a null (empty) pointer throws std::invalid_argument (Java's
 * NullPointerException).
 *
 * Time Complexity: O(n + m) total, O(1) per element produced
 * Space Complexity: O(1)
 */
template <Comparable T>
IteratorPtr<T> mergeIterators(IteratorPtr<T> first, IteratorPtr<T> second) {
    if (!first) {
        throw std::invalid_argument("first");
    }
    if (!second) {
        throw std::invalid_argument("second");
    }
    return std::make_unique<MergedIterator<T>>(std::move(first), std::move(second));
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

/** Java's List<Integer>.toString(): [1, 2, 3]. */
static std::string fmt(const Ints& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

/** Equal when the numbers are equal; the tag only shows which source an element came from. */
struct Tagged {
    int32_t n;
    std::string tag;

    bool operator<(const Tagged& other) const { return n < other.n; }
};

/** Java's record toString: Tagged[n=1, tag=a]. */
static std::string fmt(const std::vector<Tagged>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("Tagged[n={}, tag={}]", items[i].n, items[i].tag);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

/** Iterator over a copy of a list (Java's List.of(...).iterator()). */
template <typename T>
class ListIterator final : public Iterator<T> {
public:
    explicit ListIterator(std::vector<T> values) : values_(std::move(values)) {}

    bool hasNext() override { return index_ < values_.size(); }

    T next() override {
        if (!hasNext()) {
            throw NoSuchElementException();
        }
        return values_[index_++];
    }

private:
    std::vector<T> values_;
    size_t index_ = 0;
};

template <typename T>
static IteratorPtr<T> iteratorOf(std::vector<T> values) {
    return std::make_unique<ListIterator<T>>(std::move(values));
}

/** Lazy arithmetic progression start, start + step, ... below stop (stop = INT32_MAX for "infinite"). */
class Range final : public Iterator<int32_t> {
public:
    Range(int32_t start, int32_t stop, int32_t step, int32_t* pulled)
        : step_(step), stop_(stop), pulled_(pulled), current_(start) {}

    bool hasNext() override { return current_ < stop_; }

    int32_t next() override {
        if (!hasNext()) {
            throw NoSuchElementException();
        }
        if (pulled_ != nullptr) {
            ++*pulled_;
        }
        const int32_t value = current_;
        current_ = static_cast<int32_t>(static_cast<uint32_t>(current_) + static_cast<uint32_t>(step_));
        return value;
    }

private:
    int32_t step_;
    int32_t stop_;
    int32_t* pulled_;
    int32_t current_;
};

static IteratorPtr<int32_t> range(int32_t start, int32_t stop, int32_t step, int32_t* pulled = nullptr) {
    return std::make_unique<Range>(start, stop, step, pulled);
}

template <typename T>
static std::vector<T> drain(Iterator<T>& iterator) {
    std::vector<T> out;
    while (iterator.hasNext()) {
        out.push_back(iterator.next());
    }
    return out;
}

template <typename T>
static std::vector<T> drain(const IteratorPtr<T>& iterator) {
    return drain(*iterator);
}

static IteratorPtr<int32_t> it(std::initializer_list<int32_t> values) {
    return iteratorOf<int32_t>(Ints(values));
}

static Ints randomSorted(JavaRandom& rng) {
    Ints values;
    const int length = rng.nextInt(16);
    for (int i = 0; i < length; i++) {
        values.push_back(rng.nextInt(41) - 20);
    }
    std::stable_sort(values.begin(), values.end());
    return values;
}

int main() {
    const Ints promptResult = drain(mergeIterators<int32_t>(it({5, 10, 15}), it({3, 8, 9})));
    check(1, promptResult == Ints{3, 5, 8, 9, 10, 15}, "prompt example | Got: " + fmt(promptResult));

    struct MergeCase {
        Ints first;
        Ints second;
        Ints expected;
    };
    const std::vector<MergeCase> cases = {
        {{}, {}, {}},
        {{1}, {}, {1}},
        {{}, {2}, {2}},
        {{1, 2}, {3, 4}, {1, 2, 3, 4}},
        {{3, 4}, {1, 2}, {1, 2, 3, 4}},
        {{1, 1}, {1}, {1, 1, 1}},
        {{1, 3, 5, 7}, {2}, {1, 2, 3, 5, 7}},
        {{0, 0}, {-1, 0}, {-1, 0, 0, 0}},
    };
    int number = 1;
    for (const MergeCase& c : cases) {
        number++;
        const Ints result = drain(mergeIterators<int32_t>(iteratorOf(c.first), iteratorOf(c.second)));
        check(number, result == c.expected,
              std::format("{} + {} | Expected: {}, Got: {}", fmt(c.first), fmt(c.second), fmt(c.expected),
                          fmt(result)));
    }

    number++;
    const IteratorPtr<int32_t> infinite = mergeIterators<int32_t>(
        range(0, std::numeric_limits<int32_t>::max(), 2), range(1, std::numeric_limits<int32_t>::max(), 2));
    Ints firstTen;
    for (int i = 0; i < 10; i++) {
        firstTen.push_back(infinite->next());
    }
    check(number, firstTen == Ints{0, 1, 2, 3, 4, 5, 6, 7, 8, 9},
          "two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: " + fmt(firstTen));

    number++;
    int32_t pulledA = 0;
    int32_t pulledB = 0;
    const IteratorPtr<int32_t> merged =
        mergeIterators<int32_t>(range(0, 1000, 2, &pulledA), range(1, 1000, 2, &pulledB));
    Ints taken;
    for (int i = 0; i < 5; i++) {
        taken.push_back(merged->next());
    }
    const int32_t totalPulled = pulledA + pulledB;
    check(number, taken == Ints{0, 1, 2, 3, 4} && totalPulled <= 7,
          std::format("after taking 5 items only {} source elements were read (nothing is loaded up front)",
                      totalPulled));

    number++;
    const std::vector<Tagged> ties = drain(mergeIterators<Tagged>(
        iteratorOf<Tagged>({Tagged{1, "a"}, Tagged{2, "a"}}), iteratorOf<Tagged>({Tagged{1, "b"}, Tagged{2, "b"}})));
    const Ints keyed = drain(mergeIterators<int32_t>(it({1, 2}), it({1, 2})));
    check(number,
          keyed == Ints{1, 1, 2, 2} && ties.size() == 4 && ties[0].tag == "a" && ties[1].tag == "b" &&
              ties[2].tag == "a" && ties[3].tag == "b",
          "equal values keep the first iterator's element first (stable) | Got: " + fmt(ties));

    number++;
    JavaRandom rng(172);
    int bad = 0;
    for (int round = 0; round < 1000; round++) {
        const Ints a = randomSorted(rng);
        const Ints b = randomSorted(rng);
        Ints expected = a;
        expected.insert(expected.end(), b.begin(), b.end());
        std::stable_sort(expected.begin(), expected.end());
        if (drain(mergeIterators<int32_t>(iteratorOf(a), iteratorOf(b))) != expected) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random sorted inputs equal sorted(a + b) | Bad: {}", bad));

    number++;
    const std::vector<std::string> words = drain(mergeIterators<std::string>(
        iteratorOf<std::string>({"apple", "melon"}), iteratorOf<std::string>({"banana", "cherry", "zebra"})));
    check(number, words == std::vector<std::string>{"apple", "banana", "cherry", "melon", "zebra"},
          "works for any comparable items, e.g. strings | Got: " + fmt(words));

    number++;
    const int32_t n = 300000;
    const IteratorPtr<int32_t> streamed = mergeIterators<int32_t>(range(0, n, 2), range(1, n, 2));
    int32_t total = 0;
    int32_t previous = -1;
    bool sortedStream = true;
    while (streamed->hasNext()) {
        const int32_t value = streamed->next();
        sortedStream = sortedStream && value > previous;
        previous = value;
        total++;
    }
    check(number, total == n && sortedStream, std::format("{} elements streamed through without building a list", n));

    // Extra (Java): an exhausted merge throws NoSuchElementException and null sources are rejected.
    number++;
    const IteratorPtr<int32_t> small = mergeIterators<int32_t>(it({1}), it({}));
    small->next();
    bool exhaustedThrows = false;
    try {
        small->next();
    } catch (const NoSuchElementException&) {
        exhaustedThrows = true;
    }
    bool nullRejected = false;
    try {
        mergeIterators<int32_t>(nullptr, it({}));
    } catch (const std::invalid_argument&) {
        nullRejected = true;
    }
    check(number, exhaustedThrows && nullRejected && !small->hasNext(),
          "next() on an exhausted merge throws NoSuchElementException; null sources throw NullPointerException");

    return failures > 0 ? 1 : 0;
}
