/*
 * This problem was asked by Two Sigma.
 *
 * A knight is placed on a given square on an 8 x 8 chessboard. It is then
 * moved randomly several times, where each move is a standard knight move. If
 * the knight jumps off the board at any point, however, it is not allowed to
 * jump back on.
 *
 * After k moves, what is the probability that the knight remains on the
 * board?
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Minimal arbitrary-precision integer (sign + magnitude in base 2^32), standing in for Java's BigInteger. It
 * only offers what Fraction and the tests need: add, multiply, truncating divide, remainder, gcd, pow,
 * compare, toString and a conversion helper for doubles.
 */
class BigInt {
public:
    BigInt() = default;

    static BigInt valueOf(int64_t v) {
        BigInt r;
        uint64_t m = v < 0 ? (0 - static_cast<uint64_t>(v)) : static_cast<uint64_t>(v);
        while (m != 0) {
            r.mag_.push_back(static_cast<uint32_t>(m & 0xFFFFFFFFu));
            m >>= 32;
        }
        r.neg_ = v < 0;
        return r;
    }

    int signum() const { return mag_.empty() ? 0 : (neg_ ? -1 : 1); }

    BigInt negate() const {
        BigInt r = *this;
        if (!r.mag_.empty()) {
            r.neg_ = !r.neg_;
        }
        return r;
    }

    BigInt abs() const {
        BigInt r = *this;
        r.neg_ = false;
        return r;
    }

    bool isOne() const { return !neg_ && mag_.size() == 1 && mag_[0] == 1; }

    friend bool operator==(const BigInt& a, const BigInt& b) = default;

    int compareTo(const BigInt& other) const {
        if (signum() != other.signum()) {
            return signum() < other.signum() ? -1 : 1;
        }
        const int c = compareMag(mag_, other.mag_);
        return neg_ ? -c : c;
    }

    BigInt add(const BigInt& other) const {
        BigInt r;
        if (neg_ == other.neg_) {
            r.mag_ = addMag(mag_, other.mag_);
            r.neg_ = neg_;
        } else if (compareMag(mag_, other.mag_) >= 0) {
            r.mag_ = subMag(mag_, other.mag_);
            r.neg_ = neg_;
        } else {
            r.mag_ = subMag(other.mag_, mag_);
            r.neg_ = other.neg_;
        }
        return r.normalized();
    }

    BigInt multiply(const BigInt& other) const {
        BigInt r;
        r.mag_ = mulMag(mag_, other.mag_);
        r.neg_ = neg_ != other.neg_;
        return r.normalized();
    }

    /** Truncating division (like Java's BigInteger.divide). */
    BigInt divide(const BigInt& other) const {
        BigInt q;
        BigInt rem;
        divMod(other, q, rem);
        return q;
    }

    /** Non-negative remainder for a positive modulus (like Java's BigInteger.mod). */
    BigInt mod(const BigInt& modulus) const {
        if (modulus.signum() <= 0) {
            throw std::domain_error("modulus must be positive");
        }
        BigInt q;
        BigInt rem;
        divMod(modulus, q, rem);
        return rem.signum() < 0 ? rem.add(modulus) : rem;
    }

    BigInt gcd(const BigInt& other) const {
        BigInt a = abs();
        BigInt b = other.abs();
        while (b.signum() != 0) {
            BigInt q;
            BigInt r;
            a.divMod(b, q, r);
            a = std::move(b);
            b = std::move(r);
        }
        return a;
    }

    BigInt pow(int32_t exponent) const {
        if (exponent < 0) {
            throw std::domain_error("negative exponent");
        }
        BigInt result = valueOf(1);
        for (int32_t i = 0; i < exponent; i++) {
            result = result.multiply(*this);
        }
        return result;
    }

    std::string toString() const {
        if (mag_.empty()) {
            return "0";
        }
        std::vector<uint32_t> work = mag_;
        std::vector<uint32_t> chunks;  // base 1e9, least significant first
        while (!work.empty()) {
            uint64_t rem = 0;
            for (size_t i = work.size(); i-- > 0;) {
                const uint64_t cur = (rem << 32) | work[i];
                work[i] = static_cast<uint32_t>(cur / 1'000'000'000u);
                rem = cur % 1'000'000'000u;
            }
            chunks.push_back(static_cast<uint32_t>(rem));
            while (!work.empty() && work.back() == 0) {
                work.pop_back();
            }
        }
        std::string out = neg_ ? "-" : "";
        out += std::to_string(chunks.back());
        for (size_t i = chunks.size() - 1; i-- > 0;) {
            out += std::format("{:09}", chunks[i]);
        }
        return out;
    }

    size_t bitLength() const {
        return mag_.empty() ? 0 : mag_.size() * 32 - static_cast<size_t>(std::countl_zero(mag_.back()));
    }

    BigInt shiftLeft(size_t bits) const {
        if (mag_.empty()) {
            return *this;
        }
        BigInt r;
        r.neg_ = neg_;
        const size_t limbs = bits / 32;
        const unsigned rest = static_cast<unsigned>(bits % 32);
        r.mag_.assign(limbs, 0);
        uint32_t carry = 0;
        for (const uint32_t limb : mag_) {
            r.mag_.push_back(rest == 0 ? limb : ((limb << rest) | carry));
            carry = rest == 0 ? 0 : limb >> (32 - rest);
        }
        if (carry != 0) {
            r.mag_.push_back(carry);
        }
        return r;
    }

    /** The magnitude as a uint64_t (caller guarantees it fits). */
    uint64_t toUint64() const {
        uint64_t v = 0;
        for (size_t i = std::min<size_t>(mag_.size(), 2); i-- > 0;) {
            v = (v << 32) | mag_[i];
        }
        return v;
    }

private:
    std::vector<uint32_t> mag_;  // little endian, no leading zero limbs; zero is empty
    bool neg_ = false;

    BigInt normalized() {
        while (!mag_.empty() && mag_.back() == 0) {
            mag_.pop_back();
        }
        if (mag_.empty()) {
            neg_ = false;
        }
        return *this;
    }

    static int compareMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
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

    static std::vector<uint32_t> addMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        std::vector<uint32_t> r;
        uint64_t carry = 0;
        for (size_t i = 0; i < std::max(a.size(), b.size()) || carry != 0; i++) {
            const uint64_t sum = carry + (i < a.size() ? a[i] : 0u) + (i < b.size() ? b[i] : 0u);
            r.push_back(static_cast<uint32_t>(sum & 0xFFFFFFFFu));
            carry = sum >> 32;
        }
        return r;
    }

    /** a - b where |a| >= |b|. */
    static std::vector<uint32_t> subMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        std::vector<uint32_t> r(a.size(), 0);
        int64_t borrow = 0;
        for (size_t i = 0; i < a.size(); i++) {
            int64_t diff = static_cast<int64_t>(a[i]) - borrow - (i < b.size() ? static_cast<int64_t>(b[i]) : 0);
            borrow = diff < 0 ? 1 : 0;
            if (diff < 0) {
                diff += (int64_t{1} << 32);
            }
            r[i] = static_cast<uint32_t>(diff);
        }
        return r;
    }

    static std::vector<uint32_t> mulMag(const std::vector<uint32_t>& a, const std::vector<uint32_t>& b) {
        if (a.empty() || b.empty()) {
            return {};
        }
        std::vector<uint32_t> r(a.size() + b.size(), 0);
        for (size_t i = 0; i < a.size(); i++) {
            uint64_t carry = 0;
            for (size_t j = 0; j < b.size(); j++) {
                const uint64_t cur = r[i + j] + static_cast<uint64_t>(a[i]) * b[j] + carry;
                r[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFu);
                carry = cur >> 32;
            }
            r[i + b.size()] = static_cast<uint32_t>(carry);
        }
        return r;
    }

    /** Truncating quotient and remainder (remainder takes this number's sign), Knuth's algorithm D. */
    void divMod(const BigInt& divisor, BigInt& quotient, BigInt& remainder) const {
        if (divisor.mag_.empty()) {
            throw std::domain_error("division by zero");
        }
        quotient = BigInt();
        remainder = BigInt();
        if (compareMag(mag_, divisor.mag_) < 0) {
            remainder = *this;
            return;
        }
        const std::vector<uint32_t>& v = divisor.mag_;
        const std::vector<uint32_t>& u = mag_;
        const size_t n = v.size();
        std::vector<uint32_t> q(u.size() - n + 1, 0);
        std::vector<uint32_t> r;
        if (n == 1) {
            uint64_t rem = 0;
            for (size_t i = u.size(); i-- > 0;) {
                const uint64_t cur = (rem << 32) | u[i];
                q[i] = static_cast<uint32_t>(cur / v[0]);
                rem = cur % v[0];
            }
            r.push_back(static_cast<uint32_t>(rem));
        } else {
            const unsigned s = static_cast<unsigned>(std::countl_zero(v.back()));
            std::vector<uint32_t> vn(n, 0);
            for (size_t i = n; i-- > 0;) {
                vn[i] = (v[i] << s) | (s != 0 && i > 0 ? v[i - 1] >> (32 - s) : 0u);
            }
            std::vector<uint32_t> un(u.size() + 1, 0);
            un[u.size()] = s != 0 ? u.back() >> (32 - s) : 0u;
            for (size_t i = u.size(); i-- > 0;) {
                un[i] = (u[i] << s) | (s != 0 && i > 0 ? u[i - 1] >> (32 - s) : 0u);
            }
            const uint64_t base = uint64_t{1} << 32;
            for (size_t j = u.size() - n + 1; j-- > 0;) {
                const uint64_t num = (static_cast<uint64_t>(un[j + n]) << 32) | un[j + n - 1];
                uint64_t qhat = num / vn[n - 1];
                uint64_t rhat = num % vn[n - 1];
                while (qhat >= base || qhat * vn[n - 2] > ((rhat << 32) | un[j + n - 2])) {
                    qhat--;
                    rhat += vn[n - 1];
                    if (rhat >= base) {
                        break;
                    }
                }
                int64_t k = 0;
                for (size_t i = 0; i < n; i++) {
                    const uint64_t p = qhat * vn[i];
                    const int64_t t = static_cast<int64_t>(un[i + j]) - k - static_cast<int64_t>(p & 0xFFFFFFFFu);
                    un[i + j] = static_cast<uint32_t>(t);
                    k = static_cast<int64_t>(p >> 32) - (t >> 32);
                }
                const int64_t t = static_cast<int64_t>(un[j + n]) - k;
                un[j + n] = static_cast<uint32_t>(t);
                q[j] = static_cast<uint32_t>(qhat);
                if (t < 0) {
                    q[j]--;
                    uint64_t carry = 0;
                    for (size_t i = 0; i < n; i++) {
                        const uint64_t sum = static_cast<uint64_t>(un[i + j]) + vn[i] + carry;
                        un[i + j] = static_cast<uint32_t>(sum);
                        carry = sum >> 32;
                    }
                    un[j + n] += static_cast<uint32_t>(carry);
                }
            }
            r.assign(n, 0);
            for (size_t i = 0; i < n; i++) {
                r[i] = (un[i] >> s) | (s != 0 ? un[i + 1] << (32 - s) : 0u);
            }
        }
        quotient.mag_ = std::move(q);
        quotient.neg_ = neg_ != divisor.neg_;
        quotient.normalized();
        remainder.mag_ = std::move(r);
        remainder.neg_ = neg_;
        remainder.normalized();
    }
};

static const std::array<std::array<int32_t, 2>, 8> KNIGHT_MOVES = {{
    {-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1},
}};

/**
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's fractions.Fraction.
 */
class Fraction {
public:
    static const Fraction ZERO;
    static const Fraction ONE;

    /** Builds numerator / denominator; a zero denominator throws std::domain_error (ArithmeticException). */
    static Fraction of(const BigInt& numerator, const BigInt& denominator) {
        if (denominator.signum() == 0) {
            throw std::domain_error("zero denominator");
        }
        return Fraction(numerator, denominator);
    }

    static Fraction of(int64_t numerator, int64_t denominator) {
        return of(BigInt::valueOf(numerator), BigInt::valueOf(denominator));
    }

    Fraction plus(const Fraction& other) const {
        return Fraction(num_.multiply(other.den_).add(other.num_.multiply(den_)), den_.multiply(other.den_));
    }

    Fraction dividedBy(int64_t divisor) const {
        if (divisor == 0) {
            throw std::domain_error("division by zero");
        }
        return Fraction(num_, den_.multiply(BigInt::valueOf(divisor)));
    }

    bool isZero() const { return num_.signum() == 0; }

    const BigInt& denominator() const { return den_; }

    int compareTo(const Fraction& other) const {
        return num_.multiply(other.den_).compareTo(other.num_.multiply(den_));
    }

    friend bool operator==(const Fraction& a, const Fraction& b) = default;

    /**
     * Nearest-ish double (about 62 bits of quotient are computed exactly, then rounded once); the Java version
     * goes through BigDecimal with 34 digits, which is no more accurate than a double needs.
     */
    double doubleValue() const {
        if (num_.signum() == 0) {
            return 0.0;
        }
        const int64_t shift = 62 + static_cast<int64_t>(den_.bitLength()) - static_cast<int64_t>(num_.bitLength());
        const BigInt top = shift > 0 ? num_.abs().shiftLeft(static_cast<size_t>(shift)) : num_.abs();
        const BigInt bottom = shift < 0 ? den_.shiftLeft(static_cast<size_t>(-shift)) : den_;
        const double q = static_cast<double>(top.divide(bottom).toUint64());
        const double magnitude = std::ldexp(q, static_cast<int>(-shift));
        return num_.signum() < 0 ? -magnitude : magnitude;
    }

    std::string toString() const { return den_.isOne() ? num_.toString() : num_.toString() + "/" + den_.toString(); }

private:
    BigInt num_;
    BigInt den_;

    Fraction(const BigInt& numerator, const BigInt& denominator) {
        BigInt n = numerator;
        BigInt d = denominator;
        if (d.signum() < 0) {
            n = n.negate();
            d = d.negate();
        }
        const BigInt g = n.gcd(d);
        if (g.signum() != 0 && !g.isOne()) {
            n = n.divide(g);
            d = d.divide(g);
        }
        num_ = n;
        den_ = d;
    }
};

const Fraction Fraction::ZERO = Fraction::of(0, 1);
const Fraction Fraction::ONE = Fraction::of(1, 1);

using Grid = std::vector<std::vector<Fraction>>;

static Grid zeros(int32_t size) {
    return Grid(static_cast<size_t>(size), std::vector<Fraction>(static_cast<size_t>(size), Fraction::ZERO));
}

static bool onBoard(int32_t r, int32_t c, int32_t size) { return 0 <= r && r < size && 0 <= c && c < size; }

/**
 * Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
 * chosen, they just end the knight's time on the board for good, since it may not return). So the
 * probability of still being on the board after k moves is the probability mass that has never left.
 *
 * DP over moves: mass[r][c] is the probability that after j moves the knight is on the board AND
 * standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
 * the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
 * exact (the answer is always a multiple of 1/8^k).
 *
 * The start is a (row, col) on the size x size board, and k >= 0 (std::invalid_argument
 * otherwise). With k = 0 the answer is 1. The Java overloads (k), (k, row, col) and (k, row, col, size) are
 * default arguments here: an 8 x 8 board and the corner start (0, 0) unless given.
 *
 * Time Complexity: O(k * size^2 * 8)
 * Space Complexity: O(size^2)
 */
static Fraction knightStayProbability(int32_t k, int32_t row = 0, int32_t col = 0, int32_t size = 8) {
    if (k < 0) {
        throw std::invalid_argument("k must not be negative");
    }
    if (!(0 <= row && row < size && 0 <= col && col < size)) {
        throw std::invalid_argument("the start square must be on the board");
    }

    Grid mass = zeros(size);
    mass[static_cast<size_t>(row)][static_cast<size_t>(col)] = Fraction::ONE;
    for (int32_t move = 0; move < k; move++) {
        Grid after = zeros(size);
        for (int32_t r = 0; r < size; r++) {
            for (int32_t c = 0; c < size; c++) {
                const Fraction& here = mass[static_cast<size_t>(r)][static_cast<size_t>(c)];
                if (!here.isZero()) {
                    const Fraction share = here.dividedBy(8);
                    for (const auto& d : KNIGHT_MOVES) {
                        const int32_t nr = r + d[0];
                        const int32_t nc = c + d[1];
                        if (onBoard(nr, nc, size)) {
                            Fraction& target = after[static_cast<size_t>(nr)][static_cast<size_t>(nc)];
                            target = target.plus(share);
                        }
                    }
                }
            }
        }
        mass = std::move(after);
    }
    Fraction total = Fraction::ZERO;
    for (const auto& line : mass) {
        for (const Fraction& value : line) {
            total = total.plus(value);
        }
    }
    return total;
}

static int64_t count(int32_t r, int32_t c, int32_t movesLeft, int32_t size) {
    if (movesLeft == 0) {
        return 1;
    }
    int64_t total = 0;
    for (const auto& d : KNIGHT_MOVES) {
        const int32_t nr = r + d[0];
        const int32_t nc = c + d[1];
        if (onBoard(nr, nc, size)) {
            total += count(nr, nc, movesLeft - 1, size);
        }
    }
    return total;
}

/** Independent oracle: count the move sequences (out of 8^k) that never leave the board. */
static Fraction knightStayProbabilityByPaths(int32_t k, int32_t row, int32_t col, int32_t size = 8) {
    return Fraction::of(BigInt::valueOf(count(row, col, k, size)), BigInt::valueOf(8).pow(k));
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List<String>.toString(): [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

int main() {
    check(1, knightStayProbability(0, 3, 4) == Fraction::ONE,
          "with no moves the knight is certainly still on the board");
    check(2, knightStayProbability(1, 0, 0) == Fraction::of(1, 4),
          "one move from a corner: only 2 of 8 jumps stay on the board");
    check(3, knightStayProbability(1, 3, 3) == Fraction::ONE,
          "one move from a central square: all 8 jumps stay on");
    check(4, knightStayProbability(1, 0, 3) == Fraction::of(1, 2),
          "one move from the middle of an edge: 4 of 8 stay | Got: " + knightStayProbability(1, 0, 3).toString());

    const std::array<std::array<int32_t, 2>, 6> starts = {{{0, 0}, {0, 3}, {1, 1}, {3, 3}, {2, 5}, {7, 7}}};
    std::vector<std::string> bad;
    for (int32_t k = 0; k < 6; k++) {
        for (const auto& s : starts) {
            if (!(knightStayProbability(k, s[0], s[1]) == knightStayProbabilityByPaths(k, s[0], s[1]))) {
                bad.push_back(std::format("({}, {},{})", k, s[0], s[1]));
            }
        }
    }
    check(5, bad.empty(),
          "k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: " + fmt(bad));

    std::vector<Fraction> values;
    for (int32_t k = 0; k < 12; k++) {
        values.push_back(knightStayProbability(k, 0, 0));
    }
    bool nonIncreasing = true;
    for (size_t i = 0; i + 1 < values.size(); i++) {
        nonIncreasing &= values[i].compareTo(values[i + 1]) >= 0;
    }
    check(6, nonIncreasing && values[11].compareTo(values[1]) < 0, "the probability never increases as k grows");

    const bool symmetric = knightStayProbability(4, 0, 0) == knightStayProbability(4, 0, 7)
                           && knightStayProbability(4, 0, 0) == knightStayProbability(4, 7, 0)
                           && knightStayProbability(4, 0, 0) == knightStayProbability(4, 7, 7);
    const Fraction m = knightStayProbability(5, 2, 6);
    const bool mirrored = m == knightStayProbability(5, 5, 1) && m == knightStayProbability(5, 2, 1)
                          && m == knightStayProbability(5, 5, 6);
    check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers");

    const Fraction result = knightStayProbability(7, 4, 4);
    const bool denominatorOk = BigInt::valueOf(8).pow(7).mod(result.denominator()).signum() == 0;
    check(8, denominatorOk && result.compareTo(Fraction::ZERO) > 0 && result.compareTo(Fraction::ONE) < 0,
          "exact result for k = 7: a fraction with denominator dividing 8^7 | Got: " + result.toString());

    const double after100 = knightStayProbability(100, 3, 3).doubleValue();
    check(9, 0 < after100 && after100 < 1e-6,
          std::format("after 100 moves the knight has almost surely fallen off ({:.3e})", after100));

    bad.clear();
    for (int32_t size = 3; size <= 5; size++) {
        const std::array<std::array<int32_t, 2>, 3> sizeStarts = {{{0, 0}, {1, 1}, {size - 1, 1}}};
        for (int32_t k = 0; k < 5; k++) {
            for (const auto& s : sizeStarts) {
                if (!(knightStayProbability(k, s[0], s[1], size) == knightStayProbabilityByPaths(k, s[0], s[1], size))) {
                    bad.push_back(std::format("({}, {}, {},{})", size, k, s[0], s[1]));
                }
            }
        }
    }
    const bool ok = bad.empty() && knightStayProbability(1, 1, 1, 3) == Fraction::ZERO
                    && knightStayProbability(1, 0, 0, 5) == Fraction::of(1, 4);
    check(10, ok,
          "other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: "
              + fmt(bad));

    const std::array<std::array<int32_t, 3>, 3> invalid = {{{-1, 0, 0}, {1, 8, 0}, {1, 0, -1}}};
    std::vector<std::string> errors;
    for (const auto& a : invalid) {
        try {
            knightStayProbability(a[0], a[1], a[2]);
            errors.push_back(std::format("({}, {},{})", a[0], a[1], a[2]));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(11, errors.empty(),
          "negative k or an off-board start raises IllegalArgumentException | Accepted: " + fmt(errors));

    return failures > 0 ? 1 : 0;
}
