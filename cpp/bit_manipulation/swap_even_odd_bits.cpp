/*
 * This problem was asked by Cisco.
 *
 * Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
 * 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
 * on.
 *
 * For example, 10101010 should be 01010101. 11100010 should be 11010001.
 *
 * Bonus: Can you do this in one line?
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Swaps the even and odd bits of an unsigned 8-bit integer.
 *
 * 0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
 * first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
 * Masking before shifting keeps the result inside 8 bits. (The body is the one-line bonus solution.)
 *
 * The value is passed as an int32_t in 0..255 (mirrors the Java signature); throws
 * std::invalid_argument if n is outside that range.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
int32_t swapEvenOddBits(int32_t n) {
    if (n < 0 || n > 0xFF) {
        throw std::invalid_argument("n must be an unsigned 8-bit integer (0..255)");
    }
    return ((n & 0xAA) >> 1) | ((n & 0x55) << 1);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string bin8(int32_t v) {
    std::string s;
    for (int bit = 7; bit >= 0; --bit) {
        s += ((v >> bit) & 1) != 0 ? '1' : '0';
    }
    return s;
}

int main() {
    const std::vector<std::vector<int32_t>> cases = {
        {0b10101010, 0b01010101},
        {0b11100010, 0b11010001},
        {0b00000000, 0b00000000},
        {0b11111111, 0b11111111},
        {0b00000001, 0b00000010},
        {0b00000010, 0b00000001},
        {0b01000000, 0b10000000},
        {0b00001111, 0b00001111},
    };

    int number = 0;
    for (const auto& c : cases) {
        ++number;
        int32_t result = swapEvenOddBits(c[0]);
        check(number, result == c[1],
              std::format("n={} | Expected: {}, Got: {}", bin8(c[0]), bin8(c[1]), bin8(result)));
    }

    for (int32_t bad : {256, -1}) {
        ++number;
        try {
            swapEvenOddBits(bad);
            check(number, false, std::format("n={} | Expected: IllegalArgumentException, Got: no exception", bad));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("n={} raises IllegalArgumentException", bad));
        }
    }

    // Extra Java check: exhaustive over all 256 inputs against a bit-by-bit swap.
    ++number;
    int mismatches = 0;
    for (int32_t n = 0; n < 256; ++n) {
        int32_t expected = 0;
        for (int pair = 0; pair < 4; ++pair) {
            int32_t low = (n >> (2 * pair)) & 1;
            int32_t high = (n >> (2 * pair + 1)) & 1;
            expected |= (low << (2 * pair + 1)) | (high << (2 * pair));
        }
        if (swapEvenOddBits(n) != expected) {
            ++mismatches;
        }
    }
    check(number, mismatches == 0,
          std::format("all 256 inputs match a pair-by-pair swap | Mismatches: {}", mismatches));

    return failures > 0 ? 1 : 0;
}
