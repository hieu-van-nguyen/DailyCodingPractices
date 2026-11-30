/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
 *
 * For example, given the following array and k = 3:
 *
 * [-1, 5, 13, 8, 2, 3, 3, 1]
 * Your function should print out the following:
 *
 * 5 <- median of [-1, 5, 13]
 * 8 <- median of [5, 13, 8]
 * 8 <- median of [13, 8, 2]
 * 3 <- median of [8, 2, 3]
 * 3 <- median of [2, 3, 3]
 * 3 <- median of [3, 3, 1]
 * Recall that the median of an even-sized list is the average of the two middle numbers.
 */

#include <algorithm>
#include <charconv>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

/** Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes). */
struct Window {
    std::priority_queue<double> low;                                                      // max-heap: smaller half
    std::priority_queue<double, std::vector<double>, std::greater<double>> high;          // min-heap: larger half
    std::unordered_map<double, int32_t> delayed;
    int32_t lowSize = 0;
    int32_t highSize = 0;

    template <typename Heap>
    void prune(Heap& heap) {
        while (!heap.empty()) {
            const auto it = delayed.find(heap.top());
            if (it == delayed.end() || it->second <= 0) {
                break;
            }
            --it->second;
            heap.pop();
        }
    }

    void rebalance() {
        if (lowSize > highSize + 1) {
            const double moved = low.top();
            low.pop();
            high.push(moved);
            --lowSize;
            ++highSize;
            prune(low);
        } else if (lowSize < highSize) {
            const double moved = high.top();
            high.pop();
            low.push(moved);
            --highSize;
            ++lowSize;
            prune(high);
        }
    }

    void add(double value) {
        if (low.empty() || value <= low.top()) {
            low.push(value);
            ++lowSize;
        } else {
            high.push(value);
            ++highSize;
        }
        rebalance();
    }

    void remove(double value) {
        ++delayed[value];
        if (value <= low.top()) {
            --lowSize;
            if (value == low.top()) {
                prune(low);
            }
        } else {
            --highSize;
            if (!high.empty() && value == high.top()) {
                prune(high);
            }
        }
        rebalance();
    }
};

double median(const Window& w, int32_t k) {
    return k % 2 == 1 ? w.low.top() : (w.low.top() + w.high.top()) / 2;
}

}  // namespace

/**
 * Two heaps hold the current window: {@code low} is a max-heap with the smaller half and {@code high} a
 * min-heap with the larger half, kept so that low has either as many items as high or one more. The median
 * is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds the new
 * element to the right heap, removes the old one and rebalances. Removing from the middle of a heap is
 * O(k), so removal is LAZY: the outgoing value is only recorded in a {@code delayed} counter and its stale
 * entry is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately
 * as counts of live (non-delayed) items. Each element is pushed and popped at most once.
 *
 * <p>Returns the vector of medians as doubles (an odd-size window gives the element itself, an even-size one
 * the average of the two middle values). k must be positive ({@code std::invalid_argument} otherwise);
 * if k is larger than the array the result is empty. NaN values are rejected with
 * {@code std::invalid_argument} (they have no order); -0.0 is treated as 0.0.
 *
 * <p>Time Complexity: O(n log k)
 * <p>Space Complexity: O(k) live items, plus stale entries awaiting removal
 */
static std::vector<double> slidingWindowMedians(const std::vector<double>& arr, int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be a positive integer");
    }
    const size_t n = arr.size();
    std::vector<double> values(n);
    for (size_t i = 0; i < n; ++i) {
        if (std::isnan(arr[i])) {
            throw std::invalid_argument("values must not be NaN");
        }
        values[i] = arr[i] + 0.0;           // turns -0.0 into 0.0 so equal values hash and compare alike
    }
    const auto window = static_cast<size_t>(k);
    if (window > n) {
        return {};
    }

    Window w;
    for (size_t i = 0; i < window; ++i) {
        w.add(values[i]);
    }
    std::vector<double> result(n - window + 1);
    result[0] = median(w, k);
    for (size_t i = window; i < n; ++i) {
        w.add(values[i]);
        w.remove(values[i - window]);
        result[i - window + 1] = median(w, k);
    }
    return result;
}

/** Convenience overload for int arrays. */
static std::vector<double> slidingWindowMedians(const std::vector<int32_t>& arr, int32_t k) {
    return slidingWindowMedians(std::vector<double>(arr.begin(), arr.end()), k);
}

/** Java's Double.toString: 1.0, 2.5, 1.0E10, 1.0E-5, NaN, Infinity. */
static std::string javaDouble(double value) {
    if (std::isnan(value)) {
        return "NaN";
    }
    if (std::isinf(value)) {
        return value > 0 ? "Infinity" : "-Infinity";
    }
    if (value == 0) {
        return std::signbit(value) ? "-0.0" : "0.0";
    }
    const double magnitude = std::fabs(value);
    char buffer[64];
    if (magnitude >= 1e-3 && magnitude < 1e7) {
        const auto res = std::to_chars(buffer, buffer + sizeof buffer, value, std::chars_format::fixed);
        std::string out(buffer, res.ptr);
        if (out.find('.') == std::string::npos) {
            out += ".0";
        }
        return out;
    }
    const auto res = std::to_chars(buffer, buffer + sizeof buffer, value, std::chars_format::scientific);
    const std::string sci(buffer, res.ptr);          // e.g. 2.147483647e+09
    const size_t e = sci.find('e');
    std::string mantissa = sci.substr(0, e);
    if (mantissa.find('.') == std::string::npos) {
        mantissa += ".0";
    }
    const int exponent = std::stoi(sci.substr(e + 1));
    return mantissa + "E" + std::to_string(exponent);
}

static std::string show(double value) {
    return value == std::rint(value) && std::fabs(value) < 1e15 ? std::to_string(static_cast<int64_t>(value))
                                                                : javaDouble(value);
}

static std::string showWindow(const std::vector<double>& arr, size_t start, size_t k) {
    std::string out = "[";
    for (size_t i = start; i < start + k; ++i) {
        out += (i > start ? ", " : "") + show(arr[i]);
    }
    return out + "]";
}

/** Print each median with the window it belongs to, as in the prompt (to the given stream). */
static void printWindowMedians(const std::vector<double>& arr, int32_t k, std::ostream& out = std::cout) {
    const std::vector<double> medians = slidingWindowMedians(arr, k);
    for (size_t start = 0; start < medians.size(); ++start) {
        out << show(medians[start]) << " <- median of " << showWindow(arr, start, static_cast<size_t>(k)) << '\n';
    }
}

static void printWindowMedians(const std::vector<int32_t>& arr, int32_t k, std::ostream& out = std::cout) {
    printWindowMedians(std::vector<double>(arr.begin(), arr.end()), k, out);
}

/** Independent oracle: sort every window. */
static std::vector<double> slidingWindowMediansBySorting(const std::vector<double>& arr, int32_t k) {
    const auto window = static_cast<size_t>(k);
    const size_t count = arr.size() >= window ? arr.size() - window + 1 : 0;
    std::vector<double> result(count);
    for (size_t start = 0; start < count; ++start) {
        std::vector<double> sorted(arr.begin() + static_cast<std::ptrdiff_t>(start),
                                   arr.begin() + static_cast<std::ptrdiff_t>(start + window));
        std::sort(sorted.begin(), sorted.end());
        result[start] = k % 2 == 1 ? sorted[window / 2] : (sorted[window / 2 - 1] + sorted[window / 2]) / 2;
    }
    return result;
}

// --- Test Suite ---

/** Java-style uniform LCG (java.util.Random), so seeds reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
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
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString(double[]) form: [1.0, 2.5]. */
static std::string fmt(const std::vector<double>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += javaDouble(v[i]);
    }
    return out + "]";
}

/** Numeric (not bitwise) equality, so 0.0 and -0.0 compare equal as they do in Python. */
static bool sameValues(const std::vector<double>& a, const std::vector<double>& b) {
    if (a.size() != b.size()) {
        return false;
    }
    for (size_t i = 0; i < a.size(); ++i) {
        if (a[i] != b[i]) {
            return false;
        }
    }
    return true;
}

template <typename... Args>
static std::vector<double> d(Args... values) {
    return std::vector<double>{static_cast<double>(values)...};
}

static bool rejects(const std::vector<double>& values, int32_t k) {
    try {
        slidingWindowMedians(values, k);
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    }
}

int main() {
    const std::vector<int32_t> arr = {-1, 5, 13, 8, 2, 3, 3, 1};
    const std::vector<double> result = slidingWindowMedians(arr, 3);
    check(1, sameValues(result, d(5, 8, 8, 3, 3, 3)),
          "prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: " + fmt(result));

    std::ostringstream buffer;
    printWindowMedians(arr, 3, buffer);
    const std::string expectedOutput =
        "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n"
        "3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n";
    check(2, buffer.str() == expectedOutput, "the printed output matches the prompt line by line");

    constexpr double maxInt = std::numeric_limits<int32_t>::max();
    const std::vector<std::vector<double>> values = {
        d(1, 2, 3, 4), d(1, 2, 3, 4), d(5), d(4, 4, 4, 4), d(1, 2), d(),
        d(maxInt, maxInt), d(1, 3, -1, -3, 5, 3, 6, 7),
    };
    const std::vector<int32_t> ks = {2, 4, 1, 2, 3, 1, 2, 3};
    const std::vector<std::vector<double>> expecteds = {
        d(1.5, 2.5, 3.5), d(2.5), d(5), d(4, 4, 4), d(), d(), d(maxInt), d(1, -1, -1, 3, 5, 6),
    };
    int number = 2;
    for (size_t i = 0; i < values.size(); ++i) {
        ++number;
        const std::vector<double> got = slidingWindowMedians(values[i], ks[i]);
        check(number,
              sameValues(got, expecteds[i]) && sameValues(expecteds[i], slidingWindowMediansBySorting(values[i], ks[i])),
              std::format("{}, k={} | Expected: {}, Got: {}", fmt(values[i]), ks[i], fmt(expecteds[i]), fmt(got)));
    }

    // The Python test also feeds non-integer / non-numeric k; Java's type system rules those out, so the
    // nearest meaningful cases are k below 1 (including Integer.MIN_VALUE) and NaN values.
    ++number;
    const bool allRejected = rejects(d(1, 2, 3), 0) && rejects(d(1, 2, 3), -2) &&
                             rejects(d(1, 2, 3), std::numeric_limits<int32_t>::min()) &&
                             rejects(d(1, std::numeric_limits<double>::quiet_NaN(), 3), 2);
    check(number, allRejected, "k below 1 (and NaN values) raise IllegalArgumentException");

    ++number;
    JavaRandom rng(183);
    int bad = 0;
    for (int round = 0; round < 2000; ++round) {
        std::vector<double> v(static_cast<size_t>(rng.nextInt(26)));
        for (double& value : v) {
            value = rng.nextInt(13) - 6;
        }
        const int32_t k = 1 + rng.nextInt(8);
        if (!sameValues(slidingWindowMedians(v, k), slidingWindowMediansBySorting(v, k))) {
            ++bad;
        }
    }
    check(number, bad == 0,
          std::format("2000 seeded random arrays (many duplicate values) match sorting each window | Bad: {}", bad));

    ++number;
    std::vector<double> floats(300);
    for (double& value : floats) {
        value = rng.nextDouble() * 200 - 100;
    }
    bool ok = true;
    for (const int32_t k : {1, 2, 5, 50, 299, 300}) {
        ok = ok && sameValues(slidingWindowMedians(floats, k), slidingWindowMediansBySorting(floats, k));
    }
    check(number, ok, "floats, window sizes from 1 to the whole array");

    ++number;
    const int32_t n = 100'000;
    std::vector<int32_t> big(static_cast<size_t>(n));
    std::vector<double> bigAsDouble(static_cast<size_t>(n));
    for (size_t i = 0; i < big.size(); ++i) {
        big[i] = static_cast<int32_t>(static_cast<int64_t>(i) * 7919 % 10007);
        bigAsDouble[i] = big[i];
    }
    const std::vector<double> bigResult = slidingWindowMedians(big, 1001);
    const std::vector<double> firstWindow =
        slidingWindowMediansBySorting(std::vector<double>(bigAsDouble.begin(), bigAsDouble.begin() + 1001), 1001);
    const std::vector<double> lastWindow =
        slidingWindowMediansBySorting(std::vector<double>(bigAsDouble.end() - 1001, bigAsDouble.end()), 1001);
    check(number,
          bigResult.size() == static_cast<size_t>(n - 1000) && bigResult.front() == firstWindow[0] &&
              bigResult.back() == lastWindow[0],
          std::format("{} elements with a window of 1001 in O(n log k) (first and last windows checked)", n));

    // Extra (Java): -0.0 and 0.0 are the same value, and a huge k simply gives no windows.
    ++number;
    check(number,
          sameValues(slidingWindowMedians(d(-0.0, 0.0, -0.0, 1.0), 2), d(0, 0, 0.5)) &&
              slidingWindowMedians(d(1, 2, 3), std::numeric_limits<int32_t>::max()).empty(),
          "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians");

    return failures > 0 ? 1 : 0;
}
