/*
 * This problem was asked by Facebook.
 *
 * Given a 32-bit integer, return the number with its bits reversed.
 *
 * For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
 * 0000, return 0000 1111 0000 1111 0000 1111 0000 1111
 */

#include <algorithm>
#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * java.util.Random's exact 48-bit linear congruential generator, so the seeded tests see Java's streams.
 */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt() { return next(32); }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/**
 * Reverses the 32 bits of an unsigned 32-bit value.
 *
 * Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
 * expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
 * bit.
 *
 * The value is passed and returned as an int64_t holding an unsigned 32-bit value, so that the top bit
 * does not turn into a sign bit (an int32_t such as 0xF0F0F0F0 is negative). Convert an int32_t with
 * static_cast<int64_t>(static_cast<uint32_t>(x)). Throws std::invalid_argument if n
 * is not in [0, 2^32).
 *
 * Time Complexity: O(32) = O(1)
 * Space Complexity: O(1)
 */
int64_t reverseBits(int64_t n) {
    if (n < 0 || n >= (int64_t{1} << 32)) {
        throw std::invalid_argument("n must be an unsigned 32-bit integer");
    }

    int64_t result = 0;
    for (int i = 0; i < 32; i++) {
        result = (result << 1) | (n & 1);
        n >>= 1;
    }
    return result;
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** The 32-character binary text of a value in [0, 2^32). */
std::string bin32(int64_t v) {
    std::string s;
    for (uint64_t u = static_cast<uint64_t>(v); u != 0; u >>= 1) {
        s.insert(s.begin(), (u & 1) != 0 ? '1' : '0');
    }
    if (s.empty()) {
        s = "0";
    }
    return std::string(static_cast<size_t>(std::max(0, 32 - static_cast<int>(s.size()))), '0') + s;
}

/** Equivalent of Integer.reverse: the classic parallel swap of bit groups (independent of the loop above). */
uint32_t integerReverse(uint32_t x) {
    x = ((x & 0x55555555u) << 1) | ((x >> 1) & 0x55555555u);
    x = ((x & 0x33333333u) << 2) | ((x >> 2) & 0x33333333u);
    x = ((x & 0x0F0F0F0Fu) << 4) | ((x >> 4) & 0x0F0F0F0Fu);
    x = ((x & 0x00FF00FFu) << 8) | ((x >> 8) & 0x00FF00FFu);
    return (x << 16) | (x >> 16);
}

}  // namespace

int main() {
    const std::vector<std::array<int64_t, 2>> cases = {
        {0xF0F0F0F0LL, 0x0F0F0F0FLL},                 // the prompt's example
        {0x00000000LL, 0x00000000LL},
        {0xFFFFFFFFLL, 0xFFFFFFFFLL},
        {0x00000001LL, 0x80000000LL},
        {0x80000000LL, 0x00000001LL},
        {0x00000002LL, 0x40000000LL},
        {0b1011LL, 0b11010000000000000000000000000000LL},  // 1011 -> 1101 followed by 28 zeros
    };

    int number = 0;
    for (const auto& c : cases) {
        number++;
        const int64_t result = reverseBits(c[0]);
        check(number, result == c[1], std::format("n={} | Expected: {}, Got: {}", bin32(c[0]), bin32(c[1]), bin32(result)));
    }

    // Reversing twice must return the original, for a spread of values.
    number++;
    const std::vector<int64_t> samples = {0, 1, 12345, 0xDEADBEEFLL, 0x12345678LL, 0xFFFFFFFELL, (int64_t{1} << 31) + 1};
    bool ok = true;
    for (int64_t n : samples) {
        ok = ok && reverseBits(reverseBits(n)) == n;
    }
    check(number, ok, "reversing twice restores the original");

    // Cross-check against the string-reversal formulation.
    number++;
    ok = true;
    for (int64_t n : samples) {
        std::string reversed = bin32(n);
        std::reverse(reversed.begin(), reversed.end());
        int64_t parsed = 0;
        for (char ch : reversed) {
            parsed = parsed * 2 + (ch - '0');
        }
        ok = ok && reverseBits(n) == parsed;
    }
    check(number, ok, "matches reversing the 32-character binary string");

    for (int64_t badValue : {int64_t{-1}, int64_t{1} << 32}) {
        number++;
        try {
            reverseBits(badValue);
            check(number, false, std::format("n={} | Expected: IllegalArgumentException, Got: no exception", badValue));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("n={} raises IllegalArgumentException", badValue));
        }
    }

    // Extra check: agrees with Integer.reverse (the parallel-swap version above) on the unsigned view of random ints.
    number++;
    JavaRandom rng(32);
    int bad = 0;
    for (int round = 0; round < 5000; round++) {
        const auto x = static_cast<uint32_t>(rng.nextInt());
        if (reverseBits(static_cast<int64_t>(x)) != static_cast<int64_t>(integerReverse(x))) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("5000 seeded random ints match Integer.reverse (via Integer.toUnsignedLong) | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
