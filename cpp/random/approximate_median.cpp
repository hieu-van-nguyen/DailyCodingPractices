/*
 * This problem was asked by Dropbox.
 *
 * Create an algorithm to efficiently compute the approximate median of a list
 * of numbers.
 *
 * More precisely, given an unordered list of N numbers, find an element whose
 * rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
 * less than O(N) time.
 */

#include <algorithm>
#include <array>
#include <charconv>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <random>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Java's 48-bit LCG java.util.Random (only the parts this file needs), so seeded runs match Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); (the sum wraps in Java)
            int32_t u = r;
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                        + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Seed for an unseeded ("fresh") generator, like Java's new Random(). */
static int64_t freshSeed() {
    std::random_device device;
    return static_cast<int64_t>((static_cast<uint64_t>(device()) << 32) | device());
}

/**
 * How many random elements to sample so that the sample's median fails to land in the middle half of the data
 * with probability at most {@code failureProbability}.
 *
 * <p>A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
 * elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
 * exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
 * 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
 * all. The result is rounded up to an odd number so the sample has a single middle element.
 *
 * <p>The probability must be strictly between 0 and 1 (NaN included), otherwise std::invalid_argument
 * (Java: IllegalArgumentException).
 */
static int32_t sampleSize(double failureProbability) {
    if (!(failureProbability > 0 && failureProbability < 1)) {
        throw std::invalid_argument("failureProbability must be strictly between 0 and 1");
    }
    auto size = static_cast<int32_t>(std::ceil(8 * std::log(2 / failureProbability)));
    return size % 2 == 0 ? size + 1 : size;
}

/**
 * Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
 * sample. With the sample size from sampleSize the returned element's rank is between N/4 and 3N/4
 * with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
 * reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
 * pass over everything) cannot be.
 *
 * <p>If the list is no longer than the sample would be, the exact (lower) median is returned instead
 * (sampling would not save anything). The list is never modified. {@code rng} supplies the random positions
 * (a seeded JavaRandom gives reproducible runs). The list must not be empty (std::invalid_argument).
 *
 * <p>{@code List} is anything with value_type, size() and operator[] (a std::vector, or the counting wrapper
 * in the tests); T must be comparable with operator<.
 *
 * <p>Time Complexity: O(s log s) with s the sample size: independent of N
 * <p>Space Complexity: O(s)
 */
template <typename List>
static typename List::value_type approximateMedian(const List& numbers, double failureProbability, JavaRandom& rng) {
    using T = typename List::value_type;
    auto n = static_cast<int32_t>(numbers.size());
    if (n == 0) {
        throw std::invalid_argument("cannot take the median of an empty list");
    }
    int32_t size = sampleSize(failureProbability);
    if (n <= size) {
        std::vector<T> copy;
        copy.reserve(static_cast<size_t>(n));
        for (size_t i = 0; i < numbers.size(); i++) {
            copy.push_back(numbers[i]);
        }
        std::stable_sort(copy.begin(), copy.end());
        return copy[static_cast<size_t>((n - 1) / 2)];
    }
    std::vector<T> sample;
    sample.reserve(static_cast<size_t>(size));
    for (int32_t i = 0; i < size; i++) {
        sample.push_back(numbers[static_cast<size_t>(rng.nextInt(n))]);
    }
    std::stable_sort(sample.begin(), sample.end());
    return sample[static_cast<size_t>(size / 2)];
}

/** Default failure probability of one in a million, with a caller-supplied (e.g. seeded) generator. */
template <typename List>
static typename List::value_type approximateMedian(const List& numbers, JavaRandom& rng) {
    return approximateMedian(numbers, 1e-6, rng);
}

/** Uses the default failure probability of one in a million and a fresh generator. */
template <typename List>
static typename List::value_type approximateMedian(const List& numbers) {
    JavaRandom rng(freshSeed());
    return approximateMedian(numbers, 1e-6, rng);
}

/**
 * The positions (1-based, in sorted order) that {@code value} can occupy: from (count of smaller elements + 1)
 * to (count of elements <= value), returned as {low, high}. With ties an element covers several ranks; it
 * counts as "in the middle half" if any of them is.
 */
template <typename T>
static std::array<int32_t, 2> rankRange(const std::vector<T>& numbers, const T& value) {
    int32_t smaller = 0;
    int32_t atMost = 0;
    for (const T& x : numbers) {
        if (x < value) {
            smaller++;
        }
        if (!(value < x)) {
            atMost++;
        }
    }
    return {smaller + 1, atMost};
}

/** True if some rank of {@code value} lies in [N/4, 3N/4]. */
template <typename T>
static bool isApproximateMedian(const std::vector<T>& numbers, const T& value) {
    std::array<int32_t, 2> range = rankRange(numbers, value);
    auto n = static_cast<int32_t>(numbers.size());
    return range[0] <= static_cast<double>(3 * n) / 4.0 && range[1] >= n / 4.0;
}

// --- Test Suite ---

/** Wraps a list and counts how many elements are read through operator[] (Java: CountingList.get). */
class CountingList {
public:
    using value_type = int32_t;

    explicit CountingList(std::vector<int32_t> data) : data_(std::move(data)) {}

    size_t size() const { return data_.size(); }

    const int32_t& operator[](size_t index) const {
        reads++;
        return data_[index];
    }

    mutable int32_t reads = 0;

private:
    std::vector<int32_t> data_;
};

static std::vector<int32_t> range(int32_t n) {
    std::vector<int32_t> list;
    list.reserve(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; i++) {
        list.push_back(i);
    }
    return list;
}

/** Collections.shuffle(list, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
static void shuffle(std::vector<int32_t>& list, JavaRandom& rng) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; i--) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rng.nextInt(i))]);
    }
}

/** Java's Double.toString: shortest round-trip digits, plain notation for 1e-3 <= |d| < 1e7, else d.dddE<exp>. */
static std::string javaDouble(double d) {
    if (std::isnan(d)) {
        return "NaN";
    }
    if (std::isinf(d)) {
        return d > 0 ? "Infinity" : "-Infinity";
    }
    if (d == 0) {
        return std::signbit(d) ? "-0.0" : "0.0";
    }
    std::array<char, 64> buf{};
    auto res = std::to_chars(buf.data(), buf.data() + buf.size(), std::fabs(d), std::chars_format::scientific);
    std::string s(buf.data(), res.ptr);
    size_t e = s.find('e');
    int exp = std::stoi(s.substr(e + 1));
    std::string digits;
    for (char c : s.substr(0, e)) {
        if (c != '.') {
            digits += c;
        }
    }
    std::string out = d < 0 ? "-" : "";
    if (exp >= -3 && exp < 7) {
        if (exp >= 0) {
            size_t intLen = static_cast<size_t>(exp) + 1;
            std::string whole = digits.substr(0, std::min(intLen, digits.size()));
            whole.append(intLen - whole.size(), '0');
            std::string frac = digits.size() > intLen ? digits.substr(intLen) : "0";
            out += whole + "." + frac;
        } else {
            out += "0." + std::string(static_cast<size_t>(-exp - 1), '0') + digits;
        }
    } else {
        out += digits.substr(0, 1) + "." + (digits.size() > 1 ? digits.substr(1) : "0") + "E" + std::to_string(exp);
    }
    return out;
}

/** Java-style list text: [a, b, c]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        out += (i > 0 ? ", " : "") + std::to_string(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<double>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        out += (i > 0 ? ", " : "") + javaDouble(values[i]);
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
    const std::vector<double> ps = {0.5, 0.1, 1e-3, 1e-6, 1e-12};
    std::vector<int32_t> sizes;
    bool sortedOdd = true;
    for (double p : ps) {
        sizes.push_back(sampleSize(p));
    }
    for (size_t i = 0; i < sizes.size(); i++) {
        sortedOdd = sortedOdd && sizes[i] % 2 == 1 && (i == 0 || sizes[i - 1] <= sizes[i]);
    }
    check(1, sizes[3] == 117 && sortedOdd,
          "the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: "
              + fmt(sizes));

    check(2, approximateMedian(std::vector<int32_t>{5}) == 5 && approximateMedian(std::vector<int32_t>{3, 1, 2}) == 2
                 && approximateMedian(std::vector<int32_t>{4, 1, 3, 2}) == 2,
          "short lists get the exact (lower) median");

    bool raised = false;
    try {
        approximateMedian(std::vector<int32_t>{});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(3, raised, "an empty list raises IllegalArgumentException");

    std::vector<double> errors;
    for (double p : {0.0, 1.0, -0.5, 2.0, std::numeric_limits<double>::quiet_NaN()}) {
        try {
            sampleSize(p);
            errors.push_back(p);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(4, errors.empty(),
          "a failure probability outside (0, 1) raises IllegalArgumentException | Accepted: " + fmt(errors));

    JavaRandom rng(134);
    std::vector<int32_t> numbers = range(10'000);
    shuffle(numbers, rng);
    const std::vector<int32_t> original = numbers;
    int32_t misses5 = 0;
    for (int32_t i = 0; i < 2000; i++) {
        if (!isApproximateMedian(numbers, approximateMedian(numbers, rng))) {
            misses5++;
        }
    }
    check(5, misses5 == 0 && numbers == original,
          std::format("2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in "
                      "[N/4, 3N/4] ({} misses), and the list is untouched",
                      misses5));

    // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
    const double loose = 0.2;
    const int32_t trials = 4000;
    int32_t misses = 0;
    for (int32_t i = 0; i < trials; i++) {
        if (!isApproximateMedian(numbers, approximateMedian(numbers, loose, rng))) {
            misses++;
        }
    }
    double missRate = static_cast<double>(misses) / trials;
    check(6, missRate <= loose,
          std::format("with the failure bound loosened to {} ({} samples) the measured miss rate {:.4f}"
                      " stays within the promised bound",
                      javaDouble(loose), sampleSize(loose), missRate));

    CountingList small(range(10'000));
    CountingList large(range(2'000'000));
    approximateMedian(small, rng);
    approximateMedian(large, rng);
    check(7, small.reads == large.reads && large.reads == sampleSize(1e-6),
          std::format("the number of elements read does not depend on N: {} reads for 10000 elements and {} for 2 million",
                      small.reads, large.reads));

    std::vector<int32_t> skewed(9'000, 0);
    for (int32_t v = 1; v < 1'001; v++) {   // range(1001).subList(1, 1001)
        skewed.push_back(v);
    }
    shuffle(skewed, rng);
    bool ok = true;
    for (int32_t i = 0; i < 300; i++) {
        ok = isApproximateMedian(skewed, approximateMedian(skewed, rng)) && ok;
    }
    check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half");

    std::vector<int32_t> sortedInput = range(100'000);
    ok = true;
    for (int32_t i = 0; i < 300; i++) {
        ok = isApproximateMedian(sortedInput, approximateMedian(sortedInput, rng)) && ok;
    }
    check(9, ok, "already-sorted input works as well (the sampling is random, not positional)");

    ok = rankRange(std::vector<int32_t>{1, 2, 2, 2, 5}, 2) == std::array<int32_t, 2>{2, 4}
         && !isApproximateMedian(range(8), 0) && isApproximateMedian(range(8), 3);
    check(10, ok,
          "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers "
          "(rank 1 < N/4 = 2) is not an approximate median");

    return failures > 0 ? 1 : 0;
}
