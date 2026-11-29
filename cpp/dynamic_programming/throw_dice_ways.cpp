/*
 * This problem was asked by Spotify.
 *
 * Write a function, throwDice(N, faces, total), that determines how many
 * ways it is possible to throw N dice with some number of faces each to get a
 * specific total.
 *
 * For example, throwDice(3, 6, 7) should equal 15
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Stand-in for java.math.BigInteger: a minimal NON-NEGATIVE big integer (base 1e9, little-endian limbs) with just
 * what this file needs (add, subtract with a >= b, multiply by a small int, equality, decimal string). It is
 * needed because 6^60 (about 4.9e46) exceeds 128 bits.
 */
class BigInt {
public:
    BigInt() = default;
    explicit BigInt(uint64_t value) {
        while (value > 0) {
            limbs_.push_back(static_cast<uint32_t>(value % kBase));
            value /= kBase;
        }
    }

    BigInt add(const BigInt& other) const {
        BigInt result;
        uint32_t carry = 0;
        for (size_t i = 0; i < std::max(limbs_.size(), other.limbs_.size()) || carry != 0; i++) {
            uint64_t sum = carry;
            if (i < limbs_.size()) {
                sum += limbs_[i];
            }
            if (i < other.limbs_.size()) {
                sum += other.limbs_[i];
            }
            result.limbs_.push_back(static_cast<uint32_t>(sum % kBase));
            carry = static_cast<uint32_t>(sum / kBase);
        }
        return result;
    }

    /** Requires this >= other (the caller only subtracts terms the value already contains). */
    BigInt subtract(const BigInt& other) const {
        BigInt result;
        int64_t borrow = 0;
        for (size_t i = 0; i < limbs_.size(); i++) {
            int64_t diff = static_cast<int64_t>(limbs_[i]) - borrow;
            if (i < other.limbs_.size()) {
                diff -= other.limbs_[i];
            }
            borrow = 0;
            if (diff < 0) {
                diff += kBase;
                borrow = 1;
            }
            result.limbs_.push_back(static_cast<uint32_t>(diff));
        }
        if (borrow != 0) {
            throw std::logic_error("BigInt subtraction would be negative");
        }
        result.trim();
        return result;
    }

    BigInt multiply(uint32_t factor) const {
        BigInt result;
        uint64_t carry = 0;
        for (size_t i = 0; i < limbs_.size() || carry != 0; i++) {
            uint64_t product = carry;
            if (i < limbs_.size()) {
                product += static_cast<uint64_t>(limbs_[i]) * factor;
            }
            result.limbs_.push_back(static_cast<uint32_t>(product % kBase));
            carry = product / kBase;
        }
        result.trim();
        return result;
    }

    static BigInt pow(uint32_t base, int32_t exponent) {
        BigInt result(1);
        for (int32_t i = 0; i < exponent; i++) {
            result = result.multiply(base);
        }
        return result;
    }

    bool operator==(const BigInt& other) const { return limbs_ == other.limbs_; }

    std::string toString() const {
        if (limbs_.empty()) {
            return "0";
        }
        std::string out = std::to_string(limbs_.back());
        for (size_t i = limbs_.size() - 1; i-- > 0;) {
            std::string part = std::to_string(limbs_[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    static constexpr uint32_t kBase = 1000000000U;
    std::vector<uint32_t> limbs_;  // no trailing zero limbs; empty means 0

    void trim() {
        while (!limbs_.empty() && limbs_.back() == 0) {
            limbs_.pop_back();
        }
    }
};

/**
 * Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is what
 * gives 15 for three six-sided dice summing to 7.
 *
 * DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
 * value 1..faces, so
 *
 *     new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
 *
 * a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed,
 * so one die costs O(total) rather than O(total * faces). Sums above {@code total} are never needed and are
 * not stored. The counts are BigInt values (Java's BigInteger) because they grow like faces^n (the tests use
 * 6^60).
 *
 * n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Throws
 * std::invalid_argument for negative n or faces; a negative total has 0 ways. The table holds total + 1
 * entries, so total must fit an int array.
 *
 * Time Complexity: O(n * total)
 * Space Complexity: O(total)
 */
BigInt throwDice(int32_t n, int32_t faces, int32_t total) {
    if (n < 0 || faces < 0) {
        throw std::invalid_argument("n and faces must not be negative");
    }
    if (total < 0) {
        return BigInt();
    }

    const auto size = static_cast<size_t>(total) + 1;
    std::vector<BigInt> ways(size);
    ways[0] = BigInt(1);
    for (int32_t die = 0; die < n; die++) {
        std::vector<BigInt> next(size);
        BigInt window;                                         // sum of ways[t - faces .. t - 1]
        for (size_t t = 0; t < size; t++) {
            next[t] = window;
            window = window.add(ways[t]);
            if (static_cast<int64_t>(t) - faces >= 0) {
                window = window.subtract(ways[t - static_cast<size_t>(faces)]);
            }
        }
        ways = std::move(next);
    }
    return ways[static_cast<size_t>(total)];
}

/** Independent oracle: enumerate every outcome (a plain recursion over the dice). */
int64_t throwDiceBruteForce(int32_t n, int32_t faces, int32_t total) {
    if (n == 0) {
        return total == 0 ? 1 : 0;
    }
    int64_t count = 0;
    for (int32_t face = 1; face <= faces; face++) {
        count += throwDiceBruteForce(n - 1, faces, total - face);
    }
    return count;
}

// --- Test Suite ---

/** list.subList(0, min(k, size)) printed Java-style: [a, b]. */
std::string fmtHead(const std::vector<std::string>& values, size_t k) {
    std::string out = "[";
    for (size_t i = 0; i < std::min(k, values.size()); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

std::string tuple(int32_t a, int32_t b, int32_t c) {
    return std::format("({}, {}, {})", a, b, c);
}

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::vector<int32_t>> cases = {
        {3, 6, 7}, {2, 6, 7}, {1, 6, 3}, {1, 6, 7}, {2, 6, 12}, {2, 6, 13}, {3, 6, 10}, {3, 6, 3}, {3, 6, 18},
        {3, 6, 2}, {4, 6, 14}, {2, 2, 3}, {5, 1, 5}, {0, 6, 0}, {0, 6, 1}, {3, 0, 0}, {2, 6, -1},
    };
    const std::vector<int64_t> expecteds = {15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0};
    int number = 0;
    for (size_t i = 0; i < cases.size(); i++) {
        number++;
        const BigInt result = throwDice(cases[i][0], cases[i][1], cases[i][2]);
        check(number, result == BigInt(static_cast<uint64_t>(expecteds[i])),
              std::format("throwDice({}, {}, {}) | Expected: {}, Got: {}", cases[i][0], cases[i][1], cases[i][2],
                          expecteds[i], result.toString()));
    }

    number++;
    std::vector<std::string> bad;
    for (int32_t n = 0; n < 5; n++) {
        for (int32_t faces = 0; faces < 6; faces++) {
            for (int32_t total = -1; total < 27; total++) {
                if (!(throwDice(n, faces, total) == BigInt(static_cast<uint64_t>(throwDiceBruteForce(n, faces, total))))) {
                    bad.push_back(tuple(n, faces, total));
                }
            }
        }
    }
    check(number, bad.empty(), "n 0..4, faces 0..5, every total: matches full enumeration | Bad: " + fmtHead(bad, 3));

    number++;
    bad.clear();
    for (int32_t n = 1; n < 7; n++) {
        for (int32_t faces = 1; faces < 8; faces++) {
            for (int32_t total = 0; total < n * faces + 3; total++) {
                if (!(throwDice(n, faces, total) == throwDice(n, faces, n * (faces + 1) - total))) {
                    bad.push_back(tuple(n, faces, total));
                }
            }
        }
    }
    check(number, bad.empty(),
          "symmetry: total t and N*(faces+1) - t have equally many ways | Bad: " + fmtHead(bad, 3));

    number++;
    const int32_t n = 60;
    const int32_t faces = 6;
    BigInt everything;
    for (int32_t total = 0; total <= n * faces; total++) {
        everything = everything.add(throwDice(n, faces, total));
    }
    check(number, everything == BigInt::pow(static_cast<uint32_t>(faces), n),
          "60 dice: counts over all totals add up to exactly 6^60");

    number++;
    const std::vector<std::vector<int32_t>> invalidArgs = {{-1, 6, 3}, {2, -1, 3}};
    for (const auto& args2 : invalidArgs) {
        const std::string label = tuple(args2[0], args2[1], args2[2]);
        try {
            throwDice(args2[0], args2[1], args2[2]);
            check(number, false, label + " | Expected: IllegalArgumentException");
        } catch (const std::invalid_argument&) {
            check(number, true, label + " raises IllegalArgumentException");
        }
        number++;
    }

    return failures > 0 ? 1 : 0;
}
