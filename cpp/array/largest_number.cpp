/*
 * This problem was asked by Twitter.
 *
 * Given a list of numbers, create an algorithm that arranges them in order
 * to form the largest possible integer. For example, given
 * [10, 7, 76, 415], you should return 77641510.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Minimal stand-in for java.math.BigInteger, sized to what this file needs: a non-negative integer of any
 * length kept as a normalized decimal digit string (no leading zeros, "0" for zero). The solution only ever
 * builds one from concatenated digits and compares/prints it, so no arithmetic is required.
 */
class BigInt {
public:
    static BigInt zero() { return BigInt("0"); }

    // new BigInteger(String) for a string of decimal digits (leading zeros allowed).
    static BigInt fromDecimal(const std::string& text) {
        const size_t firstNonZero = text.find_first_not_of('0');
        if (firstNonZero == std::string::npos) {
            return zero();
        }
        return BigInt(text.substr(firstNonZero));
    }

    static BigInt valueOf(int64_t value) { return fromDecimal(std::to_string(value)); }

    int compareTo(const BigInt& other) const {
        if (digits_.size() != other.digits_.size()) {
            return digits_.size() < other.digits_.size() ? -1 : 1;
        }
        const int c = digits_.compare(other.digits_);
        return c < 0 ? -1 : (c > 0 ? 1 : 0);
    }

    bool operator==(const BigInt& other) const { return digits_ == other.digits_; }

    const std::string& toString() const { return digits_; }

private:
    explicit BigInt(std::string digits) : digits_(std::move(digits)) {}
    std::string digits_;
};

/**
 * Order the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a ("7" before
 * "76" because 776 > 767; "9" before "91" because 991 > 919). This comparison is a consistent total order,
 * so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or plain
 * strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
 * the 7 wins at 776).
 *
 * <p>Returns a BigInt (the concatenation can exceed any primitive type, mirroring Python's
 * arbitrary-precision int); an array of zeros gives 0 (not 000), and an empty array gives 0. Negative numbers
 * throw std::invalid_argument (IllegalArgumentException in Java) because they have no digits to concatenate
 * in the intended sense.
 *
 * <p>Time Complexity: O(n log n * d) for d digits per number
 * <p>Space Complexity: O(n * d)
 */
static BigInt largestNumber(const std::vector<int32_t>& nums) {
    for (int32_t x : nums) {
        if (x < 0) {
            throw std::invalid_argument("numbers must be non-negative");
        }
    }

    std::vector<std::string> texts;
    for (int32_t x : nums) {
        texts.push_back(std::to_string(x));
    }
    // List.sort is stable; so is std::stable_sort. (b + a).compareTo(a + b) < 0 means a goes first.
    std::stable_sort(texts.begin(), texts.end(),
                     [](const std::string& a, const std::string& b) { return (b + a).compare(a + b) < 0; });
    if (texts.empty()) {
        return BigInt::zero();
    }
    std::string joined;
    for (const std::string& text : texts) {
        joined += text;
    }
    return BigInt::fromDecimal(joined);
}

static void permute(const std::vector<int32_t>& nums, std::vector<bool>& used, std::string& prefix,
                    std::optional<BigInt>& best) {
    const size_t length = prefix.size();
    bool complete = true;
    for (size_t i = 0; i < nums.size(); i++) {
        if (used[i]) {
            continue;
        }
        complete = false;
        used[i] = true;
        prefix += std::to_string(nums[i]);
        permute(nums, used, prefix, best);
        prefix.resize(length);
        used[i] = false;
    }
    if (complete) {
        const BigInt value = BigInt::fromDecimal(prefix);
        if (!best.has_value() || value.compareTo(*best) > 0) {
            best = value;
        }
    }
}

/** Independent oracle: try every ordering. */
static BigInt largestNumberBruteForce(const std::vector<int32_t>& nums) {
    if (nums.empty()) {
        return BigInt::zero();
    }
    std::optional<BigInt> best;
    std::vector<bool> used(nums.size(), false);
    std::string prefix;
    permute(nums, used, prefix, best);
    return *best;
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

// Formats like Java's List.toString / Arrays.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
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

    const std::vector<Ints> inputs = {
        {10, 7, 76, 415},
        {},
        {5},
        {0, 0, 0},
        {3, 30, 34, 5, 9},
        {1, 11, 111},
        {9, 91, 919},  // order 9, 919, 91
        {121, 12},
        {0, 10},
        {20, 1},
    };
    const std::vector<int64_t> expected = {77641510LL, 0LL, 5LL, 0LL, 9534330LL, 111111LL, 991991LL, 12121LL, 100LL, 201LL};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        const BigInt result = largestNumber(inputs[i]);
        check(testNumber, result == BigInt::valueOf(expected[i]),
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result.toString()));
    }

    testNumber++;
    Random rng(47);
    const Ints pool = {0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919};
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        Ints nums(static_cast<size_t>(rng.nextInt(7)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = pool[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(pool.size())))];
        }
        if (!(largestNumber(nums) == largestNumberBruteForce(nums))) {
            bad.push_back(fmt(nums));
        }
    }
    check(testNumber, bad.empty(),
          "300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: "
              + fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())))));

    testNumber++;
    try {
        largestNumber(Ints{3, -1});
        check(testNumber, false, "negative | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(testNumber, true, "negative number raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
