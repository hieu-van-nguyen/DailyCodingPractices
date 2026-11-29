/*
 * This problem was asked by Google.
 *
 * UTF-8 is a character encoding that maps each symbol to one, two, three, or
 * four bytes.
 *
 * For example, the Euro sign (U+20AC), corresponds to the three bytes 11100010
 * 10000010 10101100. The rules for mapping characters are as follows:
 *
 * For a single-byte character, the first bit must be zero.
 * For an n-byte character, the first byte starts with n ones and a zero. The
 * other n - 1 bytes all start with 10.
 * Visually, this can be represented as follows.
 *
 *  Bytes   |           Byte format
 * -----------------------------------------------
 *    1     | 0xxxxxxx
 *    2     | 110xxxxx 10xxxxxx
 *    3     | 1110xxxx 10xxxxxx 10xxxxxx
 *    4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
 * Write a program that takes in an array of integers representing byte values,
 * and returns whether it is a valid UTF-8 encoding.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Returns whether the array of byte values is a valid UTF-8 encoding.
 *
 * Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
 * With masks:
 *  - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
 *    characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
 *    10xxxxxx, or 11111xxx) cannot start a character;
 *  - expecting a continuation byte: it must match 10xxxxxx.
 * Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
 * characters and is valid.
 *
 * This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
 * decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
 * U+10FFFF, because the prompt's rules allow them.
 *
 * Every element must be an integer in 0..255, otherwise std::invalid_argument (that is not a
 * byte at all, as opposed to an invalid encoding). As in the Python version the check happens while scanning,
 * so an invalid encoding found earlier returns false before a later non-byte element is looked at.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
bool isValidUtf8(const std::vector<int32_t>& data) {
    int needed = 0;
    for (int32_t value : data) {
        if (value < 0 || value > 255) {
            throw std::invalid_argument(std::to_string(value) + " is not a byte value");
        }
        if (needed != 0) {
            if ((value & 0xC0) != 0x80) {
                return false;
            }
            --needed;
        } else if ((value & 0x80) == 0x00) {
            continue;
        } else if ((value & 0xE0) == 0xC0) {
            needed = 1;
        } else if ((value & 0xF0) == 0xE0) {
            needed = 2;
        } else if ((value & 0xF8) == 0xF0) {
            needed = 3;
        } else {
            return false;
        }
    }
    return needed == 0;
}

/**
 * Independent oracle: the prompt's table written as the regular expression
 *   (?:[\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*
 * over raw bytes. std::regex is avoided (locale / signed-char pitfalls for bytes above 0x7F), so the
 * alternation is matched by hand; the first-byte ranges are disjoint, so no backtracking is needed.
 */
bool isValidUtf8ByRegex(const std::vector<int32_t>& data) {
    auto inRange = [](int32_t v, int32_t lo, int32_t hi) { return v >= lo && v <= hi; };
    size_t pos = 0;
    while (pos < data.size()) {
        const int32_t lead = data[pos];
        size_t continuations = 0;
        if (inRange(lead, 0x00, 0x7F)) {
            continuations = 0;
        } else if (inRange(lead, 0xC0, 0xDF)) {
            continuations = 1;
        } else if (inRange(lead, 0xE0, 0xEF)) {
            continuations = 2;
        } else if (inRange(lead, 0xF0, 0xF7)) {
            continuations = 3;
        } else {
            return false;
        }
        if (pos + 1 + continuations > data.size()) {
            return false;
        }
        for (size_t k = 1; k <= continuations; ++k) {
            if (!inRange(data[pos + k], 0x80, 0xBF)) {
                return false;
            }
        }
        pos += 1 + continuations;
    }
    return true;
}

/**
 * A strict UTF-8 validator (standard well-formedness table: no overlongs, no surrogates, nothing above
 * U+10FFFF), the C++ stand-in for the JDK's strict decoder, used only as a cross-check in the tests.
 */
bool isValidUtf8Strict(const std::vector<int32_t>& data) {
    size_t i = 0;
    const size_t n = data.size();
    auto cont = [&](size_t idx, int32_t lo, int32_t hi) { return idx < n && data[idx] >= lo && data[idx] <= hi; };
    while (i < n) {
        const int32_t b = data[i] & 0xFF;
        if (b <= 0x7F) {
            i += 1;
        } else if (b >= 0xC2 && b <= 0xDF) {
            if (!cont(i + 1, 0x80, 0xBF)) {
                return false;
            }
            i += 2;
        } else if (b >= 0xE0 && b <= 0xEF) {
            const int32_t lo = b == 0xE0 ? 0xA0 : 0x80;
            const int32_t hi = b == 0xED ? 0x9F : 0xBF;
            if (!cont(i + 1, lo, hi) || !cont(i + 2, 0x80, 0xBF)) {
                return false;
            }
            i += 3;
        } else if (b >= 0xF0 && b <= 0xF4) {
            const int32_t lo = b == 0xF0 ? 0x90 : 0x80;
            const int32_t hi = b == 0xF4 ? 0x8F : 0xBF;
            if (!cont(i + 1, lo, hi) || !cont(i + 2, 0x80, 0xBF) || !cont(i + 3, 0x80, 0xBF)) {
                return false;
            }
            i += 4;
        } else {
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

/** Byte.toUnsignedInt over every byte of the string (std::string chars may be signed). */
static std::vector<int32_t> unsignedBytes(const std::string& bytes) {
    std::vector<int32_t> out(bytes.size());
    for (size_t i = 0; i < out.size(); ++i) {
        out[i] = static_cast<int32_t>(static_cast<unsigned char>(bytes[i]));
    }
    return out;
}

/** The stand-in for Java's own encoder (StringBuilder.appendCodePoint + getBytes(UTF_8)) for one code point. */
static void appendUtf8(std::string& out, int32_t cp) {
    auto put = [&out](int32_t v) { out += static_cast<char>(static_cast<unsigned char>(v)); };
    if (cp < 0x80) {
        put(cp);
    } else if (cp < 0x800) {
        put(0xC0 | (cp >> 6));
        put(0x80 | (cp & 0x3F));
    } else if (cp < 0x10000) {
        put(0xE0 | (cp >> 12));
        put(0x80 | ((cp >> 6) & 0x3F));
        put(0x80 | (cp & 0x3F));
    } else {
        put(0xF0 | (cp >> 18));
        put(0x80 | ((cp >> 12) & 0x3F));
        put(0x80 | ((cp >> 6) & 0x3F));
        put(0x80 | (cp & 0x3F));
    }
}

/** java.util.Random's exact 48-bit linear congruential generator (only the methods this file needs). */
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
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps in Java.
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound) +
                                      static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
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

struct Case {
    std::string name;
    std::vector<int32_t> data;
    bool expected;
};

int main() {
    const std::vector<int32_t> euro = {0b11100010, 0b10000010, 0b10101100};
    check(1, isValidUtf8(euro), "the prompt's Euro sign | Expected: true");
    // "€" is encoded as UTF-8 by the compiler's default execution character set.
    check(2, isValidUtf8(unsignedBytes("\u20ac")), "the bytes Java produces for the Euro sign match");

    const std::vector<Case> cases = {
        {"empty array", {}, true},
        {"ASCII", {72, 105}, true},
        {"two-byte character", {0xC3, 0xA9}, true},
        {"four-byte character", {0xF0, 0x9F, 0x98, 0x80}, true},
        {"mixed lengths", {0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A}, true},
        {"stray continuation byte", {0x80}, false},
        {"continuation byte after ASCII", {0x41, 0xA9}, false},
        {"truncated 2-byte character", {0xC3}, false},
        {"truncated 3-byte character", {0xE2, 0x82}, false},
        {"truncated 4-byte at the end", {0x41, 0xF0, 0x9F, 0x98}, false},
        {"lead byte where a continuation is needed", {0xE2, 0x82, 0x41}, false},
        {"5-byte lead 11111000", {0xF8, 0x80, 0x80, 0x80, 0x80}, false},
        {"0xFF", {0xFF}, false},
        {"two lead bytes in a row", {0xC3, 0xC3, 0xA9}, false},
        {"too many continuation bytes", {0xC3, 0xA9, 0xA9}, false},
    };
    int number = 2;
    for (const Case& c : cases) {
        ++number;
        bool result = isValidUtf8(c.data);
        check(number, result == c.expected,
              std::format("{} | Expected: {}, Got: {}", c.name, c.expected, result));
    }

    ++number;
    check(number, isValidUtf8({0xC0, 0x80}) && !isValidUtf8Strict({0xC0, 0x80}),
          "documented leniency: the overlong C0 80 matches the prompt's table, though the strict decoder rejects it");

    // The Python version also rejects non-int elements (1.5, "a", None); a vector<int32_t> cannot hold those, so
    // only out-of-range values remain to be tested.
    ++number;
    int accepted = 0;
    const std::vector<std::vector<int32_t>> nonBytes = {
        {256}, {-1}, {std::numeric_limits<int32_t>::max()}, {std::numeric_limits<int32_t>::min()}};
    for (const auto& data : nonBytes) {
        try {
            isValidUtf8(data);
            ++accepted;
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted == 0,
          std::format("non-byte values raise IllegalArgumentException (type checks of the Python test do not apply "
                      "to int[]) | Accepted: {}",
                      accepted));

    JavaRandom rng(101);
    const std::vector<int32_t> pool = {0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2,
                                       0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF, 0x82, 0xAC, 0x9F, 0x98};
    const int32_t poolSize = static_cast<int32_t>(pool.size());

    ++number;
    int bad = 0;
    int validCount = 0;
    int invalidCount = 0;
    for (int round = 0; round < 5000; ++round) {
        std::vector<int32_t> data(static_cast<size_t>(rng.nextInt(7)));
        for (int32_t& element : data) {
            element = pool[static_cast<size_t>(rng.nextInt(poolSize))];
        }
        bool result = isValidUtf8(data);
        if (result) {
            ++validCount;
        } else {
            ++invalidCount;
        }
        if (result != isValidUtf8ByRegex(data)) {
            ++bad;
        }
    }
    check(number, bad == 0 && validCount > 300 && invalidCount > 300,
          std::format("5000 seeded random byte arrays equal the regex form of the prompt's table ({} valid, {} "
                      "invalid) | Bad: {}",
                      validCount, invalidCount, bad));

    ++number;
    std::vector<int32_t> widePool = pool;
    for (int32_t i = 0; i < 256; ++i) {
        widePool.push_back(i);
    }
    const int32_t widePoolSize = static_cast<int32_t>(widePool.size());
    bad = 0;
    int strictAccepts = 0;
    int lenientOnly = 0;
    for (int round = 0; round < 3000; ++round) {
        std::vector<int32_t> data(static_cast<size_t>(rng.nextInt(6)));
        for (int32_t& element : data) {
            element = widePool[static_cast<size_t>(rng.nextInt(widePoolSize))];
        }
        bool ours = isValidUtf8(data);
        bool strict = isValidUtf8Strict(data);
        if (strict) {
            ++strictAccepts;
        }
        if (ours && !strict) {
            ++lenientOnly;
        }
        if (strict && !ours) {
            ++bad;
        }
    }
    check(number, bad == 0 && strictAccepts > 100 && lenientOnly > 0,
          std::format("anything the strict decoder accepts is accepted here ({} such arrays; {} accepted only by "
                      "the more lenient structural check) | Bad: {}",
                      strictAccepts, lenientOnly, bad));

    ++number;
    bad = 0;
    for (int round = 0; round < 1000; ++round) {
        std::string text;
        int32_t length = rng.nextInt(7);
        for (int32_t i = 0; i < length; ++i) {
            int32_t codePoint = 0;
            switch (rng.nextInt(4)) {
                case 0:
                    codePoint = 0x20 + rng.nextInt(0x7E - 0x20 + 1);
                    break;
                case 1:
                    codePoint = 0xA0 + rng.nextInt(0x7FF - 0xA0 + 1);
                    break;
                case 2:
                    codePoint = 0x800 + rng.nextInt(0xD7FF - 0x800 + 1);
                    break;
                default:
                    codePoint = 0x10000 + rng.nextInt(0x10FFFF - 0x10000 + 1);
                    break;
            }
            appendUtf8(text, codePoint);
        }
        if (!isValidUtf8(unsignedBytes(text))) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("1000 random strings encoded by a UTF-8 encoder are accepted | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
