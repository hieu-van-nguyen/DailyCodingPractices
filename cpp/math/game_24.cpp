/*
 * This problem was asked by Twitter.
 *
 * The 24 game is played as follows. You are given a list of four integers,
 * each between 1 and 9, in a fixed order. By placing the operators +, -, *,
 * and / between the numbers, and grouping them with parentheses, determine
 * whether it is possible to reach the value 24.
 *
 * For example, given the input [5, 2, 7, 8], you should return true, since (5
 * * 2 - 7) * 8 = 24.
 *
 * Write a function that plays the 24 game
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <numeric>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// Overflow-checked int64 arithmetic (Math.multiplyExact and friends).
static int64_t addExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_add_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

static int64_t subtractExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_sub_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

static int64_t multiplyExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_mul_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

/**
 * Exact rational number (int64 numerator / positive denominator, always in lowest terms), playing the
 * role of Python's fractions.Fraction. It has value-based equality and a hash so it can be a map key.
 *
 * Java used BigInteger here; this file uses overflow-checked int64 instead (std::overflow_error on overflow)
 * because the values reachable from at most four digits 1-9 stay far below 2^63.
 */
class Fraction {
public:
    static Fraction of(int64_t value) { return Fraction(value, 1); }

    Fraction plus(const Fraction& o) const {
        return Fraction(addExact(multiplyExact(num_, o.den_), multiplyExact(o.num_, den_)), multiplyExact(den_, o.den_));
    }

    Fraction minus(const Fraction& o) const {
        return Fraction(subtractExact(multiplyExact(num_, o.den_), multiplyExact(o.num_, den_)),
                        multiplyExact(den_, o.den_));
    }

    Fraction times(const Fraction& o) const {
        return Fraction(multiplyExact(num_, o.num_), multiplyExact(den_, o.den_));
    }

    /** Division; a zero divisor throws std::domain_error (Java's ArithmeticException). */
    Fraction dividedBy(const Fraction& o) const {
        return Fraction(multiplyExact(num_, o.den_), multiplyExact(den_, o.num_));
    }

    bool isZero() const { return num_ == 0; }

    bool operator==(const Fraction& o) const { return num_ == o.num_ && den_ == o.den_; }

    size_t hash() const {
        return static_cast<size_t>(static_cast<uint64_t>(num_) * 31U + static_cast<uint64_t>(den_));
    }

    std::string toString() const {
        return den_ == 1 ? std::to_string(num_) : std::to_string(num_) + "/" + std::to_string(den_);
    }

private:
    int64_t num_;
    int64_t den_;

    Fraction(int64_t numerator, int64_t denominator) : num_(numerator), den_(denominator) {
        if (den_ == 0) {
            throw std::domain_error("zero denominator");
        }
        if (den_ < 0) {
            num_ = subtractExact(0, num_);
            den_ = subtractExact(0, den_);
        }
        const int64_t g = std::gcd(num_, den_);
        if (g != 0 && g != 1) {
            num_ /= g;
            den_ /= g;
        }
    }
};

struct FractionHash {
    size_t operator()(const Fraction& f) const { return f.hash(); }
};

/** Insertion-ordered map from a Fraction to an expression string (Java's LinkedHashMap). */
class LinkedFractionMap {
public:
    /** Puts the value built by make() only if the key is absent (putIfAbsent). */
    template <typename MakeValue>
    void putIfAbsent(const Fraction& key, MakeValue&& make) {
        if (index_.find(key) == index_.end()) {
            index_.emplace(key, entries_.size());
            entries_.emplace_back(key, make());
        }
    }

    const std::string* get(const Fraction& key) const {
        const auto it = index_.find(key);
        return it == index_.end() ? nullptr : &entries_[it->second].second;
    }

    const std::vector<std::pair<Fraction, std::string>>& entries() const { return entries_; }

private:
    std::vector<std::pair<Fraction, std::string>> entries_;
    std::unordered_map<Fraction, size_t, FractionHash> index_;
};

/**
 * The numbers keep their order, so every expression is a way of cutting the sequence into a left part and a
 * right part, combining each into a value, and applying one operator to the pair: an interval DP. For each run
 * numbers[i..j] collect the SET of values it can produce; the values of a run are {l op r} for every split k,
 * every l in values(i..k), every r in values(k+1..j), and every operator. All arithmetic uses exact Fractions
 * (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division by zero is skipped.
 *
 * Works for any length (not just four) and any target. Returns a fully parenthesised string such as
 * '(((5 * 2) - 7) * 8)' for one solution, or std::nullopt if impossible. The solution found is the one reached
 * first, not necessarily the simplest.
 *
 * Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
 * Space Complexity: O(number of distinct values)
 */
static std::optional<std::string> solve24(const std::vector<int32_t>& numbers, int32_t target = 24) {
    const size_t n = numbers.size();
    if (n == 0) {
        return std::nullopt;
    }
    // values[i][j] maps a reachable value to an expression string producing it (insertion-ordered)
    std::vector<std::vector<LinkedFractionMap>> values(n, std::vector<LinkedFractionMap>(n));
    for (size_t i = 0; i < n; ++i) {
        values[i][i].putIfAbsent(Fraction::of(numbers[i]), [&] { return std::to_string(numbers[i]); });
    }
    for (size_t length = 2; length <= n; ++length) {
        for (size_t i = 0; i + length <= n; ++i) {
            const size_t j = i + length - 1;
            LinkedFractionMap found;
            for (size_t k = i; k < j; ++k) {
                for (const auto& left : values[i][k].entries()) {
                    for (const auto& right : values[k + 1][j].entries()) {
                        const Fraction& l = left.first;
                        const Fraction& r = right.first;
                        found.putIfAbsent(l.plus(r), [&] { return "(" + left.second + " + " + right.second + ")"; });
                        found.putIfAbsent(l.minus(r), [&] { return "(" + left.second + " - " + right.second + ")"; });
                        found.putIfAbsent(l.times(r), [&] { return "(" + left.second + " * " + right.second + ")"; });
                        if (!r.isZero()) {
                            found.putIfAbsent(l.dividedBy(r),
                                              [&] { return "(" + left.second + " / " + right.second + ")"; });
                        }
                    }
                }
            }
            values[i][j] = std::move(found);
        }
    }
    const std::string* solution = values[0][n - 1].get(Fraction::of(target));
    if (solution == nullptr) {
        return std::nullopt;
    }
    return *solution;
}

/** The yes/no answer the prompt asks for. */
static bool canMake24(const std::vector<int32_t>& numbers) {
    return solve24(numbers).has_value();
}

/**
 * Independent oracle: repeatedly replace two ADJACENT values by the result of an operation on them (a
 * different search from the interval DP), until one value is left.
 */
static bool canReachByMerging(const std::vector<Fraction>& values, const Fraction& target = Fraction::of(24)) {
    if (values.size() == 1) {
        return values[0] == target;
    }
    for (size_t i = 0; i + 1 < values.size(); ++i) {
        const Fraction& a = values[i];
        const Fraction& b = values[i + 1];
        std::vector<Fraction> results = {a.plus(b), a.minus(b), a.times(b)};
        if (!b.isZero()) {
            results.push_back(a.dividedBy(b));
        }
        for (const Fraction& result : results) {
            std::vector<Fraction> merged(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(i));
            merged.push_back(result);
            merged.insert(merged.end(), values.begin() + static_cast<std::ptrdiff_t>(i) + 2, values.end());
            if (canReachByMerging(merged, target)) {
                return true;
            }
        }
    }
    return false;
}

static Fraction parse(const std::vector<std::string>& tokens, size_t& position) {
    const std::string& token = tokens.at(position++);
    if (token != "(") {
        return Fraction::of(std::stoll(token));
    }
    const Fraction left = parse(tokens, position);
    const std::string& op = tokens.at(position++);
    const Fraction right = parse(tokens, position);
    ++position;                                          // the closing bracket
    if (op == "+") {
        return left.plus(right);
    }
    if (op == "-") {
        return left.minus(right);
    }
    if (op == "*") {
        return left.times(right);
    }
    return left.dividedBy(right);
}

/** Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly. */
static Fraction evaluate(const std::string& expression) {
    // Tokenise: brackets are tokens of their own, everything else is split on whitespace.
    std::vector<std::string> tokens;
    std::string current;
    const auto flush = [&] {
        if (!current.empty()) {
            tokens.push_back(current);
            current.clear();
        }
    };
    for (char c : expression) {
        if (c == '(' || c == ')') {
            flush();
            tokens.emplace_back(1, c);
        } else if (c == ' ' || c == '\t' || c == '\n') {
            flush();
        } else {
            current += c;
        }
    }
    flush();
    size_t position = 0;
    return parse(tokens, position);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::vector<Fraction> fractions(const std::vector<int32_t>& numbers) {
    std::vector<Fraction> result;
    for (int32_t x : numbers) {
        result.push_back(Fraction::of(x));
    }
    return result;
}

// Arrays.toString(int[]) equivalent: [a, b, c]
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

// List<String>.toString() equivalent for the "Bad" lists.
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

static std::string orNull(const std::optional<std::string>& value) {
    return value ? *value : "null";
}

int main() {
    const std::optional<std::string> expression = solve24({5, 2, 7, 8});
    check(1, expression.has_value() && evaluate(*expression) == Fraction::of(24),
          "prompt example [5, 2, 7, 8] | Got: " + orNull(expression));

    const std::vector<std::vector<int32_t>> numberLists = {
        {8, 8, 3, 3}, {4, 7, 8, 8}, {1, 1, 1, 1}, {6, 6, 6, 6}, {1, 2, 3, 4}, {9, 9, 9, 9},
        {3, 3, 8, 8},                   // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
        {8, 3, 8, 3},                   // 8 / (3 - 8 / 3) = 24
        {1, 5, 5, 5},                   // (5 - 1/5) * 5 would need 1 in the middle
        {5, 1, 5, 5},
    };
    const std::vector<bool> expecteds = {false, true, false, true, true, false, false, true, false, true};
    int number = 1;
    for (size_t i = 0; i < numberLists.size(); ++i) {
        ++number;
        const bool result = canMake24(numberLists[i]);
        const bool oracle = canReachByMerging(fractions(numberLists[i]));
        check(number, result == expecteds[i] && expecteds[i] == oracle,
              std::format("{} | Expected: {}, Got: {}, adjacent-merge search: {}", fmt(numberLists[i]), expecteds[i],
                          result, oracle));
    }

    ++number;
    std::vector<std::string> bad;
    int solvable = 0;
    std::vector<int32_t> numbers(4, 0);
    for (int code = 0; code < 6561; ++code) {
        int c = code;
        for (size_t p = 4; p-- > 0;) {
            numbers[p] = c % 9 + 1;
            c /= 9;
        }
        const std::optional<std::string> solution = solve24(numbers);
        if (solution) {
            ++solvable;
        }
        if (solution.has_value() != canReachByMerging(fractions(numbers))) {
            bad.push_back(fmt(numbers));
        } else if (solution && !(evaluate(*solution) == Fraction::of(24))) {
            bad.push_back(fmt(numbers) + " " + *solution);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(number, bad.empty() && 1000 < solvable && solvable < 6561,
          std::format("all 6561 inputs of four digits 1-9: same verdict as the independent search, and every "
                      "expression returned evaluates to 24 ({} solvable) | Bad: {}",
                      solvable, fmt(badHead)));

    ++number;
    check(number,
          !solve24({12}).has_value() && solve24({24}) == std::optional<std::string>("24") && !solve24({}).has_value(),
          "one number or none");

    ++number;
    check(number, !canMake24({2, 3, 5}) && solve24({2, 3, 5}, 25).has_value(),
          "other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)");

    return failures > 0 ? 1 : 0;
}
