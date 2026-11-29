/*
 * This problem was asked by Apple.
 *
 * Gray code is a binary code where each successive value differ in only
 * one bit, as well as when wrapping around. Gray code is common in
 * hardware so that we don't see temporary spurious values during
 * transitions.
 *
 * Given a number of bits n, generate a possible gray code for it.
 *
 * For example, for n = 2, one gray code would be [00, 01, 11, 10].
 */

#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * The i-th Gray code is `i ^ (i >> 1)`: flipping the bit that changes between i and i + 1 in the binary
 * counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
 * from the first (0) in exactly one bit, so it wraps too.
 *
 * Returns the 2^n codes as ints (format them with toBitStrings(codes, n) for n-bit strings).
 * n = 0 gives [0]. A negative n throws std::invalid_argument, and so does n above 30 (kept from the Java
 * version, where the 2^n codes would not fit in an array of ints).
 *
 * Time Complexity: O(2^n)
 * Space Complexity: O(2^n)
 */
static std::vector<int32_t> grayCode(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    if (n > 30) {
        throw std::invalid_argument("n must be at most 30");
    }
    std::vector<int32_t> codes(static_cast<size_t>(1) << n);
    for (size_t i = 0; i < codes.size(); ++i) {
        codes[i] = static_cast<int32_t>(i ^ (i >> 1));
    }
    return codes;
}

/** Formats each code as a zero-padded n-bit binary string (the empty string when n = 0). */
static std::vector<std::string> toBitStrings(const std::vector<int32_t>& codes, int32_t n) {
    std::vector<std::string> result(codes.size());
    for (size_t i = 0; i < codes.size(); ++i) {
        if (n > 0) {
            // Integer.toBinaryString prints the two's complement bits of a negative int, so format as unsigned.
            std::string bits = std::format("{:b}", static_cast<uint32_t>(codes[i]));
            size_t pad = bits.size() < static_cast<size_t>(n) ? static_cast<size_t>(n) - bits.size() : 0;
            result[i] = std::string(pad, '0') + bits;
        } else {
            result[i] = "";
        }
    }
    return result;
}

/** Independent check of the defining properties, including wrap-around. */
static bool isValidGrayCode(const std::vector<int32_t>& codes, int32_t n) {
    if (n < 0 || n > 30 || codes.size() != (static_cast<size_t>(1) << n)) {
        return false;
    }
    std::unordered_set<int32_t> distinct;
    for (int32_t c : codes) {
        distinct.insert(c);
    }
    if (distinct.size() != codes.size()) {
        return false;
    }
    for (int32_t c : codes) {
        if (c < 0 || c >= (1 << n)) {
            return false;
        }
    }
    for (size_t i = 0; i < codes.size(); ++i) {
        int32_t next = codes[(i + 1) % codes.size()];
        int differingBits = std::popcount(static_cast<uint32_t>(codes[i] ^ next));
        if (codes.size() > 1 && differingBits != 1) {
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

/** Java's Arrays.toString form: [a, b, c]. */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        if constexpr (std::is_same_v<T, std::string>) {
            out += values[i];
        } else {
            out += std::to_string(values[i]);
        }
    }
    return out + "]";
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

int main() {
    std::vector<std::string> result = toBitStrings(grayCode(2), 2);
    check(1, result == std::vector<std::string>{"00", "01", "11", "10"},
          std::format("n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: {}", fmt(result)));

    result = toBitStrings(grayCode(3), 3);
    std::vector<std::string> expected = {"000", "001", "011", "010", "110", "111", "101", "100"};
    check(2, result == expected, std::format("n=3 | Expected: {}, Got: {}", fmt(expected), fmt(result)));

    check(3, grayCode(1) == std::vector<int32_t>{0, 1}, std::format("n=1 | Got: {}", fmt(grayCode(1))));
    check(4, grayCode(0) == std::vector<int32_t>{0}, std::format("n=0 | Got: {}", fmt(grayCode(0))));

    bool ok = true;
    for (int32_t n = 0; n <= 10; ++n) {
        ok &= isValidGrayCode(grayCode(n), n);
    }
    check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around");

    // The validator itself must reject a bad sequence (plain binary counting).
    check(6, !isValidGrayCode(std::vector<int32_t>{0, 1, 2, 3}, 2), "validator rejects plain binary 0,1,2,3");

    bool threw = throwsAs<std::invalid_argument>([] { grayCode(-1); });
    check(7, threw, "n=-1 raises IllegalArgumentException");

    // Java-specific: the codes live in an int[], so n is capped.
    threw = throwsAs<std::invalid_argument>([] { grayCode(31); });
    check(8, threw, "n=31 (more codes than a Java array can hold) raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
