/*
 * This problem was asked by Stripe.
 *
 * reduce (also known as fold) is a function that takes in an array, a
 * combining function, and an initial value and builds up a result by calling
 * the combining function on each element of the array, left to right. For
 * example, we can write sum() in terms of reduce:
 *
 * static int add(int a, int b) {
 *     return a + b;
 * }
 *
 * static int sum(List<Integer> lst) {
 *     return reduce(lst, CustomReduce::add, 0);
 * }
 *
 * This should call add on the initial value with the first element of the
 * array, and then the result of that with the second element of the array,
 * and so on until we reach the end, when we return the sum of the array.
 *
 * Implement your own version of reduce
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <iterator>
#include <numeric>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>
#include <optional>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Folds {@code items} from left to right: result = combine(result, item) for each item, starting from
 * {@code initial}. The argument order is the prompt's: (array, combining function, initial value). The
 * initial value may be empty/null (it is a perfectly good starting value), because "no initial value" is the
 * separate two-argument overload.
 *
 * {@code items} may be any range, including a one-shot one; it is read exactly once.
 *
 * Time Complexity: O(n) calls to combine
 * Space Complexity: O(1) besides the result
 */
template <typename Range, typename Combine, typename R>
static R reduce(const Range& items, Combine combine, R initial) {
    R result = std::move(initial);
    for (const auto& item : items) {
        result = combine(std::move(result), item);
    }
    return result;
}

/**
 * Version without an initial value: the first item is the starting value and the fold begins with the
 * second (so a single-item input returns that item, untouched, and {@code combine} is never called). An
 * empty input has nothing to return and throws NoSuchElementException (Python raised TypeError, as
 * functools.reduce does).
 *
 * Time Complexity: O(n) calls to combine
 * Space Complexity: O(1) besides the result
 */
template <typename Range, typename Combine>
static auto reduce(const Range& items, Combine combine) {
    using T = std::decay_t<decltype(*std::begin(items))>;
    auto iterator = std::begin(items);
    auto last = std::end(items);
    if (iterator == last) {
        throw NoSuchElementException("reduce() of empty iterable with no initial value");
    }
    T result = *iterator;
    ++iterator;
    while (iterator != last) {
        result = combine(std::move(result), *iterator);
        ++iterator;
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString form: [a, b, c]
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

/**
 * Deterministic generator with the exact algorithm of java.util.Random (48-bit LCG), so the seeded stream
 * is identical to the Java test's.
 */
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

static int32_t add(int32_t a, int32_t b) {
    return static_cast<int32_t>(static_cast<uint32_t>(a) + static_cast<uint32_t>(b));   // Java int wraps
}

static int32_t total(const std::vector<int32_t>& lst) {
    return reduce(lst, add, int32_t{0});
}

/**
 * An iterable that can be traversed only once, like a Python generator: every iterator shares one cursor
 * stored in the owner, so a second pass finds it already exhausted.
 */
class OneShot {
public:
    struct Sentinel {};

    class Iterator {
    public:
        explicit Iterator(OneShot* owner) : owner_(owner) {}
        const int32_t& operator*() const { return owner_->values_[owner_->position_]; }
        Iterator& operator++() {
            ++owner_->position_;
            return *this;
        }
        bool operator==(const Sentinel&) const { return owner_->position_ >= owner_->values_.size(); }

    private:
        OneShot* owner_;
    };

    explicit OneShot(std::vector<int32_t> values) : values_(std::move(values)) {}
    Iterator begin() { return Iterator(this); }
    Sentinel end() { return {}; }

private:
    std::vector<int32_t> values_;
    std::size_t position_ = 0;
};

// reduce() takes const Range&; a const OneShot would not be traversable, so give it a const view.
class OneShotView {
public:
    explicit OneShotView(OneShot& source) : source_(source) {}
    OneShot::Iterator begin() const { return source_.begin(); }
    OneShot::Sentinel end() const { return source_.end(); }

private:
    OneShot& source_;
};

template <typename E, typename F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

int main() {
    check(1, total({1, 2, 3, 4}) == 10 && total({}) == 0, "the prompt's sum() in terms of reduce, including the empty list");

    std::vector<std::string> calls;
    reduce(std::vector<int32_t>{1, 2, 3},
           [&calls](int32_t a, int32_t b) {
               calls.push_back(std::format("({}, {})", a, b));
               return add(a, b);
           },
           int32_t{100});
    check(2, calls == std::vector<std::string>{"(100, 1)", "(101, 2)", "(103, 3)"},
          "combine is called on the running result and each element, left to right | Got: " + fmt(calls));

    check(3,
          reduce(std::vector<int32_t>{1, 2, 3, 4}, [](int32_t a, int32_t b) { return a * b; }) == 24 &&
              reduce(std::vector<int32_t>{7}, add) == 7,
          "no initial value: the first element starts the fold, and a single element is returned as is");

    if (throwsAs<NoSuchElementException>([] { reduce(std::vector<int32_t>{}, add); })) {
        check(4, true, "an empty input with no initial value raises NoSuchElementException");
    } else {
        check(4, false, "empty with no initial | Expected: NoSuchElementException");
    }

    check(5, reduce(std::vector<std::string>{}, [](const std::string& a, const std::string& b) { return a + b; },
                    std::string("start")) == "start",
          "an empty input returns the initial value");

    using IntList = std::vector<int32_t>;
    IntList concatenated = reduce(std::vector<IntList>{{1}, {2}, {3}},
                                  [](IntList acc, const IntList& x) {
                                      IntList joined = std::move(acc);
                                      joined.insert(joined.end(), x.begin(), x.end());
                                      return joined;
                                  },
                                  IntList{});
    check(6,
          reduce(std::vector<std::string>{"a", "b", "c"}, [](const std::string& a, const std::string& b) { return a + b; },
                 std::string()) == "abc" &&
              concatenated == IntList{1, 2, 3},
          "works for strings and lists, in order (concatenation is not commutative)");

    IntList squares = reduce(IntList{1, 2, 3},
                             [](IntList acc, int32_t x) {
                                 acc.push_back(x * x);
                                 return acc;
                             },
                             IntList{});
    check(7,
          squares == IntList{1, 4, 9} &&
              reduce(IntList{3, 1, 2}, [](int32_t a, int32_t b) { return a > b ? a : b; }, int32_t{0}) == 3,
          "an accumulator of a different type than the elements (build a list of squares)");

    std::optional<int32_t> noneStart;   // Java: Integer noneStart = null
    std::optional<int32_t> sumFromNone = reduce(
        IntList{1, 2},
        [](std::optional<int32_t> acc, int32_t x) { return std::optional<int32_t>((acc ? *acc : 0) + x); },
        noneStart);
    check(8, sumFromNone.has_value() && *sumFromNone == 3,
          "null is a valid initial value (it is not confused with 'no initial value')");

    OneShot oneShot({1, 2, 3, 4});
    IntList range(5);
    std::iota(range.begin(), range.end(), 0);   // IntStream.range(0, 5)
    check(9,
          reduce(OneShotView(oneShot), add, int32_t{0}) == 10 && reduce(range, add) == 10 &&
              reduce(std::set<int32_t>{5, 6}, add, int32_t{0}) == 11,
          "one-shot iterables, ranges and sets work (read once)");

    JavaRandom rng(149);
    int bad = 0;
    for (int round = 0; round < 1000; ++round) {
        IntList values;
        int32_t size = rng.nextInt(13);
        for (int32_t i = 0; i < size; ++i) {
            values.push_back(rng.nextInt(101) - 50);
        }
        int32_t initial = rng.nextInt(11) - 5;
        // not associative: order matters; the oracle is a plain left-to-right loop
        int32_t oracleWithInitial = initial;
        for (int32_t v : values) {
            oracleWithInitial = oracleWithInitial - v;
        }
        bool mismatch = reduce(values, [](int32_t a, int32_t b) { return a - b; }, initial) != oracleWithInitial;
        if (!values.empty()) {
            int32_t oracleNoInitial = values[0];
            for (std::size_t i = 1; i < values.size(); ++i) {
                oracleNoInitial = oracleNoInitial - values[i];
            }
            mismatch = mismatch || reduce(values, [](int32_t a, int32_t b) { return a - b; }) != oracleNoInitial;
        }
        if (mismatch) {
            ++bad;
        }
    }
    check(10, bad == 0,
          std::format("1000 seeded random lists agree with a plain loop using subtraction "
                      "(which exposes any ordering mistake) | Bad: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
