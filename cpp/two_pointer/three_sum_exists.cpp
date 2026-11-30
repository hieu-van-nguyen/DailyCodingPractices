/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers and a number k, determine if there are three
 * entries in the array which add up to the specified number k.
 *
 * For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
 * 25 = 49
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Exact port of java.util.Random's 48-bit LCG (only what this file needs). */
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
            // Java: u - r + m < 0 means int overflow, so reject (computed unsigned to wrap).
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                     + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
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

/**
 * Sort a copy, fix the first entry, and look for the other two with the classic two-pointer sweep over the
 * rest: if the pair is too small move the left pointer up, if too large move the right pointer down. That is
 * O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying every triple. The three entries must
 * be at three different POSITIONS (a value that occurs once cannot be used twice). Sums are computed in
 * int64_t, so int32_t inputs never overflow.
 *
 * Returns a triple {a, b, c} of values with a <= b <= c adding to k, or std::nullopt. The input is not
 * modified.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n) for the sorted copy
 */
std::optional<std::vector<int32_t>> findThreeSum(const std::vector<int32_t>& numbers, int64_t k) {
    std::vector<int32_t> ordered = numbers;
    std::sort(ordered.begin(), ordered.end());
    const size_t n = ordered.size();
    for (size_t first = 0; first + 2 < n; first++) {
        if (first > 0 && ordered[first] == ordered[first - 1]) {
            continue;
        }
        size_t low = first + 1;
        size_t high = n - 1;
        while (low < high) {
            int64_t total = static_cast<int64_t>(ordered[first]) + ordered[low] + ordered[high];
            if (total == k) {
                return std::vector<int32_t>{ordered[first], ordered[low], ordered[high]};
            }
            if (total < k) {
                low++;
            } else {
                high--;
            }
        }
    }
    return std::nullopt;
}

/**
 * Same algorithm for floating-point numbers (the Python version also accepts floats). Doubles compare
 * exactly, so use integers where exactness matters (sums such as 0.1 + 0.2 are not exact).
 */
std::optional<std::vector<double>> findThreeSum(const std::vector<double>& numbers, double k) {
    std::vector<double> ordered = numbers;
    std::sort(ordered.begin(), ordered.end());
    const size_t n = ordered.size();
    for (size_t first = 0; first + 2 < n; first++) {
        if (first > 0 && ordered[first] == ordered[first - 1]) {
            continue;
        }
        size_t low = first + 1;
        size_t high = n - 1;
        while (low < high) {
            double total = ordered[first] + ordered[low] + ordered[high];
            if (total == k) {
                return std::vector<double>{ordered[first], ordered[low], ordered[high]};
            }
            if (total < k) {
                low++;
            } else {
                high--;
            }
        }
    }
    return std::nullopt;
}

/** The yes/no answer the prompt asks for. */
bool hasThreeSum(const std::vector<int32_t>& numbers, int64_t k) {
    return findThreeSum(numbers, k).has_value();
}

bool hasThreeSum(const std::vector<double>& numbers, double k) {
    return findThreeSum(numbers, k).has_value();
}

/** Independent oracle: every choice of three positions. */
bool hasThreeSumBruteForce(const std::vector<int32_t>& numbers, int64_t k) {
    const size_t n = numbers.size();
    for (size_t i = 0; i < n; i++) {
        for (size_t j = i + 1; j < n; j++) {
            for (size_t l = j + 1; l < n; l++) {
                if (static_cast<int64_t>(numbers[i]) + numbers[j] + numbers[l] == k) {
                    return true;
                }
            }
        }
    }
    return false;
}

bool hasThreeSumBruteForce(const std::vector<double>& numbers, double k) {
    const size_t n = numbers.size();
    for (size_t i = 0; i < n; i++) {
        for (size_t j = i + 1; j < n; j++) {
            for (size_t l = j + 1; l < n; l++) {
                if (numbers[i] + numbers[j] + numbers[l] == k) {
                    return true;
                }
            }
        }
    }
    return false;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Double.toString for the simple values used here (1.5, 3.0, ...). */
static std::string javaDouble(double d) {
    if (std::floor(d) == d && std::fabs(d) < 1e7) {
        return std::format("{:.1f}", d);
    }
    return std::format("{}", d);
}

/** Java's Arrays.toString for an int array. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

/** Java's Arrays.toString for a double array. */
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

/** Java's List<String>.toString. */
static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

static int count(const std::vector<int32_t>& array, int32_t value) {
    int total = 0;
    for (int32_t v : array) {
        if (v == value) {
            total++;
        }
    }
    return total;
}

int main() {
    auto result = findThreeSum(std::vector<int32_t>{20, 303, 3, 4, 25}, 49);
    check(1, result.has_value() && *result == std::vector<int32_t>{4, 20, 25},
          "prompt example: 20 + 4 + 25 | Got: " + (result ? fmt(*result) : std::string("None")));

    const std::vector<std::vector<int32_t>> numberLists = {{20, 303, 3, 4, 25}, {}, {1, 2}, {1, 2, 3}, {5}, {5, 5},
                                                           {5, 5, 5}, {-5, 1, 4, 10}, {-1, -2, -3}, {0, 0, 0},
                                                           {1, 1, 2}};
    const std::vector<int32_t> ks = {50, 0, 3, 6, 15, 15, 15, 0, -6, 0, 5};
    const std::vector<bool> expecteds = {false, false, false, true, false, false, true, true, true, true, false};
    // notes: one entry cannot be used three times, nor can two entries be used three times
    int testNumber = 1;
    for (size_t i = 0; i < numberLists.size(); i++) {
        testNumber++;
        bool got = hasThreeSum(numberLists[i], ks[i]);
        bool expected = expecteds[i];
        check(testNumber, got == expected && got == hasThreeSumBruteForce(numberLists[i], ks[i]),
              std::format("numbers={}, k={} | Expected: {}, Got: {}", fmt(numberLists[i]), ks[i], expected, got));
    }

    testNumber++;
    const std::vector<double> floats = {1.5, 2.5, 3.0};
    bool floatGot = hasThreeSum(floats, 7.0);
    check(testNumber, floatGot && floatGot == hasThreeSumBruteForce(floats, 7.0),
          std::format("numbers={}, k=7.0 | Expected: true, Got: {}", fmt(floats), floatGot));

    testNumber++;
    const std::vector<int32_t> original = {20, 303, 3, 4, 25};
    hasThreeSum(original, 49);
    check(testNumber, original == std::vector<int32_t>{20, 303, 3, 4, 25}, "the input array is not reordered");

    testNumber++;
    JavaRandom rng(146);
    std::vector<std::string> bad;
    int yes = 0;
    int no = 0;
    for (int round = 0; round < 3000; round++) {
        std::vector<int32_t> numbers(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < numbers.size(); i++) {
            numbers[i] = rng.nextInt(21) - 10;
        }
        int32_t k = rng.nextInt(41) - 20;
        auto found = findThreeSum(numbers, k);
        bool expected = hasThreeSumBruteForce(numbers, k);
        if (expected) {
            yes++;
        } else {
            no++;
        }
        bool valid = !found.has_value();
        if (!valid) {
            const std::vector<int32_t>& f = *found;
            valid = static_cast<int64_t>(f[0]) + f[1] + f[2] == k;
            for (int32_t v : f) {
                valid = valid && count(numbers, v) >= count(f, v);
            }
        }
        if (found.has_value() != expected || !valid) {
            bad.push_back(fmt(numbers) + ", " + std::to_string(k));
        }
    }
    bool ok = bad.empty() && yes > 300 && no > 300;
    std::vector<std::string> firstBad(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(testNumber, ok,
          std::format("3000 seeded random cases match the three-loop oracle, and a returned triple really is made of "
                      "distinct positions ({} yes, {} no) | Bad: {}",
                      yes, no, fmt(firstBad)));

    testNumber++;
    const std::vector<int32_t> maxes = {INT32_MAX, INT32_MAX, INT32_MAX};
    check(testNumber, !hasThreeSum(maxes, -3) && hasThreeSum(maxes, int64_t{3} * INT32_MAX),
          "extreme values: sums are computed in longs, so int overflow gives neither false positives nor negatives");

    return failures > 0 ? 1 : 0;
}
