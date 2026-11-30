/*
 * This problem was asked by Amazon.
 *
 * Run-length encoding is a fast and simple method of encoding strings. The
 * basic idea is to represent repeated successive characters as a single
 * count and character. For example, the string "AAAABBBCCDAA" would be
 * encoded as "4A3B2C1D2A".
 *
 * Implement run-length encoding and decoding. You can assume the string to
 * be encoded have no digits and consists solely of alphabetic characters.
 * You can assume the string to be decoded is valid.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps); done on uint32_t.
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) +
                                         static_cast<uint32_t>(m)) >= 0) {
                    break;
                }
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

// Math.multiplyExact / Math.addExact on int.
static int32_t multiplyExact(int32_t a, int32_t b) {
    int32_t out = 0;
    if (__builtin_mul_overflow(a, b, &out)) {
        throw std::overflow_error("integer overflow");
    }
    return out;
}

static int32_t addExact(int32_t a, int32_t b) {
    int32_t out = 0;
    if (__builtin_add_overflow(a, b, &out)) {
        throw std::overflow_error("integer overflow");
    }
    return out;
}

/**
 * Single pass, tracking the current run's character and length; flush "<count><char>" to the
 * output whenever the run breaks (or at the end of the string).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string encode(const std::string& s) {
    if (s.empty()) {
        return "";
    }

    std::string parts;
    char current = s[0];
    int32_t count = 1;

    for (std::size_t i = 1; i < s.size(); ++i) {
        const char c = s[i];
        if (c == current) {
            ++count;
        } else {
            parts += std::to_string(count);
            parts.push_back(current);
            current = c;
            count = 1;
        }
    }

    parts += std::to_string(count);
    parts.push_back(current);
    return parts;
}

/**
 * Single pass, accumulating consecutive digit characters into a (possibly multi-digit) count before reading
 * the single letter that terminates the run and repeating it that many times. A count that does not fit an
 * int32_t (the decoded text could not exist anyway) throws std::invalid_argument.
 *
 * Input is ASCII (digits and alphabetic characters), so bytes are the characters.
 *
 * Time Complexity: O(n) where n is the length of the decoded output
 * Space Complexity: O(n)
 */
static std::string decode(const std::string& s) {
    std::string parts;
    int32_t count = 0;

    for (const char c : s) {
        if (c >= '0' && c <= '9') {
            try {
                count = addExact(multiplyExact(count, 10), c - '0');
            } catch (const std::overflow_error&) {
                throw std::invalid_argument("run length too large");
            }
        } else {
            parts.append(static_cast<std::size_t>(count), c);
            count = 0;
        }
    }

    return parts;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::array<std::pair<std::string, std::string>, 5> encodeCases = {{
        {"AAAABBBCCDAA", "4A3B2C1D2A"},
        {"", ""},
        {"A", "1A"},
        {"ABCD", "1A1B1C1D"},
        {"AAAAAAAAAAAA", "12A"},    // 12 As -- exercises multi-digit counts
    }};

    int testNumber = 0;
    for (const auto& c : encodeCases) {
        ++testNumber;
        const std::string result = encode(c.first);
        check(testNumber, result == c.second,
              std::format("Encode | Input: '{}' | Expected: '{}', Got: '{}'", c.first, c.second, result));
    }

    const std::array<std::pair<std::string, std::string>, 5> decodeCases = {{
        {"4A3B2C1D2A", "AAAABBBCCDAA"},
        {"", ""},
        {"1A", "A"},
        {"1A1B1C1D", "ABCD"},
        {"12A", "AAAAAAAAAAAA"},    // multi-digit count must be accumulated, not just the last digit
    }};

    for (const auto& c : decodeCases) {
        ++testNumber;
        const std::string result = decode(c.first);
        check(testNumber, result == c.second,
              std::format("Decode | Input: '{}' | Expected: '{}', Got: '{}'", c.first, c.second, result));
    }

    ++testNumber;
    JavaRandom rng(88);
    int bad = 0;
    for (int round = 0; round < 2000; ++round) {
        std::string sb;
        const int32_t length = rng.nextInt(40);
        for (int32_t i = 0; i < length; ++i) {
            sb.push_back(static_cast<char>('A' + rng.nextInt(3)));
        }
        if (decode(encode(sb)) != sb) {
            ++bad;
        }
    }
    check(testNumber, bad == 0, std::format("2000 seeded random strings survive decode(encode(s)) | Bad: {}", bad));

    ++testNumber;
    const std::string run = std::string(100'000, 'Z') + "Y";
    check(testNumber, encode(run) == "100000Z1Y" && decode("100000Z1Y") == run,
          "a run of 100000 characters round-trips (multi-digit count)");

    ++testNumber;
    bool rejected = false;
    try {
        (void)decode("99999999999A");
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(testNumber, rejected, "a run length beyond an int throws IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
