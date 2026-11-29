/*
 * This problem was asked by Indeed.
 *
 * Given a 32-bit positive integer N, determine whether it is a power of four
 * in faster than O(log N) time
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <fstream>
#include <iostream>
#include <iterator>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Minimal arbitrary-precision integer, just big enough for this file (schoolbook, base 2^32, little-endian
 * words). Only non-negative values are needed.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t v) {
        if (v < 0) {
            throw std::invalid_argument("BigInt::valueOf: negative values are not supported");
        }
        BigInt r;
        for (uint64_t u = static_cast<uint64_t>(v); u != 0; u >>= 32) {
            r.mag_.push_back(static_cast<uint32_t>(u));
        }
        return r;
    }

    static BigInt one() { return valueOf(1); }

    int signum() const { return mag_.empty() ? 0 : 1; }

    int bitLength() const {
        if (mag_.empty()) {
            return 0;
        }
        return static_cast<int>((mag_.size() - 1) * 32) + (32 - std::countl_zero(mag_.back()));
    }

    BigInt shiftLeft(int s) const {
        if (mag_.empty()) {
            return *this;
        }
        const size_t words = static_cast<size_t>(s / 32);
        const int bits = s % 32;
        BigInt r;
        r.mag_.assign(words, 0);
        uint32_t carry = 0;
        for (uint32_t w : mag_) {
            if (bits == 0) {
                r.mag_.push_back(w);
            } else {
                r.mag_.push_back((w << bits) | carry);
                carry = w >> (32 - bits);
            }
        }
        if (carry != 0) {
            r.mag_.push_back(carry);
        }
        return r;
    }

    /** Requires this >= o. */
    BigInt subtract(const BigInt& o) const {
        BigInt r;
        int64_t borrow = 0;
        for (size_t i = 0; i < mag_.size(); ++i) {
            int64_t diff = static_cast<int64_t>(mag_[i]) - borrow - (i < o.mag_.size() ? static_cast<int64_t>(o.mag_[i]) : 0);
            borrow = diff < 0 ? 1 : 0;
            if (diff < 0) {
                diff += (int64_t{1} << 32);
            }
            r.mag_.push_back(static_cast<uint32_t>(diff));
        }
        if (borrow != 0) {
            throw std::logic_error("BigInt::subtract would be negative");
        }
        r.trim();
        return r;
    }

    BigInt bitAnd(const BigInt& o) const {
        BigInt r;
        const size_t len = std::min(mag_.size(), o.mag_.size());
        for (size_t i = 0; i < len; ++i) {
            r.mag_.push_back(mag_[i] & o.mag_[i]);
        }
        r.trim();
        return r;
    }

    /** base^exponent by repeated multiplication with a small factor. */
    static BigInt pow(uint32_t base, int exponent) {
        BigInt r = one();
        for (int e = 0; e < exponent; ++e) {
            uint64_t carry = 0;
            for (uint32_t& w : r.mag_) {
                const uint64_t prod = static_cast<uint64_t>(w) * base + carry;
                w = static_cast<uint32_t>(prod);
                carry = prod >> 32;
            }
            if (carry != 0) {
                r.mag_.push_back(static_cast<uint32_t>(carry));
            }
        }
        return r;
    }

private:
    void trim() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
    }

    std::vector<uint32_t> mag_;
};

/**
 * Constant-time bit test, no loop and no division:
 * 1. n > 0 && (n & (n - 1)) == 0: exactly one bit is set, so n is a power of two (n - 1 turns that
 *    bit off and all lower bits on);
 * 2. (n & 0x55555555) != 0: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
 *    position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.
 * Together they mean "a single bit, at an even position".
 *
 * Valid for 32-bit positive integers (up to 2^32 - 1, which is why the parameter is an int64_t: the unsigned
 * 32-bit range does not fit in an int32_t); a larger value throws std::invalid_argument since the mask
 * would be too short. Zero and negative numbers are simply not powers of four.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
bool isPowerOfFour(int64_t n) {
    if (n >= (int64_t{1} << 32)) {
        throw std::invalid_argument("n must fit in 32 bits");
    }
    return n > 0 && (n & (n - 1)) == 0 && (n & 0x55555555LL) != 0;
}

/** The same idea for integers of any size: one set bit whose position (bitLength - 1) is even. */
bool isPowerOfFourAnySize(const BigInt& n) {
    return n.signum() > 0 && n.bitAnd(n.subtract(BigInt::one())).signum() == 0 && (n.bitLength() - 1) % 2 == 0;
}

/** Independent oracle: the O(log n) loop the prompt wants to beat. */
bool isPowerOfFourByDivision(int64_t n) {
    if (n < 1) {
        return false;
    }
    while (n % 4 == 0) {
        n /= 4;
    }
    return n == 1;
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <class E, class F>
bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

std::string fmt(const std::vector<int64_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i != 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

std::string fmt(const std::vector<std::string>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i != 0) {
            s += ", ";
        }
        s += v[i];
    }
    return s + "]";
}

std::vector<int64_t> firstThree(const std::vector<int64_t>& v) {
    return std::vector<int64_t>(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, v.size())));
}

/** Removes comments and string literals (string contents become empty "") so only real code remains. */
std::string stripCommentsAndStrings(const std::string& code) {
    std::string out;
    size_t i = 0;
    while (i < code.size()) {
        if (code.compare(i, 2, "/*") == 0) {
            const size_t end = code.find("*/", i + 2);
            i = end == std::string::npos ? code.size() : end + 2;
            out += ' ';
        } else if (code.compare(i, 2, "//") == 0) {
            while (i < code.size() && code[i] != '\n') {
                ++i;
            }
            out += ' ';
        } else if (code[i] == '"') {
            ++i;
            while (i < code.size() && code[i] != '"') {
                i += code[i] == '\\' ? 2 : 1;
            }
            ++i;
            out += "\"\"";
        } else {
            out += code[i++];
        }
    }
    return out;
}

/** Bodies (text between the braces) of every function whose declaration starts with the given signature text. */
std::vector<std::string> methodBodies(const std::string& source, const std::string& signature) {
    std::vector<std::string> bodies;
    size_t pos = source.find(signature);
    while (pos != std::string::npos) {
        const size_t open = source.find('{', pos + signature.size());
        int depth = 0;
        size_t i = open;
        for (; i < source.size(); i++) {
            const char c = source[i];
            if (c == '{') {
                depth++;
            } else if (c == '}') {
                depth--;
                if (depth == 0) {
                    break;
                }
            }
        }
        bodies.push_back(stripCommentsAndStrings(source.substr(open + 1, i - open - 1)));
        pos = source.find(signature, pos + signature.size());
    }
    return bodies;
}

/** Reads this very source file (path as compiled, so run from the repository root); empty if it cannot be opened. */
bool readOwnSource(std::string& out) {
    std::ifstream in(__FILE__);
    if (!in) {
        return false;
    }
    std::ostringstream buffer;
    buffer << in.rdbuf();
    out = buffer.str();
    return true;
}

/** Whole identifiers `for`/`while`/`do` plus any `/` or `%` character, in order of appearance. */
std::vector<std::string> forbiddenTokens(const std::string& body) {
    std::vector<std::string> found;
    size_t i = 0;
    while (i < body.size()) {
        const auto c = static_cast<unsigned char>(body[i]);
        if (c == '/' || c == '%') {
            found.emplace_back(1, body[i]);
            ++i;
        } else if (std::isalnum(c) != 0 || c == '_') {
            size_t j = i;
            while (j < body.size() && (std::isalnum(static_cast<unsigned char>(body[j])) != 0 || body[j] == '_')) {
                ++j;
            }
            const std::string word = body.substr(i, j - i);
            if (word == "for" || word == "while" || word == "do") {
                found.push_back(word);
            }
            i = j;
        } else {
            ++i;
        }
    }
    return found;
}

}  // namespace

int main() {
    const int64_t fourTo15 = int64_t{1} << 30;
    const std::vector<int64_t> inputs = {
        1, 4, 16, 64, 256, fourTo15,
        2, 8, 32, int64_t{1} << 31,
        0, -4, 3, 5, 12, 17,
        fourTo15 + 1, (int64_t{1} << 32) - 1,
    };
    const std::vector<bool> expected = {
        true, true, true, true, true, true,
        false, false, false, false,
        false, false, false, false, false, false,
        false, false,
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const bool result = isPowerOfFour(inputs[i]);
        check(number, result == expected[i], std::format("n={} | Expected: {}, Got: {}", inputs[i], static_cast<bool>(expected[i]), result));
    }

    number++;
    std::vector<int64_t> bad;
    for (int64_t n = 0; n < 70000; n++) {
        if (isPowerOfFour(n) != isPowerOfFourByDivision(n)) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(), "0..69999 match the division loop | Bad: " + fmt(firstThree(bad)));

    number++;
    bad.clear();
    for (int i = 0; i < 32; i++) {
        const int64_t p = int64_t{1} << i;
        const int bitLength = 64 - std::countl_zero(static_cast<uint64_t>(p));
        if (isPowerOfFour(p) != (bitLength % 2 == 1)) {
            bad.push_back(p);
        }
    }
    check(number, bad.empty(),
          "each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: " + fmt(firstThree(bad)));

    number++;
    const BigInt fourTo200 = BigInt::pow(4, 200);
    bool ok = isPowerOfFourAnySize(fourTo200) && !isPowerOfFourAnySize(fourTo200.shiftLeft(1));
    for (int64_t n = 0; n < 5000; n++) {
        ok = ok && (isPowerOfFourAnySize(BigInt::valueOf(n)) == isPowerOfFourByDivision(n));
    }
    check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999");

    number++;
    const bool threw = throwsAs<std::invalid_argument>([] { isPowerOfFour(int64_t{1} << 32); });
    check(number, threw, "a value that does not fit in 32 bits raises IllegalArgumentException");

    number++;
    std::string source;
    if (!readOwnSource(source)) {
        check(number, true, "the isPowerOfFour body has no loop and no division or modulo "
                            "(source file not found from this directory; check skipped)");
    } else {
        // The signature is assembled from two pieces so that this very line does not match it.
        const std::vector<std::string> bodies = methodBodies(source, std::string("bool isPowerOfFour") + "(int64_t");
        std::vector<std::string> found;
        for (const std::string& body : bodies) {
            for (const std::string& token : forbiddenTokens(body)) {
                found.push_back(token);
            }
        }
        check(number, bodies.size() == 1 && found.empty(),
              std::format("the isPowerOfFour body ({} found) has no loop and no division or modulo "
                          "(also inside compound assignments) | Found: {}", bodies.size(), fmt(found)));
    }

    return failures > 0 ? 1 : 0;
}
