/*
 * This problem was asked by Wayfair.
 *
 * You are given a 2 x N board, and instructed to completely cover the board
 * with the following shapes:
 *
 * Dominoes, or 2 x 1 rectangles.
 * Trominoes, or L-shapes.
 * For example, if N = 4, here is one possible configuration, where A is a
 * domino, and B and C are trominoes.
 *
 * A B B C
 * A B C C
 * Given an integer N, determine in how many ways this task is possible.
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Minimal arbitrary-precision NON-NEGATIVE integer (base 1e9, little-endian limbs), just big enough for this
 * file: construction from a uint64_t, addition, doubling (Java's shiftLeft(1)), multiplication by a small
 * factor, comparison and decimal printing. Stands in for java.math.BigInteger.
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

    BigInt operator+(const BigInt& other) const {
        BigInt result;
        const size_t size = std::max(limbs_.size(), other.limbs_.size());
        uint32_t carry = 0;
        for (size_t i = 0; i < size || carry > 0; i++) {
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

    /** Java's shiftLeft(1). */
    BigInt doubled() const { return *this + *this; }

    BigInt timesSmall(uint32_t factor) const {
        BigInt result;
        uint64_t carry = 0;
        for (size_t i = 0; i < limbs_.size() || carry > 0; i++) {
            uint64_t product = carry;
            if (i < limbs_.size()) {
                product += static_cast<uint64_t>(limbs_[i]) * factor;
            }
            result.limbs_.push_back(static_cast<uint32_t>(product % kBase));
            carry = product / kBase;
        }
        return result;
    }

    /** Three-way comparison: negative, zero or positive like Java's compareTo. */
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

    static BigInt pow10(int exponent) {
        BigInt result(1);
        for (int i = 0; i < exponent; i++) {
            result = result.timesSmall(10);
        }
        return result;
    }

private:
    static constexpr uint32_t kBase = 1'000'000'000;
    std::vector<uint32_t> limbs_;  // no leading (most significant) zero limbs; zero is the empty vector
};

/**
 * Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
 * turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
 * the naming are the same). Look at the leftmost column:
 * - an upright domino covers it: f(n - 1) ways for the rest;
 * - two flat dominoes cover the first two columns: f(n - 2);
 * - otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
 *   cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
 *   is: a tromino, then k >= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
 *   block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
 * So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
 * collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
 * 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
 *
 * n = 0 (an empty board) has exactly one tiling; negative n throws std::invalid_argument (Java's
 * IllegalArgumentException). Results are exact big integers (the in-file BigInt).
 *
 * Time Complexity: O(n) big-integer additions
 * Space Complexity: O(1) big integers
 */
static BigInt countTilings(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    BigInt a(1);                      // f(0)
    BigInt b(1);                      // f(1)
    BigInt c(2);                      // f(2)
    if (n < 3) {
        return n == 0 ? a : n == 1 ? b : c;
    }
    for (int32_t i = 3; i <= n; i++) {
        BigInt next = c.doubled() + a;
        a = b;
        b = c;
        c = next;
    }
    return c;
}

using Cell = std::array<int32_t, 2>;     // {row, column}
using Piece = std::vector<Cell>;

/** The pieces as lists of {row, column} cells. */
static const std::vector<Piece> PIECES = {
    {{0, 0}, {1, 0}},                                   // upright domino
    {{0, 0}, {0, 1}},                                   // flat domino (one shape: the row it lies in is decided by the position)
    {{0, 0}, {0, 1}, {1, 0}},                           // L-trominoes in all four turnings
    {{0, 0}, {0, 1}, {1, 1}},
    {{0, 0}, {1, 0}, {1, 1}},
    {{0, 1}, {1, 0}, {1, 1}},
};

/** The cell with the smallest (column, row). */
static Cell firstCell(const Piece& piece) {
    Cell best = piece[0];
    for (const Cell& cell : piece) {
        if (cell[1] < best[1] || (cell[1] == best[1] && cell[0] < best[0])) {
            best = cell;
        }
    }
    return best;
}

static int64_t search(std::vector<std::vector<char>>& filled, int32_t n) {
    int32_t targetRow = -1;
    int32_t targetCol = -1;
    for (int32_t c = 0; c < n && targetRow < 0; c++) {
        for (int32_t r = 0; r < 2; r++) {
            if (!filled[static_cast<size_t>(r)][static_cast<size_t>(c)]) {
                targetRow = r;
                targetCol = c;
                break;
            }
        }
    }
    if (targetRow < 0) {
        return 1;
    }
    int64_t total = 0;
    for (const Piece& piece : PIECES) {
        Cell anchor = firstCell(piece);
        int32_t shiftRow = targetRow - anchor[0];
        int32_t shiftCol = targetCol - anchor[1];
        bool fits = true;
        for (const Cell& cell : piece) {
            int32_t r = cell[0] + shiftRow;
            int32_t c = cell[1] + shiftCol;
            if (r < 0 || r >= 2 || c < 0 || c >= n || filled[static_cast<size_t>(r)][static_cast<size_t>(c)]) {
                fits = false;
                break;
            }
        }
        if (!fits) {
            continue;
        }
        for (const Cell& cell : piece) {
            filled[static_cast<size_t>(cell[0] + shiftRow)][static_cast<size_t>(cell[1] + shiftCol)] = 1;
        }
        total += search(filled, n);
        for (const Cell& cell : piece) {
            filled[static_cast<size_t>(cell[0] + shiftRow)][static_cast<size_t>(cell[1] + shiftCol)] = 0;
        }
    }
    return total;
}

/**
 * Independent oracle: backtracking over the actual board. Take the first empty cell (scanning column by
 * column, top before bottom) and try every piece in every position that covers exactly that cell as its
 * first cell; count the ways to complete the board.
 */
static int64_t countTilingsBySearch(int32_t n) {
    std::vector<std::vector<char>> filled(2, std::vector<char>(static_cast<size_t>(n), 0));
    return search(filled, n);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static BigInt f(int32_t n) {
    return countTilings(n);
}

int main() {
    BigInt result = countTilings(4);
    check(1, result == BigInt(11), "the prompt's 2 x 4 board | Expected: 11, Got: " + result.toString());

    const std::vector<uint64_t> firstTerms = {1, 1, 2, 5, 11, 24, 53, 117};
    std::string sequence = "[";
    bool termsOk = true;
    for (int32_t n = 0; n <= 10; n++) {
        sequence += (n > 0 ? ", " : "") + f(n).toString();
        if (static_cast<size_t>(n) < firstTerms.size() && !(f(n) == BigInt(firstTerms[static_cast<size_t>(n)]))) {
            termsOk = false;
        }
    }
    sequence += "]";
    check(2, termsOk, "the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: " + sequence);

    std::string bad;
    for (int32_t n = 0; n <= 8; n++) {
        if (!(f(n) == BigInt(static_cast<uint64_t>(countTilingsBySearch(n))))) {
            bad += std::to_string(n) + ' ';
        }
    }
    check(3, bad.empty(), "n = 0..8 equals exhaustive placement of every piece on the real board | Bad: " + bad);

    bad.clear();
    for (int32_t n = 3; n < 60; n++) {
        BigInt sum;
        for (int32_t k = 0; k <= n - 3; k++) {
            sum = sum + f(k);
        }
        if (!(f(n) == f(n - 1) + f(n - 2) + sum.doubled())) {
            bad += std::to_string(n) + ' ';
        }
    }
    check(4, bad.empty(),
          "the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: " + bad);

    check(5, f(0) == BigInt(1) && f(1) == BigInt(1) && f(2) == BigInt(2),
          "tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)");

    BigInt value = f(1000);
    check(6, value.compareTo(BigInt::pow10(300)) > 0 && value == f(999).doubled() + f(997),
          std::format("n = 1000 is an exact {}-digit integer", value.toString().size()));

    try {
        countTilings(-1);
        check(7, false, "n = -1 | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(7, true, "negative n raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
