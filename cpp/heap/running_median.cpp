/*
 * This problem was asked by Microsoft.
 *
 * Compute the running median of a sequence of numbers. That is, given a
 * stream of numbers, print out the median of the list so far on each new
 * element.
 *
 * Recall that the median of an even-numbered list is the average of the
 * two middle numbers.
 *
 * For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
 * should print out:
 *
 * 2
 * 1.5
 * 2
 * 3.5
 * 2
 * 2
 * 2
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
#include <stdexcept>
#include <string>
#include <vector>

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

class RunningMedian {
public:
    /**
     * Pushes the number through the lower half into the upper half, then moves one element back if the upper half
     * became larger, so the lower half always holds the same number of elements as the upper half or one more.
     *
     * <p>Time Complexity: O(log n) per insertion
     * <p>Space Complexity: O(n) total across all insertions
     */
    void insert(int32_t num) {
        low_.push(num);
        high_.push(low_.top());
        low_.pop();

        if (high_.size() > low_.size()) {
            low_.push(high_.top());
            high_.pop();
        }
    }

    /**
     * Median of everything inserted so far: the middle element, or the average of the two middle elements for an
     * even count (a whole-valued double such as 2.0 where Python returns the int 2). Throws
     * NoSuchElementException when nothing was inserted (Python raises IndexError).
     *
     * <p>Time Complexity: O(1)
     */
    double median() const {
        if (low_.empty()) {
            throw NoSuchElementException("no numbers inserted yet");
        }
        if (low_.size() > high_.size()) {
            return low_.top();
        }
        const int64_t total = static_cast<int64_t>(low_.top()) + high_.top();
        return static_cast<double>(total) / 2.0;
    }

    static std::vector<double> runningMedians(const std::vector<int32_t>& stream) {
        RunningMedian rm;
        std::vector<double> medians(stream.size());
        for (size_t i = 0; i < stream.size(); i++) {
            rm.insert(stream[i]);
            medians[i] = rm.median();
        }
        return medians;
    }

private:
    // Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
    // Comparators are used instead of negating values, so INT32_MIN is safe.
    std::priority_queue<int32_t> low_;
    std::priority_queue<int32_t, std::vector<int32_t>, std::greater<int32_t>> high_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Double.toString: 2.0, 1.5, -2.147483648E9 (scientific outside [1e-3, 1e7)). */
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
    if (magnitude >= 1e-3 && magnitude < 1e7) {
        std::string text = std::format("{}", value);
        if (text.find('.') == std::string::npos) {
            text += ".0";
        }
        return text;
    }
    char buffer[64];
    const auto result = std::to_chars(buffer, buffer + sizeof buffer, value, std::chars_format::scientific);
    const std::string text(buffer, result.ptr);
    const size_t e = text.find('e');
    std::string mantissa = text.substr(0, e);
    if (mantissa.find('.') == std::string::npos) {
        mantissa += ".0";
    }
    return mantissa + "E" + std::to_string(std::stoi(text.substr(e + 1)));
}

/** Java's Arrays.toString for double[]. */
static std::string fmt(const std::vector<double>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += javaDouble(values[i]);
    }
    return out + "]";
}

/** Java's Arrays.toString for int[]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> streams = {{2, 1, 5, 7, 2, 0, 5}, {5}, {1, 2}, {3, 1, 2}};
    const std::vector<std::vector<double>> expecteds = {{2, 1.5, 2, 3.5, 2, 2, 2}, {5}, {1, 1.5}, {3, 2, 2}};
    int number = 0;
    for (size_t i = 0; i < streams.size(); i++) {
        number++;
        const std::vector<double> result = RunningMedian::runningMedians(streams[i]);
        // The Python test also compares int-vs-float types; here values are compared exactly (halves are
        // exactly representable in a double).
        check(number, result == expecteds[i], "Input: " + fmt(streams[i]) + " | Expected: " + fmt(expecteds[i])
                                                  + ", Got: " + fmt(result));
    }

    number++;
    bool emptyFails = false;
    try {
        RunningMedian().median();
    } catch (const NoSuchElementException&) {
        emptyFails = true;
    }
    check(number, emptyFails, "median() with nothing inserted raises NoSuchElementException");

    number++;
    const int32_t minInt = std::numeric_limits<int32_t>::min();
    const int32_t maxInt = std::numeric_limits<int32_t>::max();
    const std::vector<double> extremes = RunningMedian::runningMedians({minInt, maxInt, maxInt, minInt});
    const std::vector<double> expectedExtremes = {static_cast<double>(minInt), -0.5, static_cast<double>(maxInt), -0.5};
    check(number, extremes == expectedExtremes,
          "extreme int values neither overflow nor mis-order | Got: " + fmt(extremes));

    number++;
    Random rng(33);
    int bad = 0;
    for (int round = 0; round < 300; round++) {
        std::vector<int32_t> stream(static_cast<size_t>(1 + rng.nextInt(40)));
        for (int32_t& value : stream) {
            value = rng.nextInt(41) - 20;
        }
        const std::vector<double> result = RunningMedian::runningMedians(stream);
        for (size_t i = 0; i < stream.size(); i++) {
            std::vector<int32_t> prefix(stream.begin(), stream.begin() + static_cast<std::ptrdiff_t>(i + 1));
            std::sort(prefix.begin(), prefix.end());
            const double expected = prefix.size() % 2 == 1
                                        ? prefix[prefix.size() / 2]
                                        : (prefix[prefix.size() / 2 - 1] + prefix[prefix.size() / 2]) / 2.0;
            if (result[i] != expected) {
                bad++;
            }
        }
    }
    check(number, bad == 0, std::format("300 seeded random streams match sorting every prefix | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
