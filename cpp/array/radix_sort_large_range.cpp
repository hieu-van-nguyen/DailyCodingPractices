/*
 * This problem was asked by Amazon.
 *
 * Given an array of a million integers between zero and a billion, out of
 * order, how can you efficiently sort it? Assume that you cannot store an
 * array of a billion elements in memory.
 */

#include <algorithm>
#include <chrono>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
 * value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
 * of bitsPerPass bits and sort by one digit at a time, least significant first, each pass with a small
 * bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what makes
 * the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits suffice;
 * the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket counts,
 * prefix offsets, then a stable scatter into a second array).
 *
 * <p>Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of O(n + 2^bitsPerPass), i.e. O(n) for a
 * fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
 * (A comparison sort such as std::sort is also fine at a million elements; radix sort shows how to exploit the
 * bounded range. For data too big for memory one would sort chunks and merge them.)
 *
 * <p>Returns a new sorted array; the input is not modified. Negative numbers throw std::invalid_argument, as
 * does bitsPerPass < 1. Because the table has 2^bitsPerPass slots, bitsPerPass above 30 is also rejected with
 * std::invalid_argument (in Python the value is unbounded; here ints keep it within a sane table size).
 *
 * <p>Time Complexity: O(passes * (n + 2^bitsPerPass))
 * <p>Space Complexity: O(n + 2^bitsPerPass)
 */
std::vector<int32_t> radixSort(const std::vector<int32_t>& nums, int32_t bitsPerPass) {
    for (const int32_t x : nums) {
        if (x < 0) {
            throw std::invalid_argument("numbers must be non-negative");
        }
    }
    if (bitsPerPass < 1) {
        throw std::invalid_argument("bitsPerPass must be at least 1");
    }
    if (bitsPerPass > 30) {
        throw std::invalid_argument("bitsPerPass must be at most 30");
    }

    std::vector<int32_t> result = nums;
    if (result.size() < 2) {
        return result;
    }

    const int32_t mask = (int32_t{1} << bitsPerPass) - 1;
    int64_t largest = 0;
    for (const int32_t x : result) {
        largest = std::max<int64_t>(largest, x);
    }
    std::vector<int32_t> scratch(result.size());
    int32_t shift = 0;
    while ((largest >> shift) != 0) {
        std::vector<int32_t> offsets(static_cast<size_t>(mask) + 2);
        for (const int32_t x : result) {
            offsets[static_cast<size_t>((x >> shift) & mask) + 1]++;
        }
        for (size_t b = 0; b <= static_cast<size_t>(mask); b++) {
            offsets[b + 1] += offsets[b];
        }
        for (const int32_t x : result) {
            scratch[static_cast<size_t>(offsets[static_cast<size_t>((x >> shift) & mask)]++)] = x;
        }
        std::swap(result, scratch);
        shift += bitsPerPass;
    }
    return result;
}

/** Sorts with the default digit size of 15 bits; see radixSort(nums, bitsPerPass). */
std::vector<int32_t> radixSort(const std::vector<int32_t>& nums) {
    return radixSort(nums, 15);
}

// --- Test Suite ---

// Java's Arrays.toString / List.toString: [1, 2, 3]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += ']';
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Random: the exact 48-bit LCG so the seeded streams match the Java tests.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" int-overflow test, done on the unsigned type.
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {},
        {5},
        {3, 1, 2},
        {0, 0, 0},
        {1000000000, 0, 999999999, 1},
        {2, 2, 1, 1, 3, 3},
        {32768, 1, 32767, 65536, 32769},    // digit boundaries at 2^15
    };
    const std::vector<std::vector<int32_t>> expected = {
        {},
        {5},
        {1, 2, 3},
        {0, 0, 0},
        {0, 1, 999999999, 1000000000},
        {1, 1, 2, 2, 3, 3},
        {1, 32767, 32768, 32769, 65536},
    };

    int number = 0;
    for (size_t c = 0; c < inputs.size(); c++) {
        number++;
        const std::vector<int32_t> snapshot = inputs[c];
        const std::vector<int32_t> result = radixSort(inputs[c]);
        check(number, result == expected[c] && inputs[c] == snapshot,
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[c]), fmt(expected[c]), fmt(result)));
    }

    JavaRandom rng(71);

    number++;
    std::vector<int32_t> bad;
    for (const int32_t bits : {1, 3, 8, 15, 16}) {
        std::vector<int32_t> data(3000);
        for (auto& value : data) {
            value = rng.nextInt(1000000001);
        }
        std::vector<int32_t> sorted = data;
        std::sort(sorted.begin(), sorted.end());
        if (radixSort(data, bits) != sorted) {
            bad.push_back(bits);
        }
    }
    check(number, bad.empty(),
          std::format("the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: {}", fmt(bad)));

    number++;
    std::vector<int32_t> million(1000000);
    for (auto& value : million) {
        value = rng.nextInt(1000000001);
    }
    const auto started = std::chrono::steady_clock::now();
    const std::vector<int32_t> result = radixSort(million);
    const double elapsed = std::chrono::duration<double>(std::chrono::steady_clock::now() - started).count();
    std::vector<int32_t> sorted = million;
    std::sort(sorted.begin(), sorted.end());
    const bool ok = result == sorted && elapsed < 10;
    check(number, ok,
          std::format("one million integers up to a billion, equal to the built-in sort | Radix took {:.2f}s", elapsed));

    number++;
    bool threw = false;
    try {
        radixSort({3, -1});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "negative number raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
