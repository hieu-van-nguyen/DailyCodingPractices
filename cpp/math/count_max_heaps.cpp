/*
 * This problem was asked by Microsoft.
 *
 * Write a program to determine how many distinct ways there are to create a
 * max heap from a list of N given integers.
 *
 * For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
 * shown below.
 *
 *   3      3
 *  / \    / \
 * 1   2  2   1
 */

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

/**
 * Minimal non-negative big integer standing in for Java's BigInteger: base 10^9 limbs (little endian), with only
 * the operations this file needs (small multiply/divide, big multiply, compare, decimal text).
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(uint64_t value) {
        BigInt result;
        while (value != 0) {
            result.limbs_.push_back(static_cast<uint32_t>(value % kBase));
            value /= kBase;
        }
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
                const uint64_t product = j < other.limbs_.size() ? static_cast<uint64_t>(limbs_[i]) * other.limbs_[j] : 0;
                const uint64_t cur = acc[i + j] + product + carry;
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

    /** Multiplies by a small non-negative factor (below 2^32). */
    BigInt multiplySmall(uint32_t factor) const {
        BigInt result;
        uint64_t carry = 0;
        for (const uint32_t limb : limbs_) {
            const uint64_t cur = static_cast<uint64_t>(limb) * factor + carry;
            result.limbs_.push_back(static_cast<uint32_t>(cur % kBase));
            carry = cur / kBase;
        }
        while (carry != 0) {
            result.limbs_.push_back(static_cast<uint32_t>(carry % kBase));
            carry /= kBase;
        }
        result.trim();
        return result;
    }

    /** Divides by a small positive divisor (truncating; callers here only divide exactly). */
    BigInt divideSmall(uint32_t divisor) const {
        if (divisor == 0) {
            throw std::domain_error("BigInteger divide by zero");
        }
        BigInt result;
        result.limbs_.assign(limbs_.size(), 0);
        uint64_t remainder = 0;
        for (size_t i = limbs_.size(); i-- > 0;) {
            const uint64_t cur = remainder * kBase + limbs_[i];
            result.limbs_[i] = static_cast<uint32_t>(cur / divisor);
            remainder = cur % divisor;
        }
        result.trim();
        return result;
    }

    int compareTo(const BigInt& other) const {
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

    bool operator==(const BigInt& other) const {
        return limbs_ == other.limbs_;
    }

    std::string toString() const {
        if (limbs_.empty()) {
            return "0";
        }
        std::string text = std::to_string(limbs_.back());
        for (size_t i = limbs_.size() - 1; i-- > 0;) {
            text += std::format("{:09}", limbs_[i]);
        }
        return text;
    }

private:
    static constexpr uint64_t kBase = 1000000000ULL;

    void trim() {
        while (!limbs_.empty() && limbs_.back() == 0) {
            limbs_.pop_back();
        }
    }

    std::vector<uint32_t> limbs_;   // empty means zero
};

/** BigInteger.TEN.pow(exponent). */
static BigInt pow10(int32_t exponent) {
    BigInt result = BigInt::valueOf(1);
    for (int32_t i = 0; i < exponent; i++) {
        result = result.multiplySmall(10);
    }
    return result;
}

static int32_t leftSize(int32_t size) {
    const auto height = static_cast<int32_t>(std::bit_width(static_cast<uint32_t>(size))) - 1;   // 31 - numberOfLeadingZeros(size)
    const int32_t lastLevel = size - ((1 << height) - 1);
    return (1 << (height - 1)) - 1 + std::min(lastLevel, 1 << (height - 1));
}

/** Exact binomial coefficient C(n, k) for 0 <= k <= n. */
static BigInt comb(int32_t n, int32_t k) {
    const int32_t kk = std::min(k, n - k);
    BigInt result = BigInt::valueOf(1);
    for (int32_t i = 1; i <= kk; i++) {
        result = result.multiplySmall(static_cast<uint32_t>(n - kk + i)).divideSmall(static_cast<uint32_t>(i));
    }
    return result;
}

static BigInt heaps(int32_t size, std::unordered_map<int32_t, BigInt>& memo) {
    const auto cached = memo.find(size);
    if (cached != memo.end()) {
        return cached->second;
    }
    const int32_t left = leftSize(size);
    const int32_t right = size - 1 - left;
    BigInt result = comb(size - 1, left).multiply(heaps(left, memo)).multiply(heaps(right, memo));
    memo.emplace(size, result);
    return result;
}

/**
 * A heap is a COMPLETE binary tree (all levels full except possibly the last, which fills from the left) in
 * which every parent exceeds its children. Its shape is therefore fixed by n, and the number of ways to fill it
 * with n distinct values depends only on n:
 *  - the largest value must be the root;
 *  - the other n - 1 values are split between the left subtree (which has L nodes, determined by the shape)
 *    and the right subtree (R = n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;
 *  - each side is then a heap of its own: H(L) and H(R) ways.
 * So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the heap height h = floor(log2 n):
 * the last level holds n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.
 *
 * The N integers must be distinct for "distinct ways" to mean distinct trees; with repeated values the count
 * would differ, so use countMaxHeapsFor(values), which rejects duplicates. N = 0 has one (empty) heap.
 * Results are exact big integers (the in-file BigInt above).
 *
 * Time Complexity: O(n) (two sub-heaps per level are computed once each, with memoisation over the
 * O(log n) distinct sizes)
 * Space Complexity: O(log n)
 *
 * @throws std::invalid_argument if n is negative
 */
static BigInt countMaxHeaps(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    std::unordered_map<int32_t, BigInt> memo;
    memo.emplace(0, BigInt::valueOf(1));
    memo.emplace(1, BigInt::valueOf(1));
    return heaps(n, memo);
}

/**
 * The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct).
 *
 * @throws std::invalid_argument if the values contain a duplicate
 */
template <typename T>
static BigInt countMaxHeapsFor(const std::vector<T>& values) {
    if (std::unordered_set<T>(values.begin(), values.end()).size() != values.size()) {
        throw std::invalid_argument("the integers must be distinct");
    }
    return countMaxHeaps(static_cast<int32_t>(values.size()));
}

static int64_t permute(std::vector<int32_t>& arrangement, size_t index) {
    if (index == arrangement.size()) {
        for (size_t i = 1; i < arrangement.size(); i++) {
            if (arrangement[(i - 1) / 2] <= arrangement[i]) {
                return 0;
            }
        }
        return 1;
    }
    int64_t total = 0;
    for (size_t i = index; i < arrangement.size(); i++) {
        std::swap(arrangement[index], arrangement[i]);
        total += permute(arrangement, index + 1);
        std::swap(arrangement[index], arrangement[i]);
    }
    return total;
}

/**
 * Independent oracle: try every arrangement of the values in the array layout of a complete binary tree
 * (children of index i at 2i+1 and 2i+2) and count those satisfying the max-heap property. Distinct
 * arrangements are distinct trees (positions are counted, so the values are expected to be distinct).
 */
static int64_t countMaxHeapsByPermutations(const std::vector<int32_t>& values) {
    std::vector<int32_t> arrangement = values;
    return permute(arrangement, 0);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<BigInt>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i].toString();
    }
    return out + "]";
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

int main() {
    check(1, countMaxHeapsFor(std::vector<int32_t>{1, 2, 3}) == BigInt::valueOf(2), "prompt example [1, 2, 3]: two heaps");

    std::vector<BigInt> sequence;
    for (int32_t n = 0; n <= 12; n++) {
        sequence.push_back(countMaxHeaps(n));
    }
    // N = 0..8 confirmed by the enumeration below
    const std::vector<uint64_t> expected = {1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200};
    bool same = sequence.size() == expected.size();
    for (size_t i = 0; same && i < expected.size(); i++) {
        same = sequence[i] == BigInt::valueOf(expected[i]);
    }
    check(2, same, std::format("the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: {}", fmt(sequence)));

    std::vector<int32_t> bad;
    for (int32_t n = 0; n <= 8; n++) {
        std::vector<int32_t> values(static_cast<size_t>(n));
        for (size_t i = 0; i < values.size(); i++) {
            values[i] = static_cast<int32_t>(i);
        }
        if (!(countMaxHeaps(n) == BigInt::valueOf(static_cast<uint64_t>(countMaxHeapsByPermutations(values))))) {
            bad.push_back(n);
        }
    }
    check(3, bad.empty(), std::format("N = 0..8 equals counting every valid arrangement of the array | Bad: {}", fmt(bad)));

    check(4, countMaxHeapsFor(std::vector<int32_t>{7, -3, 100, 5}) == BigInt::valueOf(3),
          "the count depends only on how many (distinct) values there are");

    std::vector<std::string> errors;
    try {
        countMaxHeapsFor(std::vector<int32_t>{1, 2, 2});
        errors.push_back("accepted");
    } catch (const std::invalid_argument&) {
        // expected
    }
    try {
        countMaxHeaps(-1);
        errors.push_back("accepted");
    } catch (const std::invalid_argument&) {
        // expected
    }
    check(5, errors.empty(), "duplicate values and negative N raise IllegalArgumentException");

    const BigInt value = countMaxHeaps(1000);
    check(6, value.compareTo(pow10(1000)) > 0, std::format("N = 1000 is an exact {}-digit integer", value.toString().size()));

    return failures > 0 ? 1 : 0;
}
