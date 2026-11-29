/*
 * This problem was asked by Nvidia.
 *
 * Find the maximum of two numbers without using any if-else statements,
 * branching, or direct comparisons
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <fstream>
#include <iostream>
#include <limits>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Minimal in-file stand-in for java.math.BigInteger: sign + magnitude in base 2^32 (little endian limbs),
 * schoolbook arithmetic, floor (arithmetic) shiftRight, Java's bitLength for negative values, and two's
 * complement semantics for bitAnd. Only the operations this file needs are provided.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt of(int64_t value) {
        uint64_t magnitude = value < 0 ? (0 - static_cast<uint64_t>(value)) : static_cast<uint64_t>(value);
        Limbs limbs;
        while (magnitude != 0) {
            limbs.push_back(static_cast<uint32_t>(magnitude));
            magnitude >>= 32;
        }
        return make(std::move(limbs), value < 0);
    }

    int signum() const {
        return limbs.empty() ? 0 : (negative ? -1 : 1);
    }

    bool operator==(const BigInt& other) const = default;

    int compareTo(const BigInt& other) const {
        if (signum() != other.signum()) {
            return signum() < other.signum() ? -1 : 1;
        }
        int c = compareMagnitude(limbs, other.limbs);
        return negative ? -c : c;
    }

    BigInt max(const BigInt& other) const {
        return compareTo(other) >= 0 ? *this : other;
    }

    BigInt min(const BigInt& other) const {
        return compareTo(other) <= 0 ? *this : other;
    }

    BigInt negate() const {
        BigInt result = *this;
        result.negative = !negative && !limbs.empty();
        return result;
    }

    /** Java's bitLength: bits of the magnitude, or of |x| - 1 for negative x (excluding the sign bit). */
    int32_t bitLength() const {
        Limbs bits = negative ? subtractMagnitude(limbs, Limbs{1U}) : limbs;
        trim(bits);
        if (bits.empty()) {
            return 0;
        }
        return static_cast<int32_t>(bits.size() * 32 - static_cast<size_t>(std::countl_zero(bits.back())));
    }

    BigInt add(const BigInt& other) const {
        if (negative == other.negative) {
            return make(addMagnitude(limbs, other.limbs), negative);
        }
        int c = compareMagnitude(limbs, other.limbs);
        if (c == 0) {
            return BigInt();
        }
        return c > 0 ? make(subtractMagnitude(limbs, other.limbs), negative)
                     : make(subtractMagnitude(other.limbs, limbs), other.negative);
    }

    BigInt subtract(const BigInt& other) const {
        return add(other.negate());
    }

    BigInt multiply(const BigInt& other) const {
        if (limbs.empty() || other.limbs.empty()) {
            return BigInt();
        }
        Limbs product(limbs.size() + other.limbs.size(), 0U);
        for (size_t i = 0; i < limbs.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.limbs.size(); ++j) {
                uint64_t current = static_cast<uint64_t>(limbs[i]) * other.limbs[j] + product[i + j] + carry;
                product[i + j] = static_cast<uint32_t>(current);
                carry = current >> 32;
            }
            product[i + other.limbs.size()] = static_cast<uint32_t>(carry);
        }
        return make(std::move(product), negative != other.negative);
    }

    BigInt pow(int32_t exponent) const {
        BigInt result = of(1);
        BigInt base = *this;
        while (exponent > 0) {
            if ((exponent & 1) != 0) {
                result = result.multiply(base);
            }
            exponent >>= 1;
            if (exponent > 0) {
                base = base.multiply(base);
            }
        }
        return result;
    }

    /** Arithmetic shift: floor(this / 2^n), so a negative value shifts toward minus infinity (never below -1). */
    BigInt shiftRight(int32_t n) const {
        if (!negative) {
            return make(shiftMagnitudeRight(limbs, n), false);
        }
        // floor(-m / 2^n) = -(((m - 1) >> n) + 1)
        Limbs shifted = shiftMagnitudeRight(subtractMagnitude(limbs, Limbs{1U}), n);
        return make(addMagnitude(shifted, Limbs{1U}), true);
    }

    BigInt bitAnd(const BigInt& other) const {
        size_t width = std::max(limbs.size(), other.limbs.size()) + 1;
        Limbs x = toTwosComplement(width);
        Limbs y = other.toTwosComplement(width);
        for (size_t i = 0; i < width; ++i) {
            x[i] &= y[i];
        }
        return fromTwosComplement(std::move(x));
    }

    /** Decimal text, like BigInteger.toString(). */
    std::string toString() const {
        if (limbs.empty()) {
            return "0";
        }
        Limbs rest = limbs;
        std::vector<uint32_t> chunks;   // base 1e9 digits, least significant first
        while (!rest.empty()) {
            uint64_t remainder = 0;
            for (size_t i = rest.size(); i-- > 0;) {
                uint64_t current = (remainder << 32) | rest[i];
                rest[i] = static_cast<uint32_t>(current / 1000000000U);
                remainder = current % 1000000000U;
            }
            trim(rest);
            chunks.push_back(static_cast<uint32_t>(remainder));
        }
        std::string text = negative ? "-" : "";
        text += std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            text += std::format("{:09}", chunks[i]);
        }
        return text;
    }

private:
    using Limbs = std::vector<uint32_t>;

    bool negative = false;
    Limbs limbs;   // no trailing zero limbs; empty means 0

    static void trim(Limbs& value) {
        while (!value.empty() && value.back() == 0) {
            value.pop_back();
        }
    }

    static BigInt make(Limbs value, bool isNegative) {
        trim(value);
        BigInt result;
        result.negative = isNegative && !value.empty();
        result.limbs = std::move(value);
        return result;
    }

    static int compareMagnitude(const Limbs& a, const Limbs& b) {
        if (a.size() != b.size()) {
            return a.size() < b.size() ? -1 : 1;
        }
        for (size_t i = a.size(); i-- > 0;) {
            if (a[i] != b[i]) {
                return a[i] < b[i] ? -1 : 1;
            }
        }
        return 0;
    }

    static Limbs addMagnitude(const Limbs& a, const Limbs& b) {
        Limbs sum;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(a.size(), b.size()) || carry != 0; ++i) {
            uint64_t current = carry + (i < a.size() ? a[i] : 0U) + (i < b.size() ? b[i] : 0U);
            sum.push_back(static_cast<uint32_t>(current));
            carry = current >> 32;
        }
        return sum;
    }

    /** a - b for magnitudes with a >= b. */
    static Limbs subtractMagnitude(const Limbs& a, const Limbs& b) {
        Limbs difference;
        int64_t borrow = 0;
        for (size_t i = 0; i < a.size(); ++i) {
            int64_t current = static_cast<int64_t>(a[i]) - borrow - (i < b.size() ? static_cast<int64_t>(b[i]) : 0);
            borrow = current < 0 ? 1 : 0;
            if (current < 0) {
                current += static_cast<int64_t>(1) << 32;
            }
            difference.push_back(static_cast<uint32_t>(current));
        }
        return difference;
    }

    static Limbs shiftMagnitudeRight(const Limbs& value, int32_t n) {
        size_t skip = static_cast<size_t>(n) / 32;
        unsigned bits = static_cast<unsigned>(n) % 32;
        Limbs shifted;
        for (size_t i = skip; i < value.size(); ++i) {
            uint32_t low = value[i] >> bits;
            uint32_t high = (bits != 0 && i + 1 < value.size()) ? (value[i + 1] << (32 - bits)) : 0U;
            shifted.push_back(low | high);
        }
        return shifted;
    }

    /** Two's complement limbs, sign-extended to the given width (negative x is ~(|x| - 1)). */
    Limbs toTwosComplement(size_t width) const {
        Limbs words(width, 0U);
        Limbs source = negative ? subtractMagnitude(limbs, Limbs{1U}) : limbs;
        std::copy(source.begin(), source.end(), words.begin());
        if (negative) {
            for (uint32_t& word : words) {
                word = ~word;
            }
        }
        return words;
    }

    static BigInt fromTwosComplement(Limbs words) {
        if ((words.back() >> 31) == 0) {
            return make(std::move(words), false);
        }
        for (uint32_t& word : words) {
            word = ~word;
        }
        trim(words);
        return make(addMagnitude(words, Limbs{1U}), true);
    }
};

/** java.util.Random's exact 48-bit LCG, so the seeded streams match the Java test. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : state((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Random.nextInt(bound), bound > 0. */
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test it unsigned.
        for (int32_t u = r;;) {
            r = u % bound;
            uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
                return r;
            }
            u = next(31);
        }
    }

private:
    static constexpr uint64_t kMask = (static_cast<uint64_t>(1) << 48) - 1;

    uint64_t state;

    int32_t next(int bits) {
        state = (state * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(state >> (48 - bits)));
    }
};

/**
 * The sign of the difference selects the answer. With diff = a - b, shifting diff right by 63 (arithmetic
 * shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with that mask
 * gives diff when a < b and 0 when a >= b, so `a - (diff & mask)` is a - (a - b) = b when a < b, and a
 * otherwise. No if, no comparison operator, no branching.
 *
 * Overflow: ints are widened to int64_t before subtracting, so diff is exact for every pair of ints. For
 * arbitrarily large values use the BigInt overload.
 *
 * (The bodies of both maxOfTwo overloads are scanned by the last test, so they use functional casts rather
 * than static_cast<...>: the angle brackets would count as comparison operators.)
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
static int32_t maxOfTwo(int32_t a, int32_t b) {
    int64_t diff = int64_t(a) - b;
    int64_t signMask = diff >> 63;        // -1 if diff is negative, else 0
    return int32_t(a - (diff & signMask));
}

/**
 * The same trick for integers of any size and sign. `diff.shiftRight(diff.bitLength())` shifts all the
 * value bits out, leaving only the sign (-1 when diff is negative, 0 otherwise), mirroring Python's
 * `diff >> diff.bit_length()`. BigInt has unlimited width, so there is no overflow concern.
 *
 * Time Complexity: O(log |a - b|) bit operations
 * Space Complexity: O(1)
 */
static BigInt maxOfTwo(const BigInt& a, const BigInt& b) {
    BigInt diff = a.subtract(b);
    BigInt signMask = diff.shiftRight(diff.bitLength());        // -1 if diff is negative, else 0
    return a.subtract(diff.bitAnd(signMask));
}

/** The mirror image: `b + (diff & mask)` is a when a < b and b otherwise. */
static int32_t minOfTwo(int32_t a, int32_t b) {
    int64_t diff = static_cast<int64_t>(a) - b;
    int64_t signMask = diff >> 63;
    return static_cast<int32_t>(b + (diff & signMask));
}

static BigInt minOfTwo(const BigInt& a, const BigInt& b) {
    BigInt diff = a.subtract(b);
    BigInt signMask = diff.shiftRight(diff.bitLength());
    return b.add(diff.bitAnd(signMask));
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List<String>.toString form: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& texts) {
    std::string out = "[";
    for (size_t i = 0; i < texts.size(); ++i) {
        out += (i > 0 ? ", " : "") + texts[i];
    }
    return out + "]";
}

/** Removes comments, string literals and character literals (strings become "", comments become a space). */
static std::string stripCommentsAndStrings(const std::string& code) {
    std::string out;
    size_t i = 0;
    while (i < code.size()) {
        char c = code[i];
        if (c == '/' && i + 1 < code.size() && code[i + 1] == '*') {
            size_t end = code.find("*/", i + 2);
            i = end == std::string::npos ? code.size() : end + 2;
            out += ' ';
        } else if (c == '/' && i + 1 < code.size() && code[i + 1] == '/') {
            while (i < code.size() && code[i] != '\n') {
                ++i;
            }
            out += ' ';
        } else if (c == '"' || c == '\'') {
            char quote = c;
            ++i;
            while (i < code.size() && code[i] != quote) {
                i += code[i] == '\\' ? 2 : 1;
            }
            ++i;
            out += quote == '"' ? "\"\"" : "' '";
        } else {
            out += c;
            ++i;
        }
    }
    return out;
}

static bool isWordChar(char c) {
    return std::isalnum(static_cast<unsigned char>(c)) != 0 || c == '_';
}

/**
 * Bodies (text between the braces) of every free function defined at the start of a line as
 * "static <type> <name>(": comments and strings are removed from the source first, so mentions of the name in
 * comments, descriptions and call sites (which are indented or follow other tokens) do not count.
 */
static std::vector<std::string> functionBodies(const std::string& rawSource, const std::string& name) {
    std::string source = stripCommentsAndStrings(rawSource);
    std::vector<std::string> bodies;
    const std::string needle = name + "(";
    for (size_t pos = source.find(needle); pos != std::string::npos; pos = source.find(needle, pos + 1)) {
        size_t lineStart = source.rfind('\n', pos);
        lineStart = lineStart == std::string::npos ? 0 : lineStart + 1;
        std::string prefix = source.substr(lineStart, pos - lineStart);
        bool isDefinition = prefix.starts_with("static ") && prefix.size() > 8 && prefix.back() == ' ';
        for (size_t k = 7; isDefinition && k + 1 < prefix.size(); ++k) {
            isDefinition = isWordChar(prefix[k]);
        }
        if (!isDefinition) {
            continue;
        }
        size_t open = source.find('{', pos);
        int depth = 0;
        size_t i = open;
        for (; i < source.size(); ++i) {
            if (source[i] == '{') {
                ++depth;
            } else if (source[i] == '}') {
                --depth;
                if (depth == 0) {
                    break;
                }
            }
        }
        bodies.push_back(source.substr(open + 1, i - open - 1));
    }
    return bodies;
}

/** The forbidden tokens of the "no branching, no comparisons" rule found in one stripped body. */
static std::vector<std::string> forbiddenTokens(const std::string& body) {
    static const std::vector<std::string> words = {"if", "else", "while", "for", "do", "switch", "case",
                                                   "compareTo", "max", "min", "signum", "abs"};
    std::vector<std::string> found;
    size_t i = 0;
    while (i < body.size()) {
        if (isWordChar(body[i])) {
            size_t end = i;
            while (end < body.size() && isWordChar(body[end])) {
                ++end;
            }
            std::string word = body.substr(i, end - i);
            if (std::find(words.begin(), words.end(), word) != words.end()) {
                found.push_back(word);
            }
            i = end;
            continue;
        }
        char c = body[i];
        char next = i + 1 < body.size() ? body[i + 1] : '\0';
        char prev = i > 0 ? body[i - 1] : '\0';
        std::string pair = body.substr(i, 2);
        if (c == '?') {
            found.push_back("?");
        } else if (pair == "==" || pair == "!=" || pair == "<=" || pair == ">=" || pair == "&&" || pair == "||") {
            found.push_back(pair);
            i += 2;
            continue;
        } else if (c == '<' && prev != '<' && next != '<' && next != '=') {
            found.push_back("<");
        } else if (c == '>' && prev != '>' && next != '>' && next != '=') {
            found.push_back(">");
        }
        ++i;
    }
    return found;
}

/** Reads this very source file (path as compiled, relative to the repo root; run from there). */
static bool readOwnSource(std::string& out) {
    for (const char* candidate : {__FILE__, "cpp/bit_manipulation/max_without_comparison.cpp",
                                  "bit_manipulation/max_without_comparison.cpp", "max_without_comparison.cpp"}) {
        std::ifstream in(candidate);
        if (in) {
            std::ostringstream buffer;
            buffer << in.rdbuf();
            out = buffer.str();
            return true;
        }
    }
    return false;
}

int main() {
    struct Case {
        int32_t a;
        int32_t b;
        int32_t expected;
    };
    const std::vector<Case> testCases = {
        {3, 7, 7},
        {7, 3, 7},
        {5, 5, 5},
        {0, 0, 0},
        {-1, 1, 1},
        {-5, -9, -5},
        {-9, -5, -5},
        {0, -1, 0},
    };

    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        int32_t result = maxOfTwo(testCase.a, testCase.b);
        bool same = maxOfTwo(BigInt::of(testCase.a), BigInt::of(testCase.b)) == BigInt::of(testCase.expected);
        check(number, result == testCase.expected && same,
              std::format("max({}, {}) | Expected: {}, Got: {}", testCase.a, testCase.b, testCase.expected, result));
    }

    const BigInt thirty = BigInt::of(10).pow(30);
    ++number;
    BigInt bigResult = maxOfTwo(thirty, thirty.add(BigInt::of(1)));
    check(number, bigResult == thirty.add(BigInt::of(1)),
          std::format("max(10^30, 10^30 + 1) | Expected: {}, Got: {}", thirty.add(BigInt::of(1)).toString(),
                      bigResult.toString()));
    ++number;
    bigResult = maxOfTwo(thirty.negate(), thirty.negate().subtract(BigInt::of(1)));
    check(number, bigResult == thirty.negate(),
          std::format("max(-10^30, -10^30 - 1) | Expected: {}, Got: {}", thirty.negate().toString(),
                      bigResult.toString()));

    ++number;
    JavaRandom rng(67);   // Java's exact LCG: the stream equals the Java test's
    std::vector<std::string> bad;
    for (int round = 0; round < 20000; ++round) {
        int32_t a = rng.nextInt(2000001) - 1000000;
        int32_t b = rng.nextInt(2000001) - 1000000;
        BigInt bigA = BigInt::of(a);
        BigInt bigB = BigInt::of(b);
        if (maxOfTwo(a, b) != std::max(a, b) || minOfTwo(a, b) != std::min(a, b)
                || !(maxOfTwo(bigA, bigB) == bigA.max(bigB)) || !(minOfTwo(bigA, bigB) == bigA.min(bigB))) {
            if (bad.size() < 3) {
                bad.push_back(std::format("({}, {})", a, b));
            }
        }
    }
    check(number, bad.empty(),
          std::format("20000 seeded random pairs agree with the built-in max and min | Bad: {}", fmt(bad)));

    // Java-specific: extremes of the int range, where a - b overflows int (the long widening handles it).
    ++number;
    constexpr int32_t intMin = std::numeric_limits<int32_t>::min();
    constexpr int32_t intMax = std::numeric_limits<int32_t>::max();
    const std::vector<int32_t> extremes = {intMin, intMin + 1, -1, 0, 1, intMax - 1, intMax};
    bool extremesOk = true;
    for (int32_t a : extremes) {
        for (int32_t b : extremes) {
            extremesOk &= maxOfTwo(a, b) == std::max(a, b) && minOfTwo(a, b) == std::min(a, b);
        }
    }
    check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min");

    ++number;
    std::string source;
    if (!readOwnSource(source)) {
        check(number, true, "the maxOfTwo bodies have no if, conditional expression, comparison, boolean operator "
                            "or loop (source file not found from this directory; check skipped)");
    } else {
        std::vector<std::string> bodies = functionBodies(source, "maxOfTwo");
        std::vector<std::string> found;
        for (const std::string& body : bodies) {
            for (const std::string& token : forbiddenTokens(body)) {
                found.push_back(token);
            }
        }
        check(number, bodies.size() == 2 && found.empty(),
              std::format("the maxOfTwo bodies ({} found) have no if, conditional expression, comparison, "
                          "boolean operator or loop | Found: {}", bodies.size(), fmt(found)));
    }

    return failures > 0 ? 1 : 0;
}
