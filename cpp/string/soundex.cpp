/*
 * This problem was asked by Grammarly.
 *
 * Soundex is an algorithm used to categorize phonetically, such that two names
 * that sound alike but are spelled differently have the same representation.
 *
 * Soundex maps every name to a string consisting of one letter and three
 * numbers, like M460.
 *
 * One version of the algorithm is as follows:
 *
 * 1. Remove consecutive consonants with the same sound (for example, change ck
 *    -> c).
 * 2. Keep the first letter. The remaining steps only apply to the rest of the
 *    string.
 * 3. Remove all vowels, including y, w, and h.
 * 4. Replace all consonants with the following digits:
 *    - b, f, p, v -> 1
 *    - c, g, j, k, q, s, x, z -> 2
 *    - d, t -> 3
 *    - l -> 4
 *    - m, n -> 5
 *    - r -> 6
 * 5. If you don't have three numbers yet, append zeros until you do. Keep the
 *    first three numbers.
 *
 * Using this scheme, Jackson and Jaxen both map to J250.
 *
 * Implement Soundex
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>

// Names are treated as ASCII bytes (non-ASCII bytes are simply not letters and are skipped).
// A null Java String is modelled as std::nullopt.

/** CODES['x' - 'a'] is the digit of consonant x, or 0 for vowels, y, w and h. */
static const std::array<char, 26> CODES = [] {
    std::array<char, 26> codes{};
    const std::array<std::string_view, 6> groups = {"bfpv", "cgjkqsxz", "dt", "l", "mn", "r"};
    for (std::size_t d = 0; d < groups.size(); ++d) {
        for (char letter : groups[d]) {
            codes[static_cast<std::size_t>(letter - 'a')] = static_cast<char>('1' + d);
        }
    }
    return codes;
}();

static char codeOf(char letter) {
    return CODES[static_cast<std::size_t>(letter - 'a')];
}

static char toLowerAscii(char c) {
    return (c >= 'A' && c <= 'Z') ? static_cast<char>(c - 'A' + 'a') : c;
}

static char toUpperAscii(char c) {
    return (c >= 'a' && c <= 'z') ? static_cast<char>(c - 'a' + 'A') : c;
}

static std::string lettersOf(const std::optional<std::string>& name) {
    if (!name.has_value()) {
        throw std::invalid_argument("the name must contain at least one letter");
    }
    std::string letters;
    for (char raw : *name) {
        char c = toLowerAscii(raw);
        if (c >= 'a' && c <= 'z') {
            letters.push_back(c);
        }
    }
    return letters;
}

/**
 * Follows the prompt's steps literally.
 * 1. Collapse each run of ADJACENT consonants that share a digit (c, k and s in "Jackson" all sound alike)
 *    into its first letter. This happens on the original spelling, so a vowel, y, w or h between two
 *    same-sounding consonants keeps them apart (they are not consecutive).
 * 2. Keep the first letter, upper-cased.
 * 3. Drop the vowels and y, w, h from the rest.
 * 4. Turn the remaining consonants into digits.
 * 5. Pad with zeros (or cut) to exactly three digits.
 *
 * Case and any non-letters (spaces, apostrophes, hyphens; accents are NOT transliterated: they are simply
 * skipped) are ignored. A name with no letters (or nullopt) throws std::invalid_argument.
 *
 * This is the prompt's variant. The classic NARA/Knuth rules differ in small ways (for example h and w do
 * not separate same-sounding consonants there), so "Ashcraft" is A226 here, and A261 in the classic version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string soundex(const std::optional<std::string>& name) {
    std::string letters = lettersOf(name);
    if (letters.empty()) {
        throw std::invalid_argument("the name must contain at least one letter");
    }
    std::vector<char> collapsed;
    collapsed.push_back(letters[0]);
    for (std::size_t i = 1; i < letters.size(); ++i) {
        char letter = letters[i];
        char previous = collapsed.back();
        if (codeOf(letter) != 0 && codeOf(previous) != 0 && codeOf(letter) == codeOf(previous)) {
            continue;
        }
        collapsed.push_back(letter);
    }
    std::string digits;
    for (std::size_t i = 1; i < collapsed.size(); ++i) {
        char code = codeOf(collapsed[i]);
        if (code != 0) {
            digits.push_back(code);
        }
    }
    std::string padded = digits + "000";
    return std::string(1, toUpperAscii(collapsed[0])) + padded.substr(0, 3);
}

/**
 * Independent oracle: one left-to-right pass over the letters that keeps the "digit of the previous letter"
 * in a variable instead of building intermediate lists, written differently from soundex.
 */
static std::string soundexByScanning(const std::optional<std::string>& name) {
    if (!name.has_value()) {
        throw std::invalid_argument("no letters");
    }
    char first = 0;
    std::string output;
    char previousDigit = 0;
    for (char raw : *name) {
        char c = toLowerAscii(raw);
        if (c < 'a' || c > 'z') {
            continue;
        }
        char digit = codeOf(c);                      // 0 for vowels, y, w, h
        if (first == 0) {
            first = toUpperAscii(c);
            previousDigit = digit;
            continue;
        }
        if (digit != 0 && digit != previousDigit) {
            output.push_back(digit);
        }
        previousDigit = digit;
    }
    if (first == 0) {
        throw std::invalid_argument("no letters");
    }
    return std::string(1, first) + (output + "000").substr(0, 3);
}

// --- Test Suite ---

// java.util.Random's exact 48-bit LCG (only what this file needs).
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        r = u % bound;
        // Java: u - r + m < 0 detects int overflow; do the arithmetic unsigned.
        while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
            u = next(31);
            r = u % bound;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += "]";
    return out;
}

int main() {
    check(1, soundex("Jackson") == "J250" && soundex("Jaxen") == "J250",
          std::format("prompt example: Jackson and Jaxen both map to J250 | Got: {}, {}", soundex("Jackson"),
                      soundex("Jaxen")));

    struct Case {
        std::string name;
        std::string expected;
    };
    const std::vector<Case> cases = {
        {"Robert", "R163"}, {"Rupert", "R163"}, {"Rubin", "R150"}, {"Tymczak", "T522"}, {"Pfister", "P236"},
        {"Lee", "L000"}, {"A", "A000"}, {"Smith", "S530"}, {"Smythe", "S530"}, {"Ashcraft", "A226"},
        {"Honeyman", "H555"}, {"Washington", "W252"}, {"Lloyd", "L300"}, {"Gutierrez", "G362"},
    };
    int testNumber = 1;
    for (const Case& c : cases) {
        ++testNumber;
        std::string result = soundex(c.name);
        check(testNumber, result == c.expected && result == soundexByScanning(c.name),
              std::format("{} | Expected: {}, Got: {}, scanning: {}", c.name, c.expected, result,
                          soundexByScanning(c.name)));
    }

    ++testNumber;
    check(testNumber,
          soundex("JACKSON") == soundex("jackson") && soundex("jackson") == soundex("  Jack-son ") &&
              soundex("jackson") == "J250",
          "case, spaces and hyphens do not matter");

    ++testNumber;
    std::vector<std::string> errors;
    const std::vector<std::optional<std::string>> badNames = {std::string(""), std::string("123"), std::string(" - "),
                                                              std::nullopt};
    for (const std::optional<std::string>& bad : badNames) {
        try {
            soundex(bad);
            errors.push_back(bad.has_value() ? *bad : std::string("null"));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, errors.empty(),
          "a name with no letters (or null) raises IllegalArgumentException | Accepted: " + fmt(errors));

    ++testNumber;
    JavaRandom rng(156);
    std::vector<std::string> bad;
    bool onlyFourChars = true;
    for (int round = 0; round < 3000; ++round) {
        std::string name;
        int32_t length = 1 + rng.nextInt(10);
        for (int32_t i = 0; i < length; ++i) {
            name.push_back(static_cast<char>('a' + rng.nextInt(26)));
        }
        std::string result = soundex(name);
        onlyFourChars = onlyFourChars && result.size() == 4;
        bool digitsOnly = true;
        for (std::size_t i = 1; i < result.size(); ++i) {
            digitsOnly = digitsOnly && result[i] >= '0' && result[i] <= '9';
        }
        if (result != soundexByScanning(name) || result.size() != 4 || !(result[0] >= 'A' && result[0] <= 'Z') ||
            !digitsOnly || result[0] != toUpperAscii(name[0])) {
            bad.push_back(name);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, bad.size())));
    check(testNumber, bad.empty() && onlyFourChars,
          "3000 seeded random names: always one letter + three digits, first letter kept, and the two "
          "implementations agree | Bad: " + fmt(badHead));

    return failures > 0 ? 1 : 0;
}
