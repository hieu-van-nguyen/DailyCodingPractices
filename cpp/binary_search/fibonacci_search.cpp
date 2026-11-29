/*
 * This problem was asked by Netflix.
 *
 * Given a sorted list of integers of length N, determine if an element x is
 * in the list without performing any multiplication, division, or bit-shift
 * operations.
 *
 * Do this in O(log N) time
 */

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java tests exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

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
            while (true) {
                r = u % bound;
                // Java's int arithmetic wraps here; do it unsigned to avoid signed-overflow UB.
                const int32_t probe = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                           + static_cast<uint32_t>(m));
                if (probe >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

using IntUnaryOperator = std::function<int32_t(int32_t)>;

/**
 * Same search over a read-only view: `at` returns the element at an index in [0, length). It lets the
 * tests count how many elements are read.
 */
static int32_t fibonacciSearch(int32_t length, const IntUnaryOperator& at, int32_t x) {
    const int32_t n = length;
    if (n == 0) {
        return -1;
    }

    int64_t fib2 = 0;
    int64_t fib1 = 1;
    int64_t fibM = fib2 + fib1;
    while (fibM < n) {
        fib2 = fib1;
        fib1 = fibM;
        fibM = fib2 + fib1;
    }

    int64_t offset = -1;
    while (fibM > 1) {
        const int32_t probe = static_cast<int32_t>(std::min<int64_t>(offset + fib2, n - 1));
        const int32_t value = at(probe);
        if (value < x) {
            fibM = fib1;
            fib1 = fib2;
            fib2 = fibM - fib1;
            offset = probe;
        } else if (value > x) {
            fibM = fib2;
            fib1 = fib1 - fib2;
            fib2 = fibM - fib1;
        } else {
            return probe;
        }
    }

    if (fib1 != 0 && offset + 1 < n && at(static_cast<int32_t>(offset + 1)) == x) {
        return static_cast<int32_t>(offset + 1);
    }
    return -1;
}

/**
 * Fibonacci search: like binary search, but the probe positions come from Fibonacci numbers, so the interval
 * is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
 * or a shift to find the middle).
 *
 * Let F(k) be the smallest Fibonacci number >= N. Keep three consecutive ones (fibM = F(k), fib1 = F(k-1),
 * fib2 = F(k-2)) and `offset`, the last index known to be smaller than x. Probe index offset + fib2:
 *  - value < x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
 *    window down by one, offset = probe;
 *  - value > x: the target lies before the probe, in F(k-2) slots: step the window down by two;
 *  - equal: found.
 * The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
 * probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
 * (offset + 1), so it is tested separately.
 *
 * Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
 * and - on integers.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
static int32_t fibonacciSearch(const std::vector<int32_t>& sortedList, int32_t x) {
    return fibonacciSearch(
        static_cast<int32_t>(sortedList.size()),
        [&sortedList](int32_t i) { return sortedList[static_cast<std::size_t>(i)]; }, x);
}

/** The yes/no answer the prompt asks for. */
static bool contains(const std::vector<int32_t>& sortedList, int32_t x) {
    return fibonacciSearch(sortedList, x) != -1;
}

/** The yes/no answer over a read-only view (see the three-argument fibonacciSearch). */
static bool contains(int32_t length, const IntUnaryOperator& at, int32_t x) {
    return fibonacciSearch(length, at, x) != -1;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool linearContains(const std::vector<int32_t>& values, int32_t x) {
    for (const int32_t v : values) {
        if (v == x) {
            return true;
        }
    }
    return false;
}

/** Java's Arrays.toString form: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<int32_t> data = {2, 3, 5, 8, 13, 21, 34, 55, 89};
    check(1, contains(data, 21), "present element | Expected: true");
    check(2, !contains(data, 22), "absent element | Expected: false");
    check(3, !contains(std::vector<int32_t>{}, 5), "empty list");
    check(4, contains(std::vector<int32_t>{7}, 7) && !contains(std::vector<int32_t>{7}, 8), "single element");
    check(5, contains(data, 2) && contains(data, 89) && !contains(data, 1) && !contains(data, 90),
          "both ends and values outside the range");

    bool ok = true;
    for (const int32_t v : data) {
        const int32_t index = fibonacciSearch(data, v);
        ok = ok && index >= 0 && data[static_cast<std::size_t>(index)] == v;
    }
    check(6, ok, "the returned index really holds the value");

    JavaRandom rng(98);
    int32_t badCount = 0;
    std::string firstBad = "none";
    for (int32_t n = 0; n < 60; n++) {
        for (int32_t rep = 0; rep < 8; rep++) {
            std::vector<int32_t> values(static_cast<std::size_t>(n));
            for (int32_t i = 0; i < n; i++) {
                values[static_cast<std::size_t>(i)] = rng.nextInt(2 * n + 1);  // duplicates allowed
            }
            std::sort(values.begin(), values.end());
            for (int32_t x = -2; x < 2 * n + 3; x++) {
                const int32_t index = fibonacciSearch(values, x);
                if ((index != -1) != linearContains(values, x)
                    || (index != -1 && values[static_cast<std::size_t>(index)] != x)) {
                    if (badCount == 0) {
                        firstBad = fmt(values) + " x=" + std::to_string(x) + " index=" + std::to_string(index);
                    }
                    badCount++;
                }
            }
        }
    }
    check(7, badCount == 0,
          std::format("every size 0..59, random lists with duplicates, every query value: agrees with a "
                      "linear scan | Bad: {} (first: {})",
                      badCount, firstBad));

    const int32_t n = 100'000;
    std::vector<int32_t> big(static_cast<std::size_t>(n));
    for (int32_t i = 0; i < n; i++) {
        big[static_cast<std::size_t>(i)] = 3 * i;
    }
    const int32_t bitLength = static_cast<int32_t>(std::bit_width(static_cast<uint32_t>(n)));
    const int32_t limit = 2 * bitLength + 4;
    int32_t worst = 0;
    int32_t wrong = 0;
    std::vector<int32_t> queries(310);
    const std::vector<int32_t> fixedQueries = {0, 3, 3 * (n - 1), 1, 3 * n, -5, 3 * (n / 2), 99'999, 150'000, 149'997};
    std::copy(fixedQueries.begin(), fixedQueries.end(), queries.begin());
    for (std::size_t i = fixedQueries.size(); i < queries.size(); i++) {
        queries[i] = -5 + rng.nextInt(3 * n + 10);
    }
    for (const int32_t x : queries) {
        int32_t reads = 0;
        const bool found = contains(
            n,
            [&](int32_t index) {
                if (index < 0 || index >= n) {
                    throw std::out_of_range("probe " + std::to_string(index) + " outside the list");
                }
                reads++;
                return big[static_cast<std::size_t>(index)];
            },
            x);
        worst = std::max(worst, reads);
        if (found != (x % 3 == 0 && 0 <= x && x < 3 * n)) {
            wrong++;
        }
    }
    check(8, wrong == 0 && worst <= limit,
          std::format("N = {}: correct answers and at most {} reads (limit {}, log2 N = {}) | Wrong: {}", n, worst,
                      limit, bitLength, wrong));

    // The Python test 9 inspects the function's AST for forbidden operators; C++ has no equivalent in a
    // single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
    // int values (the Fibonacci window is tracked in 64-bit integers, so nothing overflows) and for duplicate runs.
    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    const std::vector<int32_t> extreme = {kMin, -5, 0, 7, kMax - 1, kMax};
    bool extremeOk = true;
    for (const int32_t v : extreme) {
        const int32_t index = fibonacciSearch(extreme, v);
        extremeOk = extremeOk && index >= 0 && extreme[static_cast<std::size_t>(index)] == v;
    }
    extremeOk = extremeOk && !contains(extreme, 1) && !contains(extreme, kMin + 1) && !contains(extreme, kMax - 2);
    check(9, extremeOk, "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not");

    const std::vector<int32_t> runs = {1, 1, 1, 4, 4, 4, 4, 9, 9};
    bool runsOk = true;
    for (const int32_t v : std::vector<int32_t>{1, 4, 9}) {
        const int32_t index = fibonacciSearch(runs, v);
        runsOk = runsOk && index >= 0 && runs[static_cast<std::size_t>(index)] == v;
    }
    runsOk = runsOk && !contains(runs, 0) && !contains(runs, 5) && !contains(runs, 10);
    check(10, runsOk, "duplicate runs: any index holding the value is returned, absent values are rejected");

    return failures > 0 ? 1 : 0;
}
