/*
 * This problem was asked by Facebook.
 *
 * Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
 * 0, using only mathematical or bit operations. You can assume b can only
 * be 1 or 0.
 */

#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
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
            // Java's `u - r + m < 0` overflow test, on the unsigned type.
            const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(t) >= 0) {
                return r;
            }
        }
    }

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
 * Returns x if b is 1 and y if b is 0, without any conditional branch.
 *
 * Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -> 0,
 * 1 -> -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
 * then ORing the two together, selects x or y.
 *
 * Works for every 32-bit int32_t value (the result is the same 32 bits as the input, so values with the
 * top bit set come back negative; no extra 32-bit mask is needed because int32_t already is 32
 * bits wide). The arithmetic is done on uint32_t so that negation never overflows. b must be 0 or 1; any
 * other value gives an unspecified mix of the bits of x and y.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
int32_t select(int32_t x, int32_t y, int32_t b) {
    const uint32_t mask = 0u - static_cast<uint32_t>(b);
    return static_cast<int32_t>((static_cast<uint32_t>(x) & mask) | (static_cast<uint32_t>(y) & ~mask));
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::array<int32_t, 4>> cases = {
        {5, 10, 1, 5},
        {5, 10, 0, 10},
        {0, 0, 1, 0},
        {123456789, 987654321, 1, 123456789},
        {123456789, 987654321, 0, 987654321},
    };

    int number = 0;
    for (const auto& c : cases) {
        number++;
        const int32_t result = select(c[0], c[1], c[2]);
        check(number, result == c[3], std::format("select(x={}, y={}, b={}) | Expected: {}, Got: {}", c[0], c[1], c[2], c[3], result));
    }

    number++;
    const std::vector<int32_t> edges = {std::numeric_limits<int32_t>::min(), std::numeric_limits<int32_t>::max(), -1, 0, 1,
                                        static_cast<int32_t>(0xF0F0F0F0u)};
    bool ok = true;
    for (int32_t x : edges) {
        for (int32_t y : edges) {
            ok = ok && select(x, y, 1) == x && select(x, y, 0) == y;
        }
    }
    check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged");

    number++;
    JavaRandom rng(32);
    int bad = 0;
    for (int round = 0; round < 5000; round++) {
        const int32_t x = rng.nextInt();
        const int32_t y = rng.nextInt();
        const int32_t b = rng.nextInt(2);
        if (select(x, y, b) != (b == 1 ? x : y)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
