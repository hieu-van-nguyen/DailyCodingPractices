/*
 * This problem was asked by Apple.
 *
 * A Collatz sequence in mathematics can be defined as follows. Starting
 * with any positive integer:
 *
 * if n is even, the next number in the sequence is n / 2
 * if n is odd, the next number in the sequence is 3n + 1
 * It is conjectured that every such sequence eventually reaches the number
 * 1. Test this conjecture.
 *
 * Bonus: What input n <= 1000000 gives the longest sequence?
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

/** Result of longestCollatzStart(int): the start value and its number of terms. */
struct Longest {
    int32_t start;
    int32_t terms;

    bool operator==(const Longest&) const = default;
};

static int64_t next(int64_t n) {
    if (n % 2 == 0) {
        return n / 2;
    }
    int64_t tripled = 0;
    int64_t result = 0;
    if (__builtin_mul_overflow(static_cast<int64_t>(3), n, &tripled) || __builtin_add_overflow(tripled, static_cast<int64_t>(1), &result)) {
        throw std::overflow_error("long overflow");   // Java: ArithmeticException from Math.*Exact
    }
    return result;
}

/**
 * The full sequence from n down to 1 (n and 1 included). Values are held in an int64_t; a
 * std::overflow_error is thrown if a term would overflow it.
 *
 * Time Complexity: O(length of the sequence)
 * Space Complexity: O(length of the sequence)
 *
 * @throws std::invalid_argument if n is below 1
 */
static std::vector<int64_t> collatzSequence(int64_t n) {
    if (n < 1) {
        throw std::invalid_argument("n must be a positive integer");
    }
    std::vector<int64_t> sequence;
    sequence.push_back(n);
    while (n != 1) {
        n = next(n);
        sequence.push_back(n);
    }
    return sequence;
}

/**
 * Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as an
 * array indexed by n (index 0 is unused and left at 0).
 *
 * Memoisation: a sequence started at n needs no further work once it drops below n, because the length
 * for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
 * the walk is recorded and unwound so every visited value below the limit is cached too.
 *
 * Time Complexity: O(limit * small constant)
 * Space Complexity: O(limit)
 */
static std::vector<int32_t> collatzLengths(int32_t limit) {
    if (limit < 0) {
        throw std::invalid_argument("limit must not be negative");
    }
    std::vector<int32_t> lengths(static_cast<size_t>(limit) + 1, 0);
    if (limit >= 1) {
        lengths[1] = 1;
    }
    std::vector<int64_t> path;
    path.reserve(256);
    for (int32_t start = 2; start <= limit; start++) {
        path.clear();
        int64_t n = start;
        while (n > limit || lengths[static_cast<size_t>(n)] == 0) {
            path.push_back(n);
            n = next(n);
        }
        const int32_t known = lengths[static_cast<size_t>(n)];
        const auto size = static_cast<int32_t>(path.size());
        for (int32_t offset = 1; offset <= size; offset++) {
            const int64_t value = path[static_cast<size_t>(size - offset)];
            if (value <= limit) {
                lengths[static_cast<size_t>(value)] = known + offset;
            }
        }
    }
    return lengths;
}

/** The start and term count with the most terms among 1..limit; the smallest start wins a tie. */
static Longest longestCollatzStart(int32_t limit) {
    if (limit < 1) {
        throw std::invalid_argument("limit must be at least 1");
    }
    const std::vector<int32_t> lengths = collatzLengths(limit);
    int32_t best = 1;
    for (int32_t n = 2; n <= limit; n++) {
        if (lengths[static_cast<size_t>(n)] > lengths[static_cast<size_t>(best)]) {
            best = n;
        }
    }
    return Longest{best, lengths[static_cast<size_t>(best)]};
}

/**
 * Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
 * is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
 * only ever confirm the conjecture for a finite range, never prove it.
 */
static bool testConjecture(int32_t limit) {
    const std::vector<int32_t> lengths = collatzLengths(limit);
    for (int32_t n = 1; n <= limit; n++) {
        if (lengths[static_cast<size_t>(n)] <= 0) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString form: [1, 2, 3]. */
template <typename T>
    requires std::is_integral_v<T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/** Java's record toString form: Longest[start=27, terms=112]. */
static std::string fmt(const Longest& value) {
    return std::format("Longest[start={}, terms={}]", value.start, value.terms);
}

int main() {
    const std::vector<int64_t> result = collatzSequence(6);
    check(1, result == std::vector<int64_t>{6, 3, 10, 5, 16, 8, 4, 2, 1}, std::format("sequence of 6 | Got: {}", fmt(result)));
    check(2, collatzSequence(1) == std::vector<int64_t>{1}, "sequence of 1 is just [1]");

    const auto length27 = static_cast<int32_t>(collatzSequence(27).size());
    check(3, length27 == 112, std::format("27 takes 111 steps, 112 terms | Expected: 112, Got: {}", length27));

    const std::vector<int32_t> lengths = collatzLengths(100000);
    std::vector<int32_t> bad;
    for (int32_t n = 1; n <= 100000; n += 7) {
        if (lengths[static_cast<size_t>(n)] != static_cast<int32_t>(collatzSequence(n).size())) {
            bad.push_back(n);
        }
    }
    const std::vector<int32_t> badShown(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(4, bad.empty(), std::format("memoised lengths match direct walks for every 7th n up to 100000 | Bad: {}", fmt(badShown)));

    check(5, testConjecture(100000), "every n up to 100000 reaches 1");

    const Longest small = longestCollatzStart(30);
    int32_t expectedStart = 1;
    int32_t expectedTerms = 1;
    for (int32_t n = 1; n <= 30; n++) {
        const auto terms = static_cast<int32_t>(collatzSequence(n).size());
        if (terms > expectedTerms) {
            expectedStart = n;
            expectedTerms = terms;
        }
    }
    check(6, small == Longest{expectedStart, expectedTerms} && small == Longest{27, 112},
          std::format("longest start up to 30 is 27 | Got: {}", fmt(small)));

    const Longest big = longestCollatzStart(1000000);
    const auto direct = static_cast<int32_t>(collatzSequence(big.start).size());
    check(7, big.terms == direct,
          std::format("bonus, n <= 1,000,000: start {} has {} terms ({} steps), confirmed by a direct walk | Got: {}",
                      big.start, big.terms, big.terms - 1, direct));

    // No other start in a sample beats it; the memo table covers all of them in test 7.
    const std::vector<int32_t> all = collatzLengths(1000000);
    int32_t max = 0;
    bool allReach = true;
    for (int32_t n = 1; n <= 1000000; n++) {
        max = std::max(max, all[static_cast<size_t>(n)]);
        allReach = allReach && all[static_cast<size_t>(n)] > 0;
    }
    check(8, max == big.terms && allReach, "no start up to 1,000,000 is longer and all reach 1");

    bool threw = false;
    try {
        collatzSequence(0);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(9, threw, "zero raises IllegalArgumentException (it would loop forever)");

    return failures > 0 ? 1 : 0;
}
