/*
 * This problem was asked by Two Sigma.
 *
 * You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
 * Find the missing 1000 numbers. What is the computational and space complexity of your solution?
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

static constexpr int32_t DEFAULT_UPPER = 1'000'000;

/**
 * Mark which values are present in a bitmap, then report the unmarked ones, in increasing order.
 * 1. Allocate one bit per possible value 1..upper (a byte array of (upper + 1) / 8 rounded up bytes:
 *    125 KB for a million).
 * 2. Set the bit of every number in the array.
 * 3. Scan the values 1..upper in order and collect those whose bit is clear.
 *
 * The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
 * once (the prompt promises unique values), otherwise std::invalid_argument (IllegalArgumentException in
 * the Java original). (The Python original also rejects non-integers; a vector of int32_t makes that
 * impossible. A negative upper is rejected too.) The one-argument form uses upper = 1,000,000
 * (the Java overload findMissingBitmap(int[]) is a default argument here).
 *
 * <p>Complexity: one pass over the n inputs plus one pass over the range:
 * <p>Time Complexity: O(n + upper), here about 2 million steps
 * <p>Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
 * (O(1) extra beyond that bitmap; it does not grow with n)
 */
static std::vector<int32_t> findMissingBitmap(const std::vector<int32_t>& numbers, int32_t upper = DEFAULT_UPPER) {
    if (upper < 0) {
        throw std::invalid_argument("upper must not be negative");
    }
    std::vector<uint8_t> bitmap(static_cast<size_t>((upper >> 3) + 1), 0);
    for (int32_t value : numbers) {
        if (value < 1 || value > upper) {
            throw std::invalid_argument(std::format("{} is not an integer from 1 to {}", value, upper));
        }
        const size_t index = static_cast<size_t>(value >> 3);
        const int32_t bit = 1 << (value & 7);
        if ((bitmap[index] & bit) != 0) {
            throw std::invalid_argument(std::format("{} appears more than once", value));
        }
        bitmap[index] = static_cast<uint8_t>(bitmap[index] | bit);
    }
    std::vector<int32_t> missing;
    for (int32_t value = 1; value <= upper; value++) {
        if ((bitmap[static_cast<size_t>(value >> 3)] & (1 << (value & 7))) == 0) {
            missing.push_back(value);
        }
    }
    return missing;
}

/**
 * Alternative that needs no extra bitmap when the array may be sorted in place: sort, then walk the sorted
 * array and the expected values 1..upper together and report the gaps. Validation is the same as for the
 * bitmap version (std::invalid_argument). The one-argument form uses upper = 1,000,000.
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
 */
static std::vector<int32_t> findMissingBySorting(const std::vector<int32_t>& numbers,
                                                 int32_t upper = DEFAULT_UPPER) {
    std::vector<int32_t> ordered = numbers;
    std::sort(ordered.begin(), ordered.end());
    std::vector<int32_t> missing;
    int64_t expected = 1;
    for (int32_t value : ordered) {
        if (value < 1 || value > upper) {
            throw std::invalid_argument(std::format("{} is not an integer from 1 to {}", value, upper));
        }
        if (value < expected) {
            throw std::invalid_argument(std::format("{} appears more than once", value));
        }
        for (int64_t gap = expected; gap < value; gap++) {
            missing.push_back(static_cast<int32_t>(gap));
        }
        expected = static_cast<int64_t>(value) + 1;
    }
    for (int64_t gap = expected; gap <= upper; gap++) {
        missing.push_back(static_cast<int32_t>(gap));
    }
    return missing;
}

/**
 * Independent oracle: the set of all values 1..upper minus the set of values present, in increasing order.
 * The one-argument form uses upper = 1,000,000.
 */
static std::vector<int32_t> findMissingBySetDifference(const std::vector<int32_t>& numbers,
                                                       int32_t upper = DEFAULT_UPPER) {
    std::unordered_set<int32_t> present;
    for (int32_t value : numbers) {
        present.insert(value);
    }
    std::vector<int32_t> missing;
    for (int32_t value = 1; value <= upper; value++) {
        if (!present.contains(value)) {
            missing.push_back(value);
        }
    }
    return missing;
}

// --- Test Suite ---

// java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams.
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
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
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 detects int overflow; do the arithmetic unsigned and cast back.
                const auto sum = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                      + static_cast<uint32_t>(m));
                if (sum >= 0) {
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
};

// Collections.shuffle(list, rng) for a random-access list.
template <typename T>
static void shuffle(std::vector<T>& v, Random& rng) {
    for (size_t i = v.size(); i > 1; i--) {
        std::swap(v[i - 1], v[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

// Formats like Java's List.toString / Arrays.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Ints = std::vector<int32_t>;

    Random rng(190);
    Ints everything;
    for (int32_t value = 1; value <= 1'000'000; value++) {
        everything.push_back(value);
    }
    shuffle(everything, rng);
    Ints missing(everything.begin(), everything.begin() + 1000);
    std::sort(missing.begin(), missing.end());
    Ints present(999'000);  // the remaining values, already in shuffled order
    for (size_t i = 0; i < present.size(); i++) {
        present[i] = everything[1000 + i];
    }

    Ints result = findMissingBitmap(present);
    check(1, result == missing && result.size() == 1000,
          std::format("the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found "
                      "(bitmap, O(n + N) time, 125 KB) | Found {}",
                      result.size()));

    result = findMissingBySorting(present);
    check(2, result == missing, "the sorting method finds the same 1000 numbers (O(n log n))");

    check(3, findMissingBySetDifference(present) == missing, "the set-difference oracle agrees");

    const std::vector<Ints> numbersCases = {{}, {1, 2, 3}, {3, 1}, {5}, {1}, {}};
    const Ints uppers = {5, 3, 4, 5, 1, 0};
    const std::vector<Ints> expectedCases = {{1, 2, 3, 4, 5}, {}, {2, 4}, {1, 2, 3, 4}, {}, {}};
    int testNumber = 3;
    for (size_t i = 0; i < numbersCases.size(); i++) {
        testNumber++;
        const Ints bitmap = findMissingBitmap(numbersCases[i], uppers[i]);
        const Ints sorting = findMissingBySorting(numbersCases[i], uppers[i]);
        const Ints oracle = findMissingBySetDifference(numbersCases[i], uppers[i]);
        const bool ok = bitmap == expectedCases[i] && sorting == expectedCases[i] && oracle == expectedCases[i];
        check(testNumber, ok,
              fmt(numbersCases[i]) + " within 1.." + fmt(uppers[i]) + " | Expected: " + fmt(expectedCases[i])
                  + ", Got: " + fmt(bitmap));
    }

    testNumber++;
    // The Python test also feeds 1.5, "2" and True; a vector of int32_t cannot hold those, so only the int
    // cases remain.
    const std::vector<Ints> badInputs = {{0, 1}, {1, 6}, {1, 1}, {-3}};
    std::vector<std::string> accepted;
    for (const Ints& numbers : badInputs) {
        try {
            findMissingBitmap(numbers, 5);
            accepted.push_back("findMissingBitmap " + fmt(numbers));
        } catch (const std::invalid_argument&) {
            // rejected, as required
        }
        try {
            findMissingBySorting(numbers, 5);
            accepted.push_back("findMissingBySorting " + fmt(numbers));
        } catch (const std::invalid_argument&) {
            // rejected, as required
        }
    }
    check(testNumber, accepted.empty(), "out-of-range and repeated values are rejected | Accepted: " + fmt(accepted));

    testNumber++;
    int bad = 0;
    std::string firstBad = "[]";
    for (int round = 0; round < 500; round++) {
        const int32_t upper = 1 + rng.nextInt(60);
        Ints values;
        for (int32_t v = 1; v <= upper; v++) {
            values.push_back(v);
        }
        shuffle(values, rng);
        const auto take = static_cast<std::ptrdiff_t>(rng.nextInt(upper + 1));
        const Ints numbers(values.begin(), values.begin() + take);
        const Ints expected = findMissingBySetDifference(numbers, upper);
        if (findMissingBitmap(numbers, upper) != expected || findMissingBySorting(numbers, upper) != expected) {
            if (bad == 0) {
                firstBad = "(" + fmt(upper) + ", " + fmt(numbers) + ")";
            }
            bad++;
        }
    }
    check(testNumber, bad == 0, "500 seeded random small cases match the oracle | Bad: " + firstBad);

    return failures > 0 ? 1 : 0;
}
