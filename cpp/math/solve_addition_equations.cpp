/*
 * This problem was asked by Google.
 *
 * You are given a series of arithmetic equations as a string, such as:
 *
 * ```
 * y = x + 1
 * 5 = x + 3
 * 10 = z + y + 2
 * ```
 *
 * The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return std::nullopt.
 *
 * In this example, you should return:
 *
 * ```
 * {
 *   x: 2,
 *   y: 3,
 *   z: 5
 * }
 * ```
 */

#include <algorithm>
#include <cctype>
#include <cstddef>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/*
 * Big numbers: Java used BigInteger. Here every integer in Fraction / Side is a 128-bit __int128 with
 * overflow-checked arithmetic (std::overflow_error on overflow). The tests only use tiny coefficients and
 * constants (Gaussian elimination on at most 4 equations over 3 variables), far below 2^127.
 * Text is treated as ASCII (Character.isLetter / isWhitespace / \R line breaks are the ASCII subsets).
 */
using i128 = __int128;

static i128 checkedAdd(i128 a, i128 b) {
    i128 r = 0;
    if (__builtin_add_overflow(a, b, &r)) {
        throw std::overflow_error("integer overflow");
    }
    return r;
}

static i128 checkedSub(i128 a, i128 b) {
    i128 r = 0;
    if (__builtin_sub_overflow(a, b, &r)) {
        throw std::overflow_error("integer overflow");
    }
    return r;
}

static i128 checkedMul(i128 a, i128 b) {
    i128 r = 0;
    if (__builtin_mul_overflow(a, b, &r)) {
        throw std::overflow_error("integer overflow");
    }
    return r;
}

static i128 gcd128(i128 a, i128 b) {
    a = a < 0 ? checkedSub(0, a) : a;
    b = b < 0 ? checkedSub(0, b) : b;
    while (b != 0) {
        const i128 t = a % b;
        a = b;
        b = t;
    }
    return a;
}

static std::string toString128(i128 value) {
    if (value == 0) {
        return "0";
    }
    const bool negative = value < 0;
    unsigned __int128 magnitude = negative ? static_cast<unsigned __int128>(0) - static_cast<unsigned __int128>(value)
                                           : static_cast<unsigned __int128>(value);
    std::string digits;
    while (magnitude > 0) {
        digits.insert(digits.begin(), static_cast<char>('0' + static_cast<int>(magnitude % 10)));
        magnitude /= 10;
    }
    return negative ? "-" + digits : digits;
}

/**
 * Exact rational number (i128 numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's {@code fractions.Fraction}. A whole value prints as a plain integer ("3"), others as
 * "3/2". (Python returned an int for whole values and a Fraction otherwise; here every value is a Fraction,
 * and isInteger() tells the two apart.)
 */
class Fraction {
public:
    Fraction() : num_(0), den_(1) {}

    static Fraction zero() { return Fraction(); }

    static Fraction of(i128 value) { return Fraction(value, 1); }

    /** Builds numerator / denominator; a zero denominator throws std::domain_error (ArithmeticException). */
    static Fraction of(int64_t numerator, int64_t denominator) {
        if (denominator == 0) {
            throw std::domain_error("zero denominator");
        }
        return Fraction(numerator, denominator);
    }

    Fraction minus(const Fraction& other) const {
        return Fraction(checkedSub(checkedMul(num_, other.den_), checkedMul(other.num_, den_)), checkedMul(den_, other.den_));
    }

    Fraction times(const Fraction& other) const {
        return Fraction(checkedMul(num_, other.num_), checkedMul(den_, other.den_));
    }

    Fraction divide(const Fraction& other) const {
        if (other.num_ == 0) {
            throw std::domain_error("division by zero");
        }
        return Fraction(checkedMul(num_, other.den_), checkedMul(den_, other.num_));
    }

    bool isZero() const { return num_ == 0; }

    bool isInteger() const { return den_ == 1; }

    bool operator==(const Fraction& other) const { return num_ == other.num_ && den_ == other.den_; }

    std::string toString() const {
        return isInteger() ? toString128(num_) : toString128(num_) + "/" + toString128(den_);
    }

private:
    Fraction(i128 numerator, i128 denominator) {
        i128 n = numerator;
        i128 d = denominator;
        if (d < 0) {
            n = checkedSub(0, n);
            d = checkedSub(0, d);
        }
        const i128 g = gcd128(n, d);
        if (g != 0 && g != 1) {
            n /= g;
            d /= g;
        }
        num_ = n;
        den_ = d;
    }

    i128 num_;
    i128 den_;
};

using Solution = std::optional<std::map<std::string, Fraction>>;

/** One parsed side of an equation: variable coefficients plus a constant (a Java record). */
struct Side {
    std::map<std::string, int64_t> coefficients;
    i128 constant;
};

static bool isJavaWhitespace(char c) {
    return c == ' ' || (c >= '\t' && c <= '\r') || (c >= '\x1c' && c <= '\x1f');
}

static std::string strip(const std::string& text) {
    size_t begin = 0;
    size_t end = text.size();
    while (begin < end && isJavaWhitespace(text[begin])) {
        begin++;
    }
    while (end > begin && isJavaWhitespace(text[end - 1])) {
        end--;
    }
    return text.substr(begin, end - begin);
}

static bool isLetter(char c) {
    return std::isalpha(static_cast<unsigned char>(c)) != 0;
}

static bool isLetterOrDigit(char c) {
    return std::isalnum(static_cast<unsigned char>(c)) != 0;
}

static bool isIdentifier(const std::string& term) {
    if (term.empty() || !(isLetter(term[0]) || term[0] == '_')) {
        return false;
    }
    for (size_t i = 1; i < term.size(); i++) {
        if (!(isLetterOrDigit(term[i]) || term[i] == '_')) {
            return false;
        }
    }
    return true;
}

static bool isInteger(const std::string& term) {
    const size_t start = (term.starts_with("-") || term.starts_with("+")) ? 1 : 0;
    if (term.size() == start) {
        return false;
    }
    for (size_t i = start; i < term.size(); i++) {
        if (term[i] < '0' || term[i] > '9') {
            return false;
        }
    }
    return true;
}

/** new BigInteger(text): optional sign then decimal digits (validated by isInteger first). */
static i128 parseInteger(const std::string& text) {
    const bool negative = text.starts_with("-");
    const size_t start = (negative || text.starts_with("+")) ? 1 : 0;
    i128 value = 0;
    for (size_t i = start; i < text.size(); i++) {
        value = checkedAdd(checkedMul(value, 10), text[i] - '0');
    }
    return negative ? checkedSub(0, value) : value;
}

/** Java's String.split("\\+", -1): keeps every empty piece (an empty string gives one empty piece). */
static std::vector<std::string> splitPlus(const std::string& text) {
    std::vector<std::string> pieces;
    size_t begin = 0;
    while (true) {
        const size_t at = text.find('+', begin);
        if (at == std::string::npos) {
            pieces.push_back(text.substr(begin));
            return pieces;
        }
        pieces.push_back(text.substr(begin, at - begin));
        begin = at + 1;
    }
}

/** Parses 'a + b + 3' into coefficients and a constant. */
static Side parseSide(const std::string& side) {
    std::map<std::string, int64_t> coefficients;
    i128 constant = 0;
    for (const std::string& raw : splitPlus(side)) {
        const std::string term = strip(raw);
        if (term.empty()) {
            throw std::invalid_argument("empty term");
        }
        if (isInteger(term)) {
            constant = checkedAdd(constant, parseInteger(term.starts_with("+") ? term.substr(1) : term));
        } else if (isIdentifier(term)) {
            coefficients[term] += 1;
        } else {
            throw std::invalid_argument("invalid term '" + term + "'");
        }
    }
    return Side{coefficients, constant};
}

/** Splits on Java's \R (\r\n, \n, \r, \u000B, \f; the Unicode separators cannot occur in ASCII input), drops blank lines. */
static std::vector<std::string> nonBlankLines(const std::string& text) {
    std::vector<std::string> lines;
    std::string current;
    const auto flush = [&]() {
        if (!strip(current).empty()) {
            lines.push_back(current);
        }
        current.clear();
    };
    for (size_t i = 0; i < text.size(); i++) {
        const char c = text[i];
        if (c == '\r' && i + 1 < text.size() && text[i + 1] == '\n') {
            i++;
            flush();
        } else if (c == '\n' || c == '\r' || c == '\x0b' || c == '\x0c') {
            flush();
        } else {
            current += c;
        }
    }
    flush();
    return lines;
}

/**
 * Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
 * right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
 * coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
 * Fractions (no rounding):
 * <ul>
 * <li>a row 0 = nonzero means the equations contradict each other: std::nullopt;</li>
 * <li>after elimination every variable needs its own pivot, otherwise its value is not determined
 * (x + y = 3 alone): std::nullopt.</li>
 * </ul>
 * Otherwise return {variable: value} sorted by name (a std::map); a value is a Fraction
 * that prints as an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that is not
 * 'sum = sum' throws std::invalid_argument. An input with no equations has no variables and
 * returns an empty map.
 *
 * <p>Time Complexity: O(E * V^2) for E equations and V variables
 * <p>Space Complexity: O(E * V)
 */
static Solution solveEquations(const std::string& text) {
    std::vector<std::map<std::string, int64_t>> rowCoefficients;
    std::vector<i128> rowConstants;
    std::set<std::string> names;
    for (const std::string& line : nonBlankLines(text)) {
        const auto equalsSigns = std::count(line.begin(), line.end(), '=');
        if (equalsSigns != 1) {
            throw std::invalid_argument("expected exactly one '=' in '" + line + "'");
        }
        const size_t at = line.find('=');
        const Side left = parseSide(line.substr(0, at));
        const Side right = parseSide(line.substr(at + 1));
        std::map<std::string, int64_t> coefficients = left.coefficients;
        for (const auto& [name, value] : right.coefficients) {
            coefficients[name] -= value;
        }
        rowCoefficients.push_back(coefficients);
        rowConstants.push_back(checkedSub(right.constant, left.constant));
        for (const auto& entry : left.coefficients) {
            names.insert(entry.first);
        }
        for (const auto& entry : right.coefficients) {
            names.insert(entry.first);
        }
    }

    const std::vector<std::string> order(names.begin(), names.end());
    const size_t width = order.size();
    const size_t rowCount = rowCoefficients.size();
    std::vector<std::vector<Fraction>> matrix(rowCount, std::vector<Fraction>(width + 1));
    for (size_t r = 0; r < rowCount; r++) {
        for (size_t c = 0; c < width; c++) {
            const auto found = rowCoefficients[r].find(order[c]);
            matrix[r][c] = Fraction::of(found == rowCoefficients[r].end() ? 0 : found->second);
        }
        matrix[r][width] = Fraction::of(rowConstants[r]);
    }

    size_t pivotRow = 0;
    std::vector<size_t> pivotColumns;
    for (size_t column = 0; column < width; column++) {
        std::optional<size_t> pivot;
        for (size_t r = pivotRow; r < rowCount; r++) {
            if (!matrix[r][column].isZero()) {
                pivot = r;
                break;
            }
        }
        if (!pivot) {
            continue;
        }
        if (*pivot != pivotRow) {
            std::swap(matrix[pivotRow], matrix[*pivot]);
        }
        const Fraction divisor = matrix[pivotRow][column];
        for (size_t c = 0; c <= width; c++) {
            matrix[pivotRow][c] = matrix[pivotRow][c].divide(divisor);
        }
        for (size_t r = 0; r < rowCount; r++) {
            if (r != pivotRow && !matrix[r][column].isZero()) {
                const Fraction factor = matrix[r][column];
                for (size_t c = 0; c <= width; c++) {
                    matrix[r][c] = matrix[r][c].minus(factor.times(matrix[pivotRow][c]));
                }
            }
        }
        pivotColumns.push_back(column);
        pivotRow++;
    }
    for (size_t r = pivotRow; r < rowCount; r++) {
        if (!matrix[r][width].isZero()) {
            return std::nullopt;  // 0 = nonzero: contradiction
        }
    }
    if (pivotColumns.size() < width) {
        return std::nullopt;  // some variable is not determined
    }
    std::map<std::string, Fraction> result;
    for (size_t index = 0; index < pivotColumns.size(); index++) {
        result.emplace(order[pivotColumns[index]], matrix[index][width]);
    }
    return result;
}

static i128 evaluate(const Side& side, const std::map<std::string, int64_t>& assignment) {
    i128 total = side.constant;
    for (const auto& [name, coefficient] : side.coefficients) {
        total = checkedAdd(total, checkedMul(coefficient, assignment.at(name)));
    }
    return total;
}

/**
 * Independent oracle for small systems: try every assignment of integers in [low, high] and return the
 * mapping if exactly one satisfies every equation, std::nullopt if none or several do.
 */
static Solution solveByBruteForce(const std::string& text, int32_t low, int32_t high) {
    std::vector<std::pair<Side, Side>> equations;
    std::set<std::string> names;
    for (const std::string& line : nonBlankLines(text)) {
        const size_t at = line.find('=');
        if (at == std::string::npos) {
            throw std::out_of_range("no '=' in line");
        }
        Side left = parseSide(line.substr(0, at));
        Side right = parseSide(line.substr(at + 1));
        for (const auto& entry : left.coefficients) {
            names.insert(entry.first);
        }
        for (const auto& entry : right.coefficients) {
            names.insert(entry.first);
        }
        equations.emplace_back(std::move(left), std::move(right));
    }
    const std::vector<std::string> order(names.begin(), names.end());
    std::vector<int32_t> values(order.size(), low);
    Solution found;
    while (true) {
        std::map<std::string, int64_t> assignment;
        for (size_t i = 0; i < values.size(); i++) {
            assignment[order[i]] = values[i];
        }
        bool all = true;
        for (const auto& equation : equations) {
            if (evaluate(equation.first, assignment) != evaluate(equation.second, assignment)) {
                all = false;
                break;
            }
        }
        if (all) {
            if (found) {
                return std::nullopt;
            }
            found = std::map<std::string, Fraction>();
            for (size_t i = 0; i < values.size(); i++) {
                found->emplace(order[i], Fraction::of(values[i]));
            }
        }
        std::ptrdiff_t position = static_cast<std::ptrdiff_t>(values.size()) - 1;  // odometer increment, last variable fastest
        while (position >= 0 && values[static_cast<size_t>(position)] == high) {
            values[static_cast<size_t>(position)] = low;
            position--;
        }
        if (position < 0) {
            return found;
        }
        values[static_cast<size_t>(position)]++;
    }
}

static Solution solveByBruteForce(const std::string& text) {
    return solveByBruteForce(text, -8, 8);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's exact java.util.Random 48-bit LCG (nextInt(bound) and nextDouble()). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {  // power of two
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
            // Java: bits - val + (bound - 1) < 0 detects int overflow; do it in unsigned arithmetic.
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val) +
                                      static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bitCount) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bitCount)));
    }

    uint64_t seed_;
};

/** Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; i--) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rnd.nextInt(i))]);
    }
}

/** Builds an expected map from (name, value) pairs. */
static std::map<std::string, Fraction> expect(std::initializer_list<std::pair<std::string, Fraction>> pairs) {
    std::map<std::string, Fraction> map;
    for (const auto& [name, value] : pairs) {
        map.insert_or_assign(name, value);
    }
    return map;
}

static std::string show(const std::string& text) {
    std::string out = "'";
    for (const char c : text) {
        if (c == '\n') {
            out += "\\n";
        } else {
            out += c;
        }
    }
    return out + "'";
}

/** Java's Map.toString ({x=2, y=3}) or "null". */
static std::string fmt(const Solution& solution) {
    if (!solution) {
        return "null";
    }
    std::string out = "{";
    bool first = true;
    for (const auto& [name, value] : *solution) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += name + "=" + value.toString();
    }
    return out + "}";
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

int main() {
    const std::string prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
    Solution result = solveEquations(prompt);
    const Solution promptExpected = expect({{"x", Fraction::of(2)}, {"y", Fraction::of(3)}, {"z", Fraction::of(5)}});
    check(1, promptExpected == result, "prompt example | Expected: {x=2, y=3, z=5}, Got: " + fmt(result));

    const std::vector<std::string> texts = {
        "x = 4",
        "4 = x",
        "x + x = 6",
        "2 = x + x + x",
        "x + 3 = x + 5",  // contradiction
        "x = 1\nx = 2",
        "x + y = 3",  // undetermined
        "x = y + 1\ny = x + 1",
        "x + y = 10\nx = y + 2",
        "a = b + c\nb = 1\nc = 2\n\n",
        "x = x",  // x never constrained
        "5 = 5",
        "5 = 6",
        "",
        "x + 1 = 1",
    };
    const std::vector<Solution> expecteds = {
        expect({{"x", Fraction::of(4)}}),
        expect({{"x", Fraction::of(4)}}),
        expect({{"x", Fraction::of(3)}}),
        expect({{"x", Fraction::of(2, 3)}}),
        std::nullopt,
        std::nullopt,
        std::nullopt,
        std::nullopt,
        expect({{"x", Fraction::of(6)}, {"y", Fraction::of(4)}}),
        expect({{"a", Fraction::of(3)}, {"b", Fraction::of(1)}, {"c", Fraction::of(2)}}),
        std::nullopt,
        expect({}),
        std::nullopt,
        expect({}),
        expect({{"x", Fraction::of(0)}}),
    };
    int number = 1;
    for (size_t i = 0; i < texts.size(); i++) {
        number++;
        result = solveEquations(texts[i]);
        const Solution& expected = expecteds[i];
        const bool ok = expected == result;  // both null, or equal maps
        check(number, ok, std::format("{} | Expected: {}, Got: {}", show(texts[i]), fmt(expected), fmt(result)));
    }

    number++;
    const std::vector<std::string> malformed = {"x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"};
    std::vector<std::string> accepted;
    for (const std::string& text : malformed) {
        try {
            solveEquations(text);
            accepted.push_back(text);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted.empty(), "malformed lines raise IllegalArgumentException | Accepted: " + fmt(accepted));

    number++;
    JavaRandom rng(180);
    std::vector<std::string> bad;
    int32_t solved = 0;
    int32_t unsolved = 0;
    for (int round = 0; round < 300; round++) {
        std::vector<std::string> pool = {"a", "b", "c", "d"};
        shuffle(pool, rng);
        const auto nameCount = static_cast<std::ptrdiff_t>(1 + rng.nextInt(3));
        const std::vector<std::string> names(pool.begin(), pool.begin() + nameCount);
        std::map<std::string, int32_t> hidden;
        for (const std::string& name : names) {
            hidden[name] = rng.nextInt(7);
        }
        std::vector<std::string> lines;
        const int32_t equationCount = 1 + rng.nextInt(4);
        for (int32_t e = 0; e < equationCount; e++) {
            const int32_t termCount = 1 + rng.nextInt(3);
            std::vector<std::string> terms;
            int32_t total = 0;
            for (int32_t t = 0; t < termCount; t++) {
                const std::string& term = names[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(names.size())))];
                terms.push_back(term);
                total += hidden.at(term);
            }
            const int32_t extra = rng.nextInt(4);
            std::string sum;
            for (size_t i = 0; i < terms.size(); i++) {
                sum += (i > 0 ? " + " : "") + terms[i];
            }
            lines.push_back(rng.nextDouble() < 0.5 ? std::format("{} = {} + {}", total + extra, sum, extra)
                                                   : std::format("{} + {} = {}", sum, extra, total + extra));
        }
        std::string text;
        for (size_t i = 0; i < lines.size(); i++) {
            text += (i > 0 ? "\n" : "") + lines[i];
        }
        const Solution ours = solveEquations(text);
        const Solution theirs = solveByBruteForce(text);
        std::set<std::string> mentioned;
        for (const std::string& name : names) {
            if (text.find(name) != std::string::npos) {
                mentioned.insert(name);
            }
        }
        if (!ours) {
            unsolved++;
        } else {
            solved++;
            std::map<std::string, Fraction> truth;
            for (const std::string& name : mentioned) {
                truth.emplace(name, Fraction::of(hidden.at(name)));
            }
            if (*ours != truth) {
                bad.push_back(text);
            }
        }
        if (ours != theirs) {  // unique-in-range search must agree with the exact solver
            bad.push_back(text);
        }
    }
    check(number, bad.empty() && solved > 30 && unsolved > 30,
          std::format("300 seeded random systems built from a hidden solution ({} determined, {} not): the exact solver returns the "
                      "hidden solution (or null) and agrees with the unique-solution search over -8..8 | Bad: {}",
                      solved, unsolved, bad.empty() ? "[]" : show(bad[0])));

    return failures > 0 ? 1 : 0;
}
