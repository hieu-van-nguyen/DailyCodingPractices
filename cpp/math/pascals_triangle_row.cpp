/*
 * This problem was asked by Stitch Fix.
 *
 * Pascal's triangle is a triangular array of integers constructed with the
 * following formula:
 *
 * - The first row consists of the number 1.
 * - For each subsequent row, each element is the sum of the numbers directly
 *   above it, on either side.
 *
 * For example, here are the first few rows:
 *
 *     1
 *    1 1
 *   1 2 1
 *  1 3 3 1
 * 1 4 6 4 1
 *
 * Given an input k, return the kth row of Pascal's triangle.
 *
 * Bonus: Can you do this using only O(k) space?
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Minimal non-negative big integer (base 1e9, little-endian limbs) standing in for java.math.BigInteger.
 * Only the operations this file needs: add, multiply/divide by a small value, exact big / big division
 * (schoolbook, quotient digit found by binary search), power of two, comparison and decimal printing.
 */
class BigInt {
public:
    static constexpr uint32_t kBase = 1000000000U;

    BigInt() = default;

    explicit BigInt(uint64_t value) {
        while (value > 0) {
            limbs_.push_back(static_cast<uint32_t>(value % kBase));
            value /= kBase;
        }
    }

    BigInt add(const BigInt& other) const {
        BigInt result;
        const size_t size = std::max(limbs_.size(), other.limbs_.size());
        uint32_t carry = 0;
        for (size_t i = 0; i < size || carry != 0; ++i) {
            uint32_t sum = carry;
            if (i < limbs_.size()) {
                sum += limbs_[i];
            }
            if (i < other.limbs_.size()) {
                sum += other.limbs_[i];
            }
            carry = sum >= kBase ? 1U : 0U;
            if (carry != 0) {
                sum -= kBase;
            }
            result.limbs_.push_back(sum);
        }
        return result;
    }

    BigInt multiply(uint32_t small) const {
        BigInt result;
        uint64_t carry = 0;
        for (const uint32_t limb : limbs_) {
            const uint64_t cur = static_cast<uint64_t>(limb) * small + carry;
            result.limbs_.push_back(static_cast<uint32_t>(cur % kBase));
            carry = cur / kBase;
        }
        while (carry > 0) {
            result.limbs_.push_back(static_cast<uint32_t>(carry % kBase));
            carry /= kBase;
        }
        result.trim();
        return result;
    }

    BigInt multiply(const BigInt& other) const {
        if (limbs_.empty() || other.limbs_.empty()) {
            return BigInt();
        }
        std::vector<uint64_t> acc(limbs_.size() + other.limbs_.size() + 1, 0);
        for (size_t i = 0; i < limbs_.size(); ++i) {
            uint64_t carry = 0;
            for (size_t j = 0; j < other.limbs_.size() || carry != 0; ++j) {
                uint64_t cur = acc[i + j] + carry;
                if (j < other.limbs_.size()) {
                    cur += static_cast<uint64_t>(limbs_[i]) * other.limbs_[j];
                }
                acc[i + j] = cur % kBase;
                carry = cur / kBase;
            }
        }
        BigInt result;
        for (const uint64_t limb : acc) {
            result.limbs_.push_back(static_cast<uint32_t>(limb));
        }
        result.trim();
        return result;
    }

    /** Exact-or-truncating division by a small positive value. */
    BigInt divide(uint32_t small) const {
        BigInt result;
        result.limbs_.assign(limbs_.size(), 0);
        uint64_t rem = 0;
        for (size_t i = limbs_.size(); i-- > 0;) {
            const uint64_t cur = rem * kBase + limbs_[i];
            result.limbs_[i] = static_cast<uint32_t>(cur / small);
            rem = cur % small;
        }
        result.trim();
        return result;
    }

    /** Truncating big / big division (divisor must be non-zero). */
    BigInt divide(const BigInt& divisor) const {
        if (divisor.limbs_.empty()) {
            throw std::domain_error("BigInteger divide by zero");
        }
        BigInt quotient;
        quotient.limbs_.assign(limbs_.size(), 0);
        BigInt rem;
        for (size_t i = limbs_.size(); i-- > 0;) {
            rem.limbs_.insert(rem.limbs_.begin(), limbs_[i]);
            rem.trim();
            uint32_t lo = 0;
            uint32_t hi = kBase - 1;
            while (lo < hi) {
                const uint32_t mid = lo + (hi - lo + 1) / 2;
                if (divisor.multiply(mid).compare(rem) <= 0) {
                    lo = mid;
                } else {
                    hi = mid - 1;
                }
            }
            quotient.limbs_[i] = lo;
            rem = rem.subtract(divisor.multiply(lo));
        }
        quotient.trim();
        return quotient;
    }

    /** this - other, requires this >= other. */
    BigInt subtract(const BigInt& other) const {
        BigInt result;
        int64_t borrow = 0;
        for (size_t i = 0; i < limbs_.size(); ++i) {
            int64_t cur = static_cast<int64_t>(limbs_[i]) - borrow;
            if (i < other.limbs_.size()) {
                cur -= other.limbs_[i];
            }
            borrow = cur < 0 ? 1 : 0;
            if (cur < 0) {
                cur += kBase;
            }
            result.limbs_.push_back(static_cast<uint32_t>(cur));
        }
        result.trim();
        return result;
    }

    int compare(const BigInt& other) const {
        if (limbs_.size() != other.limbs_.size()) {
            return limbs_.size() < other.limbs_.size() ? -1 : 1;
        }
        for (size_t i = limbs_.size(); i-- > 0;) {
            if (limbs_[i] != other.limbs_[i]) {
                return limbs_[i] < other.limbs_[i] ? -1 : 1;
            }
        }
        return 0;
    }

    static BigInt powerOfTwo(int exponent) {
        BigInt result(1);
        for (int i = 0; i < exponent; ++i) {
            result = result.multiply(2U);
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
            const std::string part = std::to_string(limbs_[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    void trim() {
        while (!limbs_.empty() && limbs_.back() == 0) {
            limbs_.pop_back();
        }
    }

    std::vector<uint32_t> limbs_;  // normalised: no leading zero limbs, zero is empty
};

}  // namespace

using Row = std::vector<BigInt>;

/**
 * Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The
 * common 0-indexed convention would call that row 4.) Entries are BigInt because they grow like 2^k
 * (Python's unbounded ints; the tests go to row 1001).
 *
 * <p>O(k) space, no stored triangle: keep one array and turn row r into row r + 1 in place. Extend the row
 * by a 0, then walk from the right, adding each element's left neighbour into it (row[j] += row[j - 1]).
 * Going right to left means row[j - 1] is still last row's value when it is used.
 *
 * <p>Throws std::invalid_argument for k < 1.
 *
 * <p>Time Complexity: O(k^2)
 * <p>Space Complexity: O(k)
 */
static Row pascalRow(int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }
    Row row(static_cast<size_t>(k), BigInt());
    row[0] = BigInt(1);
    for (int32_t length = 1; length < k; length++) {
        // row currently holds `length` entries; the new entry at index `length` starts as 0
        for (int32_t j = length; j > 0; j--) {
            const auto idx = static_cast<size_t>(j);
            row[idx] = row[idx].add(row[idx - 1]);
        }
    }
    return row;
}

/**
 * The same row in O(k) time and space from the binomial coefficients: entry j of row k is C(k - 1, j), and
 * each coefficient follows from the previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact
 * integer division at every step.
 */
static Row pascalRowByFormula(int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }
    const int32_t n = k - 1;
    Row row(static_cast<size_t>(k));
    row[0] = BigInt(1);
    for (int32_t j = 0; j < n; j++) {
        const auto idx = static_cast<size_t>(j);
        row[idx + 1] = row[idx].multiply(static_cast<uint32_t>(n - j)).divide(static_cast<uint32_t>(j + 1));
    }
    return row;
}

/** Independent oracle: the whole triangle built row by row from the prompt's rule. */
static std::vector<Row> pascalTriangle(int32_t rows) {
    std::vector<Row> triangle(static_cast<size_t>(rows));
    triangle[0] = Row{BigInt(1)};
    for (size_t r = 1; r < triangle.size(); r++) {
        const Row& previous = triangle[r - 1];
        Row next(previous.size() + 1);
        next[0] = BigInt(1);
        for (size_t i = 0; i + 1 < previous.size(); i++) {
            next[i + 1] = previous[i].add(previous[i + 1]);
        }
        next[previous.size()] = BigInt(1);
        triangle[r] = std::move(next);
    }
    return triangle;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static Row big(std::initializer_list<uint64_t> values) {
    Row result;
    for (const uint64_t v : values) {
        result.emplace_back(v);
    }
    return result;
}

static Row reversed(const Row& row) {
    return Row(row.rbegin(), row.rend());
}

/** Java's Arrays.toString for a BigInteger[]. */
static std::string fmt(const Row& row) {
    std::string out = "[";
    for (size_t i = 0; i < row.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += row[i].toString();
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

static BigInt sumOf(const Row& row) {
    BigInt sum;
    for (const BigInt& v : row) {
        sum = sum.add(v);
    }
    return sum;
}

int main() {
    const std::vector<Row> expectedRows = {big({1}), big({1, 1}), big({1, 2, 1}), big({1, 3, 3, 1}), big({1, 4, 6, 4, 1})};
    for (int32_t k = 1; k <= static_cast<int32_t>(expectedRows.size()); k++) {
        const Row result = pascalRow(k);
        const Row& expected = expectedRows[static_cast<size_t>(k - 1)];
        check(k, result == expected, std::format("row {} (the prompt's triangle) | Expected: {}, Got: {}", k, fmt(expected), fmt(result)));
    }

    const Row sixth = pascalRow(6);
    check(6, sixth == big({1, 5, 10, 10, 5, 1}), std::format("row 6 | Got: {}", fmt(sixth)));

    const std::vector<Row> triangle = pascalTriangle(40);
    bool ok = true;
    for (int32_t k = 1; k <= 40; k++) {
        const Row& expected = triangle[static_cast<size_t>(k - 1)];
        ok &= pascalRow(k) == expected && expected == pascalRowByFormula(k);
    }
    check(7, ok, "rows 1-40 equal the full triangle and the binomial formula");

    ok = true;
    for (int32_t k = 1; k < 30; k++) {
        const Row row = pascalRow(k);
        ok &= sumOf(row) == BigInt::powerOfTwo(k - 1) && row == reversed(row);
    }
    check(8, ok, "each row sums to 2^(k-1) and is symmetric");

    const Row row = pascalRowByFormula(1001);
    const BigInt sum = sumOf(row);
    BigInt central(1);  // C(1000, 500) = (501 * ... * 1000) / 500!
    BigInt factorial500(1);
    for (uint32_t i = 1; i <= 500; i++) {
        central = central.multiply(500 + i);
        factorial500 = factorial500.multiply(i);
    }
    central = central.divide(factorial500);
    ok = sum == BigInt::powerOfTwo(1000) && row == pascalRow(1001) && row[500] == central;
    check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)");

    std::vector<std::string> errors;
    for (const int32_t bad : {0, -3}) {
        try {
            pascalRow(bad);
            errors.push_back(std::format("pascalRow({})", bad));
        } catch (const std::invalid_argument&) {
            // expected
        }
        try {
            pascalRowByFormula(bad);
            errors.push_back(std::format("pascalRowByFormula({})", bad));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(10, errors.empty(), "k < 1 raises IllegalArgumentException in both versions | Accepted: " + fmt(errors));

    return failures > 0 ? 1 : 0;
}
