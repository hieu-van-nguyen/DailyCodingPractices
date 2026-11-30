/*
 * This problem was asked by Paypal.
 *
 * Read this Wikipedia article on Base64 encoding.
 *
 * Implement a function that converts a hex string to base64.
 *
 * For example, the string:
 *
 * deadbeef
 * should produce:
 *
 * 3q2+7w==
 *
 * This problem was asked by Google.
 *
 * Yesterday you implemented a function that encodes a hexadecimal string into Base64.
 *
 * Write a function to decode a Base64 string back to a hexadecimal string.
 *
 * For example, the following string:
 *
 * 3q2+7w==
 * should produce:
 *
 * deadbeef
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

// Strings are treated as UTF-8 bytes: every byte of a non-ASCII character is simply "not a hex digit" / "not in
// the base64 alphabet", which is how Java treats the corresponding char.

static const std::string ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
static const std::string HEX = "0123456789abcdef";

static int32_t hexValue(char c) {
    if (c >= '0' && c <= '9') {
        return c - '0';
    }
    if (c >= 'a' && c <= 'f') {
        return c - 'a' + 10;
    }
    if (c >= 'A' && c <= 'F') {
        return c - 'A' + 10;
    }
    return -1;
}

/**
 * Base64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
 * 1. Turn each pair of hex digits into one byte.
 * 2. For each group of 3 bytes, glue them into a 24-bit number and cut it into four 6-bit values, each an
 *    index into the 64-character alphabet.
 * 3. A final group of 1 byte gives 2 characters and is padded with '=='; a final group of 2 bytes gives
 *    3 characters and one '='.
 * deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone -> '7w' + '==' = 3q2+7w==.
 *
 * Hex digits may be upper or lower case. An odd number of digits or a non-hex character (signs, spaces
 * and underscores included) throws std::invalid_argument. No library base64 is used in the solution.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string hexToBase64(const std::string& hexString) {
    if (hexString.size() % 2 != 0) {
        throw std::invalid_argument("a hex string needs an even number of digits");
    }
    std::vector<int32_t> data(hexString.size() / 2);
    for (std::size_t i = 0; i < data.size(); i++) {
        const int32_t high = hexValue(hexString[2 * i]);
        const int32_t low = hexValue(hexString[2 * i + 1]);
        if (high < 0 || low < 0) {
            throw std::invalid_argument("not a hexadecimal string");
        }
        data[i] = high * 16 + low;
    }
    std::string output;
    for (std::size_t start = 0; start < data.size(); start += 3) {
        const std::size_t chunk = std::min<std::size_t>(3, data.size() - start);
        const std::size_t padding = 3 - chunk;
        int32_t bits = 0;
        for (std::size_t i = 0; i < 3; i++) {
            bits = (bits << 8) | (i < chunk ? data[start + i] : 0);
        }
        int32_t shift = 18;
        for (std::size_t produced = 0; produced < 4 - padding; shift -= 6, produced++) {
            output.push_back(ALPHABET[static_cast<std::size_t>((bits >> shift) & 63)]);
        }
        output.append(padding, '=');
    }
    return output;
}

/**
 * The inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
 * 1. Validate: the length is a multiple of 4, '=' appears only as 1 or 2 padding characters at the very
 *    end, and everything else is in the alphabet.
 * 2. Look each character up to get its 6 bits, join the four values into a 24-bit number and split it
 *    into 3 bytes; with '==' keep only the first byte, with '=' the first two.
 * 3. Write every byte as two lowercase hex digits.
 * 3q2+7w== -> DE AD BE EF -> deadbeef.
 *
 * Throws std::invalid_argument for any malformed input (bad length, characters outside the
 * alphabet, misplaced padding).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string base64ToHex(const std::string& encoded) {
    if (encoded.size() % 4 != 0) {
        throw std::invalid_argument("a base64 string has a length that is a multiple of 4");
    }
    std::size_t bodyLength = encoded.size();
    while (bodyLength > 0 && encoded[bodyLength - 1] == '=') {
        bodyLength--;
    }
    const std::size_t padding = encoded.size() - bodyLength;
    if (padding > 2) {
        throw std::invalid_argument("too much padding");
    }
    for (std::size_t i = 0; i < bodyLength; i++) {
        if (ALPHABET.find(encoded[i]) == std::string::npos) {
            throw std::invalid_argument("invalid base64 character");
        }
    }
    std::string result;
    for (std::size_t start = 0; start < encoded.size(); start += 4) {
        int32_t count = 0;
        int32_t bits = 0;
        for (std::size_t i = start; i < start + 4; i++) {
            const char c = encoded[i];
            if (c != '=') {
                bits = (bits << 6) | static_cast<int32_t>(ALPHABET.find(c));
                count++;
            }
        }
        bits <<= 6 * (4 - count);
        const int32_t bytes = count * 6 / 8;
        for (int32_t b = 0; b < bytes; b++) {
            const int32_t value = (bits >> (16 - 8 * b)) & 0xFF;
            result.push_back(HEX[static_cast<std::size_t>(value >> 4)]);
            result.push_back(HEX[static_cast<std::size_t>(value & 15)]);
        }
    }
    return result;
}

// --- Test Suite ---

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt() {
        return next(32);
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

    /** Random.nextBytes: four bytes per nextInt(), least significant byte first. */
    void nextBytes(std::vector<uint8_t>& bytes) {
        std::size_t i = 0;
        while (i < bytes.size()) {
            auto rnd = static_cast<uint32_t>(nextInt());
            for (std::size_t n = std::min<std::size_t>(bytes.size() - i, 4); n > 0; n--) {
                bytes[i++] = static_cast<uint8_t>(rnd & 0xFF);
                rnd >>= 8;
            }
        }
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/**
 * Independent oracle standing in for java.util.Base64 / HexFormat (not in the C++ standard library): a streaming
 * bit-accumulator encoder, structurally different from the 3-byte-group solution above.
 */
static std::string oracleBase64(const std::vector<uint8_t>& data) {
    std::string out;
    uint32_t buffer = 0;
    int bitCount = 0;
    for (const uint8_t byte : data) {
        buffer = (buffer << 8) | byte;
        bitCount += 8;
        while (bitCount >= 6) {
            bitCount -= 6;
            out.push_back(ALPHABET[(buffer >> bitCount) & 63]);
        }
        buffer &= (1U << bitCount) - 1;
    }
    if (bitCount > 0) {
        out.push_back(ALPHABET[(buffer << (6 - bitCount)) & 63]);
    }
    while (out.size() % 4 != 0) {
        out.push_back('=');
    }
    return out;
}

/** Stand-in for HexFormat.of().parseHex (valid even-length hex only). */
static std::vector<uint8_t> parseHex(const std::string& hexText) {
    std::vector<uint8_t> data;
    for (std::size_t i = 0; i + 1 < hexText.size(); i += 2) {
        data.push_back(static_cast<uint8_t>(hexValue(hexText[i]) * 16 + hexValue(hexText[i + 1])));
    }
    return data;
}

/** Stand-in for HexFormat.of().formatHex (lower-case). */
static std::string formatHex(const std::vector<uint8_t>& data) {
    std::string out;
    for (const uint8_t byte : data) {
        out.push_back(HEX[byte >> 4]);
        out.push_back(HEX[byte & 15]);
    }
    return out;
}

static std::string oracleEncode(const std::string& hexText) {
    return oracleBase64(parseHex(hexText));
}

int main() {
    std::string result = hexToBase64("deadbeef");
    check(1, result == "3q2+7w==", std::format("prompt example: deadbeef -> 3q2+7w== | Got: {}", result));

    result = base64ToHex("3q2+7w==");
    check(2, result == "deadbeef", std::format("prompt example: 3q2+7w== -> deadbeef | Got: {}", result));

    const std::vector<std::pair<std::string, std::string>> cases = {
        {"", ""},          {"00", "AA=="},     {"ff", "/w=="},   {"0000", "AAA="},   {"ffff", "//8="},
        {"000000", "AAAA"}, {"ffffff", "////"}, {"4d616e", "TWFu"}, {"4d61", "TWE="}, {"4d", "TQ=="},
        {"DEADBEEF", "3q2+7w=="}};
    int number = 2;
    for (const auto& c : cases) {
        number++;
        result = hexToBase64(c.first);
        check(number, result == c.second && result == oracleEncode(c.first),
              std::format("'{}' | Expected: '{}', Got: '{}'", c.first, c.second, result));
    }

    number++;
    std::string accepted;
    for (const std::string bad : {"abc", "zz", "0g", "+1", " 1", "1_", "-1"}) {
        try {
            hexToBase64(bad);
            accepted += bad + ' ';
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted.empty(),
          std::format("odd length and non-hex input (including signs, spaces, underscores) raise "
                      "IllegalArgumentException | Accepted: [{}]",
                      accepted));

    number++;
    accepted.clear();
    // "ébcd" is 5 UTF-8 bytes (bad length); "écd" is 4 bytes, so it reaches the alphabet check as in Java.
    for (const std::string bad : {"abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===",
                                  "\u00e9bcd", "\u00e9cd"}) {
        try {
            base64ToHex(bad);
            accepted += bad + ' ';
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted.empty(),
          std::format("bad length, bad characters and misplaced padding raise "
                      "IllegalArgumentException when decoding | Accepted: [{}]",
                      accepted));

    number++;
    JavaRandom rng(186);
    int32_t badCount = 0;
    for (int round = 0; round < 2000; round++) {
        std::vector<uint8_t> data(static_cast<std::size_t>(rng.nextInt(41)));
        rng.nextBytes(data);
        const std::string hexText = formatHex(data);
        const std::string encoded = hexToBase64(hexText);
        if (encoded != oracleBase64(data) || base64ToHex(encoded) != hexText) {
            badCount++;
        }
    }
    check(number, badCount == 0,
          std::format("2000 seeded random byte strings (every length mod 3): encoding equals "
                      "the reference Base64 encoder and decoding returns the original hex | Bad: {}",
                      badCount));

    number++;
    std::vector<uint8_t> data(256 * 400);
    for (std::size_t i = 0; i < data.size(); i++) {
        data[i] = static_cast<uint8_t>(i & 0xFF);
    }
    const std::string hexText = formatHex(data);
    const std::string encoded = oracleBase64(data);
    check(number, hexToBase64(hexText) == encoded && base64ToHex(encoded) == hexText, "102400 bytes round trip");

    return failures > 0 ? 1 : 0;
}
