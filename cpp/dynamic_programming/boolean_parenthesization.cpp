/*
 * This problem was asked by Quantcast.
 *
 * You are presented with an array representing a Boolean expression. The
 * elements are of two kinds:
 *
 * T and F, representing the values True and False.
 * &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
 * Determine the number of ways to group the array elements using parentheses
 * so that the entire expression evaluates to True.
 *
 * For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
 * there are two acceptable groupings: (F | T) & T and F | (T & T)
 */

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
 * Minimal in-file arbitrary-precision NON-NEGATIVE integer (base 2^32, schoolbook algorithms) standing in for
 * java.math.BigInteger. Every count in this file is >= 0, so only add, subtract (never below zero), multiply,
 * comparison, toString and an exact conversion to int64_t are provided.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t v) {
        if (v < 0) {
            throw std::invalid_argument("BigInt holds non-negative values only");
        }
        BigInt r;
        uint64_t u = static_cast<uint64_t>(v);
        while (u != 0) {
            r.mag_.push_back(static_cast<uint32_t>(u & 0xFFFFFFFFULL));
            u >>= 32;
        }
        return r;
    }

    BigInt add(const BigInt& other) const {
        BigInt r;
        const size_t size = std::max(mag_.size(), other.mag_.size());
        uint64_t carry = 0;
        for (size_t i = 0; i < size; ++i) {
            const uint64_t a = i < mag_.size() ? mag_[i] : 0;
            const uint64_t b = i < other.mag_.size() ? other.mag_[i] : 0;
            const uint64_t sum = a + b + carry;
            r.mag_.push_back(static_cast<uint32_t>(sum & 0xFFFFFFFFULL));
            carry = sum >> 32;
        }
        if (carry != 0) {
            r.mag_.push_back(static_cast<uint32_t>(carry));
        }
        return r;
    }

    /** this - other; the result must not be negative. */
    BigInt subtract(const BigInt& other) const {
        if (compareTo(other) < 0) {
            throw std::domain_error("negative result is not supported");
        }
        BigInt r;
        int64_t borrow = 0;
        for (size_t i = 0; i < mag_.size(); ++i) {
            int64_t diff = static_cast<int64_t>(mag_[i]) - borrow - (i < other.mag_.size() ? other.mag_[i] : 0);
            if (diff < 0) {
                diff += int64_t{1} << 32;
                borrow = 1;
            } else {
                borrow = 0;
            }
            r.mag_.push_back(static_cast<uint32_t>(diff));
        }
        r.trim();
        return r;
    }

    BigInt multiply(const BigInt& other) const {
        BigInt r;
        if (mag_.empty() || other.mag_.empty()) {
            return r;
        }
        r.mag_.assign(mag_.size() + other.mag_.size(), 0);
        for (size_t i = 0; i < mag_.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.mag_.size(); ++j) {
                const uint64_t cur = r.mag_[i + j] + static_cast<uint64_t>(mag_[i]) * other.mag_[j] + carry;
                r.mag_[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
                carry = cur >> 32;
            }
            r.mag_[i + other.mag_.size()] += static_cast<uint32_t>(carry);
        }
        r.trim();
        return r;
    }

    /** Like BigInteger.pow for a small non-negative exponent (plain repeated multiplication). */
    BigInt pow(int32_t exponent) const {
        BigInt r = valueOf(1);
        for (int32_t i = 0; i < exponent; ++i) {
            r = r.multiply(*this);
        }
        return r;
    }

    int compareTo(const BigInt& other) const {
        if (mag_.size() != other.mag_.size()) {
            return mag_.size() < other.mag_.size() ? -1 : 1;
        }
        for (size_t i = mag_.size(); i-- > 0;) {
            if (mag_[i] != other.mag_[i]) {
                return mag_[i] < other.mag_[i] ? -1 : 1;
            }
        }
        return 0;
    }

    bool operator==(const BigInt& other) const {
        return mag_ == other.mag_;
    }

    /** Like BigInteger.longValueExact: throws std::overflow_error if the value does not fit in 63 bits. */
    int64_t longValueExact() const {
        if (mag_.size() > 2 || (mag_.size() == 2 && (mag_[1] & 0x80000000U) != 0)) {
            throw std::overflow_error("BigInteger out of long range");
        }
        uint64_t v = 0;
        for (size_t i = mag_.size(); i-- > 0;) {
            v = (v << 32) | mag_[i];
        }
        return static_cast<int64_t>(v);
    }

    std::string toString() const {
        if (mag_.empty()) {
            return "0";
        }
        std::vector<uint32_t> work = mag_;
        std::vector<uint32_t> chunks;
        while (!work.empty()) {
            uint64_t rem = 0;
            for (size_t i = work.size(); i-- > 0;) {
                const uint64_t cur = (rem << 32) | work[i];
                work[i] = static_cast<uint32_t>(cur / 1000000000ULL);
                rem = cur % 1000000000ULL;
            }
            chunks.push_back(static_cast<uint32_t>(rem));
            while (!work.empty() && work.back() == 0) {
                work.pop_back();
            }
        }
        std::string out = std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            const std::string part = std::to_string(chunks[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    std::vector<uint32_t> mag_;  // little-endian, no leading zero words

    void trim() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
    }
};

/** An expression: operands and operators alternate; an empty optional stands for Java's null element. */
using Tokens = std::vector<std::optional<std::string>>;

namespace {

const char* const kBadExpression = "expected operands T/F alternating with operators &, |, ^";

bool isToken(const std::optional<std::string>& t, const char* text) {
    return t.has_value() && *t == text;
}

/** Validates the token array and returns {operands, operators}. */
std::pair<std::vector<std::string>, std::vector<std::string>> split(const Tokens& tokens) {
    if (tokens.size() % 2 == 0) {
        throw std::invalid_argument(kBadExpression);
    }
    const size_t operandCount = tokens.size() / 2 + 1;
    std::vector<std::string> operands(operandCount);
    std::vector<std::string> operators(operandCount - 1);
    for (size_t i = 0; i < tokens.size(); ++i) {
        const std::optional<std::string>& t = tokens[i];
        if (i % 2 == 0) {
            if (!isToken(t, "T") && !isToken(t, "F")) {
                throw std::invalid_argument(kBadExpression);
            }
            operands[i / 2] = *t;
        } else {
            if (!isToken(t, "&") && !isToken(t, "|") && !isToken(t, "^")) {
                throw std::invalid_argument(kBadExpression);
            }
            operators[i / 2] = *t;
        }
    }
    return {operands, operators};
}

std::vector<bool> evaluate(const std::vector<bool>& values, const std::vector<std::string>& operators, size_t i,
                           size_t j) {
    std::vector<bool> results;
    if (i == j) {
        results.push_back(values[i]);
        return results;
    }
    for (size_t k = i; k < j; ++k) {
        const std::vector<bool> lefts = evaluate(values, operators, i, k);
        const std::vector<bool> rights = evaluate(values, operators, k + 1, j);
        for (const bool left : lefts) {
            for (const bool right : rights) {
                const std::string& op = operators[k];
                results.push_back(op == "&" ? (left && right) : op == "|" ? (left || right) : (left != right));
            }
        }
    }
    return results;
}

}  // namespace

/**
 * Interval DP. For the operands i..j (a contiguous part of the expression) let true[i][j] and false[i][j] be
 * the number of ways to parenthesise just that part so it evaluates to True / to False. The LAST operator
 * applied in any grouping of i..j is some operator k splitting it into i..k and k+1..j, each grouped
 * independently. With (lt, lf) and (rt, rf) the counts of the two halves and
 * total = (lt + lf) * (rt + rf) the number of combined groupings:
 *  - `&` is True when both sides are True: lt * rt
 *  - `|` is True unless both are False: total - lf * rf
 *  - `^` is True when exactly one side is True: lt * rf + lf * rt
 * and the rest of total evaluate to False. A single operand has exactly one way: T counts as (1 true,
 * 0 false) and F as (0, 1).
 *
 * `tokens` is an array like {"F", "|", "T", "&", "T"} of operands and operators alternating,
 * starting and ending with an operand (otherwise std::invalid_argument; so an empty array is also
 * an error). Counts can be huge (the number of groupings is a Catalan number), so they are BigInt.
 *
 * Time Complexity: O(n^3), n = number of operands
 * Space Complexity: O(n^2)
 */
BigInt countTrueGroupings(const Tokens& tokens) {
    const auto [operands, operators] = split(tokens);
    const size_t n = operands.size();
    std::vector<std::vector<BigInt>> trueWays(n, std::vector<BigInt>(n));
    std::vector<std::vector<BigInt>> falseWays(n, std::vector<BigInt>(n));
    for (size_t i = 0; i < n; ++i) {
        const bool isTrue = operands[i] == "T";
        trueWays[i][i] = isTrue ? BigInt::valueOf(1) : BigInt::valueOf(0);
        falseWays[i][i] = isTrue ? BigInt::valueOf(0) : BigInt::valueOf(1);
    }

    for (size_t length = 2; length <= n; ++length) {
        for (size_t i = 0; i + length - 1 < n; ++i) {
            const size_t j = i + length - 1;
            for (size_t k = i; k < j; ++k) {
                const BigInt& lt = trueWays[i][k];
                const BigInt& lf = falseWays[i][k];
                const BigInt& rt = trueWays[k + 1][j];
                const BigInt& rf = falseWays[k + 1][j];
                const BigInt total = lt.add(lf).multiply(rt.add(rf));
                const std::string& op = operators[k];
                BigInt waysTrue;
                if (op == "&") {
                    waysTrue = lt.multiply(rt);
                } else if (op == "|") {
                    waysTrue = total.subtract(lf.multiply(rf));
                } else {
                    waysTrue = lt.multiply(rf).add(lf.multiply(rt));
                }
                trueWays[i][j] = trueWays[i][j].add(waysTrue);
                falseWays[i][j] = falseWays[i][j].add(total.subtract(waysTrue));
            }
        }
    }
    return trueWays[0][n - 1];
}

/**
 * Independent oracle: literally build every grouping, evaluate it with C++'s own boolean operators, and
 * return the list of results (one entry per grouping, so its length is a Catalan number).
 */
std::vector<bool> valuesOfAllGroupings(const Tokens& tokens) {
    const auto [operandTokens, operators] = split(tokens);
    std::vector<bool> values(operandTokens.size());
    for (size_t i = 0; i < values.size(); ++i) {
        values[i] = operandTokens[i] == "T";
    }
    return evaluate(values, operators, 0, values.size() - 1);
}

// --- Test Suite ---

namespace {

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

    bool nextBoolean() {
        return next(1) != 0;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int64_t countTrue(const std::vector<bool>& values) {
    int64_t count = 0;
    for (const bool v : values) {
        if (v) {
            ++count;
        }
    }
    return count;
}

BigInt big(int64_t v) {
    return BigInt::valueOf(v);
}

/** Java's Arrays.toString for a String[] (null elements print as null). */
std::string arrayToString(const Tokens& tokens) {
    std::string out = "[";
    for (size_t i = 0; i < tokens.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += tokens[i] ? *tokens[i] : std::string("null");
    }
    return out + "]";
}

/** String.join(" ", tokens). */
std::string join(const Tokens& tokens) {
    std::string out;
    for (size_t i = 0; i < tokens.size(); ++i) {
        if (i > 0) {
            out += ' ';
        }
        out += tokens[i] ? *tokens[i] : std::string("null");
    }
    return out;
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    BigInt result = countTrueGroupings({"F", "|", "T", "&", "T"});
    check(1, result == big(2),
          std::format("prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: {}", result.toString()));

    check(2, countTrueGroupings({"T"}) == big(1) && countTrueGroupings({"F"}) == big(0), "a single operand");

    const std::vector<Tokens> testTokens = {
        {"T", "&", "F"},
        {"T", "|", "F"},
        {"T", "^", "T"},
        {"T", "^", "F"},
        {"T", "^", "T", "^", "T"},
        {"F", "^", "F", "^", "F"},
        {"T", "|", "T", "|", "T"},
        {"F", "&", "T", "^", "T"},
    };
    const std::vector<int64_t> testExpected = {0, 1, 0, 1, 2, 0, 2, 1};
    int testNumber = 2;
    for (size_t c = 0; c < testTokens.size(); ++c) {
        ++testNumber;
        const BigInt got = countTrueGroupings(testTokens[c]);
        const int64_t oracle = countTrue(valuesOfAllGroupings(testTokens[c]));
        check(testNumber, got == big(testExpected[c]) && oracle == testExpected[c],
              std::format("{} | Expected: {}, Got: {}, enumeration: {}", join(testTokens[c]), testExpected[c],
                          got.toString(), oracle));
    }

    ++testNumber;
    const std::vector<Tokens> malformed = {
        {}, {"T", "&"}, {"&", "T"}, {"T", "T"}, {"T", "+", "F"}, {"T", "&", "X"}, {"T", "&", "F", "|"},
        {std::nullopt}, {"T", std::nullopt, "F"},
    };
    std::vector<std::string> accepted;
    for (const Tokens& bad : malformed) {
        try {
            countTrueGroupings(bad);
            accepted.push_back(arrayToString(bad));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    std::string acceptedText = "[";
    for (size_t i = 0; i < accepted.size(); ++i) {
        acceptedText += (i > 0 ? ", " : "") + accepted[i];
    }
    acceptedText += "]";
    check(testNumber, accepted.empty(),
          "malformed expressions raise IllegalArgumentException | Accepted: " + acceptedText);

    ++testNumber;
    Random rng(123);
    int badCount = 0;
    for (int round = 0; round < 600; ++round) {
        const int32_t operandCount = 1 + rng.nextInt(8);
        Tokens tokens(static_cast<size_t>(2 * operandCount - 1));
        tokens[0] = rng.nextBoolean() ? "T" : "F";
        for (size_t i = 1; i < static_cast<size_t>(operandCount); ++i) {
            tokens[2 * i - 1] = std::string(1, "&|^"[rng.nextInt(3)]);
            tokens[2 * i] = rng.nextBoolean() ? "T" : "F";
        }
        if (!(countTrueGroupings(tokens) == big(countTrue(valuesOfAllGroupings(tokens))))) {
            ++badCount;
        }
    }
    check(testNumber, badCount == 0,
          std::format("600 seeded random expressions of up to 8 operands match the enumeration of every grouping "
                      "| Bad: {}",
                      badCount));

    ++testNumber;
    const int64_t catalan5 = 42;  // C(10, 5) / 6
    const Tokens sixOperands = {"T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T"};
    const int64_t trueWays = countTrueGroupings(sixOperands).longValueExact();
    const int64_t allGroupings = static_cast<int64_t>(valuesOfAllGroupings(sixOperands).size());
    const int64_t falseWays = allGroupings - trueWays;
    check(testNumber, trueWays + falseWays == catalan5 && allGroupings == catalan5,
          std::format("a 6-operand expression has Catalan(5) = {} groupings in total, split into {} true and {} false",
                      catalan5, trueWays, falseWays));

    ++testNumber;
    Tokens longExpression(81);
    longExpression[0] = "T";
    for (size_t i = 0; i < 40; ++i) {
        longExpression[1 + 2 * i] = "^";
        longExpression[2 + 2 * i] = "T";
    }
    const BigInt longCount = countTrueGroupings(longExpression);
    check(testNumber, longCount.compareTo(big(10).pow(20)) > 0,
          std::format("41 operands: the count is an exact big integer ({})", longCount.toString()));

    return failures > 0 ? 1 : 0;
}
