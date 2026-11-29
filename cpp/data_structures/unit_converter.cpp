/*
 * This problem was asked by Jane Street.
 *
 * The United States uses the imperial system of weights and measures, which
 * means that there are many different, seemingly arbitrary units to measure
 * distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
 * chain, and so on.
 *
 * Create a data structure that can efficiently convert a certain quantity of
 * one unit to the correct amount of any other unit. You should also allow for
 * additional units to be added to the system.
 */

#include <algorithm>
#include <bit>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Minimal in-file arbitrary-precision integer standing in for java.math.BigInteger: sign + magnitude in base 2^32
 * (little-endian words, no leading zero words). Only what Fraction needs: construction, multiply, exact and
 * truncating division (Knuth algorithm D), gcd, comparison, shift, hashCode and decimal toString.
 */
class BigInt {
public:
    BigInt() = default;

    explicit BigInt(int64_t value) {
        if (value == 0) {
            return;
        }
        sign_ = value < 0 ? -1 : 1;
        // Magnitude through the unsigned type so that INT64_MIN is handled without overflow.
        uint64_t magnitude = value < 0 ? uint64_t{0} - static_cast<uint64_t>(value) : static_cast<uint64_t>(value);
        while (magnitude != 0) {
            mag_.push_back(static_cast<uint32_t>(magnitude & 0xFFFFFFFFULL));
            magnitude >>= 32;
        }
    }

    /** 2^exponent. */
    static BigInt powerOfTwo(uint32_t exponent) {
        BigInt result;
        result.sign_ = 1;
        result.mag_.assign(exponent / 32 + 1, 0);
        result.mag_.back() = uint32_t{1} << (exponent % 32);
        return result;
    }

    int signum() const { return sign_; }

    BigInt negate() const {
        BigInt result = *this;
        result.sign_ = -sign_;
        return result;
    }

    BigInt abs() const {
        BigInt result = *this;
        if (result.sign_ < 0) {
            result.sign_ = 1;
        }
        return result;
    }

    bool isOne() const { return sign_ == 1 && mag_.size() == 1 && mag_[0] == 1; }

    BigInt multiply(const BigInt& other) const {
        BigInt result;
        if (sign_ == 0 || other.sign_ == 0) {
            return result;
        }
        result.mag_ = mulMag(mag_, other.mag_);
        result.sign_ = sign_ * other.sign_;
        return result;
    }

    /** Quotient truncated toward zero; a zero divisor throws std::domain_error (Java: ArithmeticException). */
    BigInt divide(const BigInt& other) const {
        BigInt q;
        BigInt r;
        divideAndRemainder(other, q, r);
        return q;
    }

    /** Remainder with the sign of the dividend (like Java's BigInteger.remainder). */
    BigInt remainder(const BigInt& other) const {
        BigInt q;
        BigInt r;
        divideAndRemainder(other, q, r);
        return r;
    }

    /** Non-negative greatest common divisor; gcd(0, 0) is 0. */
    BigInt gcd(const BigInt& other) const {
        BigInt a = abs();
        BigInt b = other.abs();
        while (b.sign_ != 0) {
            BigInt r = a.remainder(b);
            a = std::move(b);
            b = std::move(r);
        }
        return a;
    }

    int compareTo(const BigInt& other) const {
        if (sign_ != other.sign_) {
            return sign_ < other.sign_ ? -1 : 1;
        }
        const int byMagnitude = compareMag(mag_, other.mag_);
        return sign_ >= 0 ? byMagnitude : -byMagnitude;
    }

    bool operator==(const BigInt& other) const { return sign_ == other.sign_ && mag_ == other.mag_; }

    /** Same algorithm as java.math.BigInteger.hashCode (most significant word first, wrapping int arithmetic). */
    int32_t hashCode() const {
        uint32_t h = 0;
        for (std::size_t i = mag_.size(); i-- > 0;) {
            h = 31U * h + mag_[i];
        }
        return static_cast<int32_t>(h * static_cast<uint32_t>(static_cast<int32_t>(sign_)));
    }

    std::string toString() const {
        if (sign_ == 0) {
            return "0";
        }
        std::vector<uint32_t> work = mag_;
        std::vector<uint32_t> chunks;      // base 10^9, least significant first
        while (!work.empty()) {
            chunks.push_back(divSmallInPlace(work, 1000000000U));
        }
        std::string out = sign_ < 0 ? "-" : "";
        out += std::to_string(chunks.back());
        for (std::size_t i = chunks.size() - 1; i-- > 0;) {
            const std::string part = std::to_string(chunks[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    using Mag = std::vector<uint32_t>;

    int sign_ = 0;
    Mag mag_;

    static void trim(Mag& m) {
        while (!m.empty() && m.back() == 0) {
            m.pop_back();
        }
    }

    static int compareMag(const Mag& a, const Mag& b) {
        if (a.size() != b.size()) {
            return a.size() < b.size() ? -1 : 1;
        }
        for (std::size_t i = a.size(); i-- > 0;) {
            if (a[i] != b[i]) {
                return a[i] < b[i] ? -1 : 1;
            }
        }
        return 0;
    }

    static Mag mulMag(const Mag& a, const Mag& b) {
        Mag result(a.size() + b.size(), 0);
        for (std::size_t i = 0; i < a.size(); ++i) {
            uint64_t carry = 0;
            for (std::size_t j = 0; j < b.size(); ++j) {
                const uint64_t cur = static_cast<uint64_t>(a[i]) * b[j] + result[i + j] + carry;
                result[i + j] = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
                carry = cur >> 32;
            }
            result[i + b.size()] = static_cast<uint32_t>(carry);
        }
        trim(result);
        return result;
    }

    /** Divides in place by a single word and returns the remainder. */
    static uint32_t divSmallInPlace(Mag& a, uint32_t divisor) {
        uint64_t rem = 0;
        for (std::size_t i = a.size(); i-- > 0;) {
            const uint64_t cur = (rem << 32) | a[i];
            a[i] = static_cast<uint32_t>(cur / divisor);
            rem = cur % divisor;
        }
        trim(a);
        return static_cast<uint32_t>(rem);
    }

    static Mag shiftLeftBits(const Mag& a, int shift, std::size_t extraWords) {
        Mag result(a.size() + extraWords, 0);
        for (std::size_t i = 0; i < a.size(); ++i) {
            const uint64_t shifted = static_cast<uint64_t>(a[i]) << shift;
            result[i] |= static_cast<uint32_t>(shifted & 0xFFFFFFFFULL);
            if (i + 1 < result.size()) {
                result[i + 1] |= static_cast<uint32_t>(shifted >> 32);
            }
        }
        return result;
    }

    /** Knuth algorithm D on magnitudes: a = q * b + r with 0 <= r < b. b must be non-zero. */
    static void divModMag(const Mag& a, const Mag& b, Mag& q, Mag& r) {
        if (compareMag(a, b) < 0) {
            q.clear();
            r = a;
            return;
        }
        if (b.size() == 1) {
            q = a;
            const uint32_t rem = divSmallInPlace(q, b[0]);
            r.clear();
            if (rem != 0) {
                r.push_back(rem);
            }
            return;
        }
        constexpr uint64_t base = uint64_t{1} << 32;
        const int shift = std::countl_zero(b.back());
        const Mag v = shiftLeftBits(b, shift, 0);
        Mag u = shiftLeftBits(a, shift, 1);
        const std::size_t n = v.size();
        const std::size_t m = a.size() - n;
        q.assign(m + 1, 0);
        for (std::size_t jj = m + 1; jj-- > 0;) {
            const uint64_t numerator = (static_cast<uint64_t>(u[jj + n]) << 32) | u[jj + n - 1];
            uint64_t qhat = numerator / v[n - 1];
            uint64_t rhat = numerator % v[n - 1];
            while (qhat >= base || qhat * v[n - 2] > ((rhat << 32) | u[jj + n - 2])) {
                --qhat;
                rhat += v[n - 1];
                if (rhat >= base) {
                    break;
                }
            }
            int64_t borrow = 0;
            uint64_t carry = 0;
            for (std::size_t i = 0; i < n; ++i) {
                const uint64_t product = qhat * v[i] + carry;
                carry = product >> 32;
                const int64_t t = static_cast<int64_t>(u[i + jj]) - borrow - static_cast<int64_t>(product & 0xFFFFFFFFULL);
                u[i + jj] = static_cast<uint32_t>(t);
                borrow = t < 0 ? 1 : 0;
            }
            const int64_t top = static_cast<int64_t>(u[jj + n]) - borrow - static_cast<int64_t>(carry);
            u[jj + n] = static_cast<uint32_t>(top);
            if (top < 0) {          // qhat was one too large: add the divisor back
                --qhat;
                uint64_t c = 0;
                for (std::size_t i = 0; i < n; ++i) {
                    const uint64_t sum = static_cast<uint64_t>(u[i + jj]) + v[i] + c;
                    u[i + jj] = static_cast<uint32_t>(sum & 0xFFFFFFFFULL);
                    c = sum >> 32;
                }
                u[jj + n] = static_cast<uint32_t>(static_cast<uint64_t>(u[jj + n]) + c);
            }
            q[jj] = static_cast<uint32_t>(qhat);
        }
        trim(q);
        // The remainder is the low n words of u, shifted back right by `shift`.
        r.assign(n, 0);
        for (std::size_t i = 0; i < n; ++i) {
            const uint64_t window = (static_cast<uint64_t>(u[i + 1]) << 32) | u[i];
            r[i] = static_cast<uint32_t>((window >> shift) & 0xFFFFFFFFULL);
        }
        trim(r);
    }

    void divideAndRemainder(const BigInt& other, BigInt& q, BigInt& r) const {
        if (other.sign_ == 0) {
            throw std::domain_error("BigInteger divide by zero");
        }
        q = BigInt();
        r = BigInt();
        if (sign_ == 0) {
            return;
        }
        divModMag(mag_, other.mag_, q.mag_, r.mag_);
        q.sign_ = q.mag_.empty() ? 0 : sign_ * other.sign_;
        r.sign_ = r.mag_.empty() ? 0 : sign_;
    }
};

/**
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's fractions.Fraction.
 */
class Fraction {
public:
    static const Fraction ZERO;
    static const Fraction ONE;

    /** Builds numerator / denominator; a zero denominator throws std::domain_error (Java: ArithmeticException). */
    static Fraction of(int64_t numerator, int64_t denominator) {
        if (denominator == 0) {
            throw std::domain_error("zero denominator");
        }
        return Fraction(BigInt(numerator), BigInt(denominator));
    }

    static Fraction of(int64_t value) {
        return Fraction(BigInt(value), BigInt(1));
    }

    static Fraction of(const BigInt& value) {
        return Fraction(value, BigInt(1));
    }

    Fraction multiply(const Fraction& other) const {
        return Fraction(num_.multiply(other.num_), den_.multiply(other.den_));
    }

    /** A zero divisor throws std::domain_error (Java: ArithmeticException). */
    Fraction divide(const Fraction& other) const {
        if (other.num_.signum() == 0) {
            throw std::domain_error("division by zero");
        }
        return Fraction(num_.multiply(other.den_), den_.multiply(other.num_));
    }

    int signum() const { return num_.signum(); }

    int compareTo(const Fraction& other) const {
        return num_.multiply(other.den_).compareTo(other.num_.multiply(den_));
    }

    bool equals(const Fraction& other) const { return num_ == other.num_ && den_ == other.den_; }

    bool operator==(const Fraction& other) const { return equals(other); }

    int32_t hashCode() const {
        return static_cast<int32_t>(31U * static_cast<uint32_t>(num_.hashCode()) + static_cast<uint32_t>(den_.hashCode()));
    }

    std::string toString() const {
        return den_.isOne() ? num_.toString() : num_.toString() + "/" + den_.toString();
    }

private:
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
        num_ = std::move(n);
        den_ = std::move(d);
    }

    BigInt num_;
    BigInt den_;
};

inline const Fraction Fraction::ZERO{BigInt(0), BigInt(1)};
inline const Fraction Fraction::ONE{BigInt(1), BigInt(1)};

/** One raw relationship: 1 unit = amount other. */
struct Relation {
    std::string unit;
    Fraction amount;
    std::string other;
};

/**
 * Converts between units that are related by fixed ratios, with units added one relationship at a time:
 * addRelation("foot", 12, "inch") records that 1 foot = 12 inch.
 *
 * Structure: a weighted union-find forest. Every unit points to a parent and stores ratio, the number
 * of PARENT units in one of itself. Units in the same family share a root, and the product of ratios along a
 * unit's path to the root says how many roots equal one of it. A conversion is then just two such products
 * divided: quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
 * repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
 * each time).
 *
 * Everything is kept as exact Fractions, so converting 1 mile to inches and back returns exactly 1,
 * with no floating point drift. Adding a relationship that joins two existing families merges them; one that
 * contradicts what is already known (for example 1 foot = 13 inch) throws std::invalid_argument, as
 * does a non-positive ratio. An unknown unit throws NoSuchElementException.
 */
class UnitConverter {
public:
    bool contains(const std::string& unit) const {
        return parent_.contains(unit);
    }

    /** All known units in sorted order. */
    std::vector<std::string> units() const {
        std::set<std::string> sorted;
        for (const auto& entry : parent_) {
            sorted.insert(entry.first);
        }
        return std::vector<std::string>(sorted.begin(), sorted.end());
    }

    /** Adds a unit with no relationships yet (it can only convert to itself until related to another). */
    void addUnit(const std::string& unit) {
        if (!parent_.contains(unit)) {
            parent_.insert_or_assign(unit, unit);
            ratio_.insert_or_assign(unit, Fraction::ONE);
        }
    }

    void addRelation(const std::string& unit, int64_t amount, const std::string& other) {
        addRelation(unit, Fraction::of(amount), other);
    }

    /** Records that 1 unit = amount other. Either unit may be new. */
    void addRelation(const std::string& unit, const Fraction& amount, const std::string& other) {
        if (amount.signum() <= 0) {
            throw std::invalid_argument("the ratio must be positive");
        }
        addUnit(unit);
        addUnit(other);
        const RootRatio u = toRoot(unit);
        const RootRatio o = toRoot(other);
        if (u.root == o.root) {
            if (!u.inRoots.equals(amount.multiply(o.inRoots))) {
                throw std::invalid_argument("1 " + unit + " = " + amount.toString() + " " + other
                                            + " contradicts the ratios already known");
            }
            return;
        }
        // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
        parent_.insert_or_assign(u.root, o.root);
        ratio_.insert_or_assign(u.root, amount.multiply(o.inRoots).divide(u.inRoots));
    }

    Fraction convert(int64_t quantity, const std::string& fromUnit, const std::string& toUnit) {
        return convert(Fraction::of(quantity), fromUnit, toUnit);
    }

    /**
     * quantity of fromUnit expressed in toUnit, as an exact Fraction.
     * NoSuchElementException if a unit is unknown; std::invalid_argument if the two units are
     * not related (for example a length and a weight).
     */
    Fraction convert(const Fraction& quantity, const std::string& fromUnit, const std::string& toUnit) {
        const RootRatio from = toRoot(fromUnit);
        const RootRatio to = toRoot(toUnit);
        if (from.root != to.root) {
            throw std::invalid_argument("'" + fromUnit + "' and '" + toUnit + "' are not related");
        }
        return quantity.multiply(from.inRoots).divide(to.inRoots);
    }

    /** The chain of units from the prompt, extended with furlongs and miles. */
    static UnitConverter imperialLengths() {
        UnitConverter converter;
        converter.addRelation("foot", 12, "inch");
        converter.addRelation("yard", 3, "foot");
        converter.addRelation("chain", 22, "yard");
        converter.addRelation("furlong", 10, "chain");
        converter.addRelation("mile", 8, "furlong");
        return converter;
    }

    /**
     * Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
     * b -> a with 1/r) and multiply the factors along a path found by depth-first search.
     */
    static Fraction convertBySearch(const std::vector<Relation>& relations, const Fraction& quantity,
                                    const std::string& fromUnit, const std::string& toUnit) {
        struct Edge {
            std::string to;
            Fraction factor;
        };
        struct Step {
            std::string unit;
            Fraction value;
        };
        std::unordered_map<std::string, std::vector<Edge>> graph;
        for (const Relation& r : relations) {
            graph[r.unit].push_back(Edge{r.other, r.amount});
            graph[r.other].push_back(Edge{r.unit, Fraction::ONE.divide(r.amount)});
        }
        std::vector<Step> stack;
        stack.push_back(Step{fromUnit, quantity});
        std::unordered_set<std::string> seen;
        seen.insert(fromUnit);
        while (!stack.empty()) {
            Step step = std::move(stack.back());
            stack.pop_back();
            if (step.unit == toUnit) {
                return step.value;
            }
            const auto found = graph.find(step.unit);
            if (found == graph.end()) {
                continue;
            }
            for (const Edge& edge : found->second) {
                if (seen.insert(edge.to).second) {
                    stack.push_back(Step{edge.to, step.value.multiply(edge.factor)});
                }
            }
        }
        throw std::invalid_argument("not related");
    }

private:
    /** The unit's root and how many roots equal one of that unit. */
    struct RootRatio {
        std::string root;
        Fraction inRoots;
    };

    std::unordered_map<std::string, std::string> parent_;
    std::unordered_map<std::string, Fraction> ratio_;    // how many of the parent unit equal ONE of this unit

    /** Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine). */
    std::string find(const std::string& unit) {
        if (!parent_.contains(unit)) {
            throw NoSuchElementException("unknown unit '" + unit + "'");
        }
        std::vector<std::string> path;
        std::string current = unit;
        while (parent_.at(current) != current) {
            path.push_back(current);
            current = parent_.at(current);
        }
        const std::string root = current;
        Fraction running = Fraction::ONE;
        for (std::size_t i = path.size(); i-- > 0;) {                // from the node nearest the root outward
            const std::string& node = path[i];
            running = running.multiply(ratio_.at(node));
            ratio_.insert_or_assign(node, running);
            parent_.insert_or_assign(node, root);
        }
        return root;
    }

    RootRatio toRoot(const std::string& unit) {
        std::string root = find(unit);
        Fraction inRoots = unit == root ? Fraction::ONE : ratio_.at(unit);
        return RootRatio{std::move(root), std::move(inRoots)};
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString for strings: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

/** True when f throws exactly an E (or a subclass). */
template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

static Fraction f(int64_t n) {
    return Fraction::of(n);
}

static Fraction f(int64_t n, int64_t d) {
    return Fraction::of(n, d);
}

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
        for (int32_t u = r; u - (r = u % bound) + m < 0; u = next(31)) {
            // Signed overflow of u - r + m is how Java detects the rejection region; do it unsigned here.
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

int main() {
    UnitConverter imperial = UnitConverter::imperialLengths();
    check(1, imperial.convert(1, "foot", "inch").equals(f(12)) && imperial.convert(1, "yard", "foot").equals(f(3))
                 && imperial.convert(1, "chain", "yard").equals(f(22)),
          "the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain");
    check(2, imperial.convert(1, "mile", "inch").equals(f(63360)) && imperial.convert(1, "mile", "foot").equals(f(5280)),
          "chaining: a mile is 5280 feet and 63360 inches");
    check(3, imperial.convert(63360, "inch", "mile").equals(f(1)) && imperial.convert(5280, "foot", "mile").equals(f(1)),
          "the reverse direction is exact (no floating point drift)");
    check(4, imperial.convert(1, "inch", "chain").equals(f(1, 792)) && imperial.convert(3, "yard", "yard").equals(f(3)),
          "one inch is exactly 1/792 chain, and a unit converts to itself");

    imperial.addRelation("rod", f(11, 2), "yard");
    imperial.addRelation("league", 3, "mile");
    check(5, imperial.convert(4, "rod", "foot").equals(f(66)) && imperial.convert(1, "league", "foot").equals(f(15840))
                 && imperial.convert(1, "chain", "rod").equals(f(4)),
          "units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)");

    UnitConverter weights;
    weights.addRelation("pound", 16, "ounce");
    weights.addRelation("stone", 14, "pound");
    weights.addRelation("ton", 160, "stone");
    bool ok = weights.convert(1, "ton", "ounce").equals(f(35840));
    bool unrelated = throwsAs<NoSuchElementException>([&] { weights.convert(1, "pound", "inch"); });
    check(6, ok && unrelated, "weights work too, and an unknown unit throws NoSuchElementException");

    UnitConverter separate;
    separate.addRelation("foot", 12, "inch");
    separate.addRelation("pound", 16, "ounce");
    unrelated = throwsAs<std::invalid_argument>([&] { separate.convert(1, "foot", "ounce"); });
    separate.addRelation("hand", 4, "inch");
    ok = separate.convert(3, "foot", "hand").equals(f(9)) && unrelated;
    check(7, ok, "unrelated families throw IllegalArgumentException until a relationship links them (here the "
                 "families stay apart, then a new unit joins one)");

    UnitConverter merge;
    merge.addRelation("b", 2, "a");
    merge.addRelation("d", 3, "c");
    merge.addRelation("c", 5, "a");           // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
    ok = merge.convert(1, "d", "b").equals(f(15, 2)) && merge.convert(1, "b", "d").equals(f(2, 15));
    check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

    std::vector<std::function<void()>> badActions;
    badActions.push_back([&] { imperial.addRelation("foot", 13, "inch"); });
    badActions.push_back([&] { imperial.addRelation("inch", 2, "foot"); });
    badActions.push_back([&] { imperial.addRelation("yard", 0, "foot"); });
    badActions.push_back([&] { imperial.addRelation("yard", -3, "foot"); });
    badActions.push_back([&] { imperial.addRelation("mile", 5000, "foot"); });
    std::vector<std::string> errors;
    for (const auto& action : badActions) {
        try {
            action();
            errors.push_back("accepted");
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    ok = errors.empty() && imperial.convert(1, "foot", "inch").equals(f(12))
         && imperial.convert(1, "mile", "foot").equals(f(5280));
    check(9, ok, "contradictory or non-positive relationships throw IllegalArgumentException and leave the "
                 "existing ratios intact");

    Random rng(136);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; ++round) {
        const int32_t count = 2 + rng.nextInt(8);
        std::vector<std::string> names;
        std::map<std::string, Fraction> value;          // each unit's hidden size
        for (int32_t i = 0; i < count; ++i) {
            names.push_back("u" + std::to_string(i));
            // Java evaluates arguments left to right; C++ does not, so draw numerator then denominator explicitly.
            const int64_t numerator = 1 + rng.nextInt(12);
            const int64_t denominator = 1 + rng.nextInt(12);
            value.insert_or_assign("u" + std::to_string(i), f(numerator, denominator));
        }
        UnitConverter converter;
        std::vector<Relation> relations;
        std::vector<std::string> order = names;
        for (std::size_t i = order.size(); i > 1; --i) {          // Collections.shuffle(order, rng)
            std::swap(order[i - 1], order[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
        }
        for (std::size_t index = 1; index < order.size(); ++index) {
            const std::string unit = order[index];
            const std::string other = order[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(index)))];
            const Fraction r = value.at(unit).divide(value.at(other));
            relations.push_back(Relation{unit, r, other});
            converter.addRelation(unit, r, other);
        }
        for (int extra = 0; extra < 5; ++extra) {               // extra, consistent relationships between known units
            const int32_t i = rng.nextInt(count);
            const int32_t j = (i + 1 + rng.nextInt(count - 1)) % count;
            const std::string& unit = names[static_cast<std::size_t>(i)];
            const std::string& other = names[static_cast<std::size_t>(j)];
            converter.addRelation(unit, value.at(unit).divide(value.at(other)), other);
        }
        for (int q = 0; q < 20; ++q) {
            const int32_t i = rng.nextInt(count);
            const int32_t j = (i + 1 + rng.nextInt(count - 1)) % count;
            const std::string& a = names[static_cast<std::size_t>(i)];
            const std::string& b = names[static_cast<std::size_t>(j)];
            const int64_t quantityNumerator = 1 + rng.nextInt(50);
            const int64_t quantityDenominator = 1 + rng.nextInt(7);
            const Fraction quantity = f(quantityNumerator, quantityDenominator);
            const Fraction got = converter.convert(quantity, a, b);
            if (!got.equals(UnitConverter::convertBySearch(relations, quantity, a, b))
                || !got.equals(quantity.multiply(value.at(a)).divide(value.at(b)))) {
                bad.push_back(a + "->" + b);
            }
        }
    }
    check(10, bad.empty(), "300 seeded random unit systems (added in random order, with consistent extras): "
                           "every conversion equals both a graph search and the hidden true ratio | Bad: "
                               + fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())))));

    UnitConverter chain;
    for (int i = 1; i < 20000; ++i) {
        chain.addRelation("u" + std::to_string(i), 2, "u" + std::to_string(i - 1));
    }
    const BigInt power = BigInt::powerOfTwo(19999);
    ok = chain.convert(1, "u19999", "u0").equals(Fraction::of(power))
         && chain.convert(Fraction::of(power), "u0", "u19999").equals(f(1));
    check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)");

    return failures > 0 ? 1 : 0;
}
