/*
 * This problem was asked by Google.
 *
 * A cryptarithmetic puzzle is a mathematical game where the digits of some
 * numbers are represented by letters. Each letter represents a unique digit.
 *
 * For example, a puzzle of the form:
 *
 *   SEND
 * + MORE
 * --------
 *  MONEY
 *
 * may have the solution:
 *
 * {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
 *
 * Given a three-word puzzle like the one above, create an algorithm that
 * finds a solution.
 */

#include <algorithm>
#include <array>
#include <cctype>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

// Letters are handled as ASCII bytes. A solution is an insertion-ordered {letter -> digit} list (Java's
// LinkedHashMap<Character, Integer>); std::nullopt plays the role of Java's null.
using Assignment = std::vector<std::pair<char, int32_t>>;

namespace {

std::string upperCase(const std::string& text) {
    std::string out = text;
    for (char& ch : out) {
        ch = static_cast<char>(std::toupper(static_cast<unsigned char>(ch)));
    }
    return out;
}

int32_t lookup(const Assignment& values, char letter) {
    for (const auto& entry : values) {
        if (entry.first == letter) {
            return entry.second;
        }
    }
    throw std::runtime_error(std::format("no digit assigned to '{}'", letter));
}

class Solver {
public:
    Solver(const std::string& a, const std::string& b, const std::string& c, size_t width, const std::string& order,
           const std::set<char>& firstLetters, const std::vector<int32_t>& assignedColumns)
        : a_(a), b_(b), c_(c), width_(width), order_(order), firstLetters_(firstLetters),
          assignedColumns_(assignedColumns) {}

    bool place(size_t index) {
        if (index == order_.size()) {
            return true;
        }
        const char letter = order_[index];
        for (int32_t digit = 0; digit < 10; digit++) {
            if (used_[static_cast<size_t>(digit)] || (digit == 0 && firstLetters_.contains(letter))) {
                continue;
            }
            values_.emplace_back(letter, digit);
            digitOf_[static_cast<unsigned char>(letter)] = digit;
            used_[static_cast<size_t>(digit)] = true;
            if ((assignedColumns_[index] < 0 || columnsHold(assignedColumns_[index])) && place(index + 1)) {
                return true;
            }
            used_[static_cast<size_t>(digit)] = false;
            values_.pop_back();
        }
        return false;
    }

    const Assignment& values() const { return values_; }

private:
    int32_t digitAt(const std::string& word, size_t column) const {
        return column < word.size() ? digitOf_[static_cast<unsigned char>(word[word.size() - 1 - column])] : 0;
    }

    bool columnsHold(int32_t upto) const {
        int32_t carry = 0;
        for (size_t column = 0; column <= static_cast<size_t>(upto); column++) {
            const int32_t total = digitAt(a_, column) + digitAt(b_, column) + carry;
            if (total % 10 != digitAt(c_, column)) {
                return false;
            }
            carry = total / 10;
        }
        return static_cast<size_t>(upto) < width_ - 1 || carry == 0;
    }

    const std::string& a_;
    const std::string& b_;
    const std::string& c_;
    size_t width_;
    const std::string& order_;
    const std::set<char>& firstLetters_;
    const std::vector<int32_t>& assignedColumns_;
    Assignment values_;                       // letters placed so far, in placement order
    std::array<int32_t, 256> digitOf_{};      // fast lookup mirroring values_
    std::array<bool, 10> used_{};
};

}  // namespace

/**
 * Numeric value of a word under the given letter-to-digit map; an empty word throws std::invalid_argument
 * (Java: IllegalArgumentException).
 */
int64_t evaluate(const std::string& word, const Assignment& values) {
    if (word.empty()) {
        throw std::invalid_argument("empty word");
    }
    int64_t value = 0;
    for (const char ch : upperCase(word)) {
        value = value * 10 + lookup(values, ch);
    }
    return value;
}

/**
 * Finds digits for the letters so that first + second = result, with different letters getting different
 * digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or std::nullopt (Java:
 * null) if there is no solution.
 *
 * <p>Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
 * from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
 * right are known, that column's sum (plus the carry from the column before) is checked against its result
 * digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
 * makes 8 letters (about 1.8 million digit assignments) quick.
 *
 * <p>Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
 * can never work (std::nullopt).
 *
 * <p>Time Complexity: exponential in the number of letters, heavily pruned
 * <p>Space Complexity: O(letters)
 */
std::optional<Assignment> solveCryptarithm(const std::string& first, const std::string& second,
                                           const std::string& result) {
    const std::array<std::string, 3> words = {upperCase(first), upperCase(second), upperCase(result)};
    const std::string& a = words[0];
    const std::string& b = words[1];
    const std::string& c = words[2];
    const size_t width = c.size();
    if (a.size() > width || b.size() > width) {
        return std::nullopt;  // the sum cannot be shorter than an addend
    }

    std::string order;
    for (size_t column = 0; column < width; column++) {
        for (const std::string& word : words) {
            if (column < word.size()) {
                const char letter = word[word.size() - 1 - column];
                if (order.find(letter) == std::string::npos) {
                    order.push_back(letter);
                }
            }
        }
    }
    if (order.size() > 10) {
        return std::nullopt;
    }

    std::set<char> firstLetters;
    for (const std::string& word : words) {
        if (word.size() > 1) {
            firstLetters.insert(word[0]);
        }
    }

    std::vector<int32_t> assignedColumns(order.size());  // how many columns are fully known after each letter
    std::set<char> known;
    for (size_t i = 0; i < order.size(); i++) {
        known.insert(order[i]);
        int32_t complete = -1;
        for (size_t column = 0; column < width; column++) {
            bool allKnown = true;
            for (const std::string& word : words) {
                if (column < word.size() && !known.contains(word[word.size() - 1 - column])) {
                    allKnown = false;
                }
            }
            if (allKnown) {
                complete = static_cast<int32_t>(column);
            } else {
                break;
            }
        }
        assignedColumns[i] = complete;
    }

    Solver solver(a, b, c, width, order, firstLetters, assignedColumns);
    if (solver.place(0)) {
        return solver.values();
    }
    return std::nullopt;
}

namespace {

std::optional<Assignment> permute(const std::array<std::string, 3>& words, const std::vector<char>& letters,
                                  size_t index, Assignment& values, std::array<bool, 10>& used) {
    if (index == letters.size()) {
        for (const std::string& w : words) {
            if (w.size() > 1 && lookup(values, w[0]) == 0) {
                return std::nullopt;
            }
        }
        if (evaluate(words[0], values) + evaluate(words[1], values) == evaluate(words[2], values)) {
            return values;
        }
        return std::nullopt;
    }
    for (int32_t digit = 0; digit < 10; digit++) {
        if (used[static_cast<size_t>(digit)]) {
            continue;
        }
        used[static_cast<size_t>(digit)] = true;
        values.emplace_back(letters[index], digit);
        std::optional<Assignment> found = permute(words, letters, index + 1, values, used);
        values.pop_back();
        used[static_cast<size_t>(digit)] = false;
        if (found.has_value()) {
            return found;
        }
    }
    return std::nullopt;
}

}  // namespace

/** Independent oracle (only for few letters): try every injective assignment of digits. */
std::optional<Assignment> solveByPermutations(const std::string& first, const std::string& second,
                                              const std::string& result) {
    const std::array<std::string, 3> words = {upperCase(first), upperCase(second), upperCase(result)};
    std::set<char> letterSet;
    for (const std::string& word : words) {
        for (const char ch : word) {
            letterSet.insert(ch);
        }
    }
    if (letterSet.size() > 10) {
        return std::nullopt;
    }
    const std::vector<char> letters(letterSet.begin(), letterSet.end());
    Assignment values;
    std::array<bool, 10> used{};
    return permute(words, letters, 0, values, used);
}

/** True when the solution adds up, uses distinct digits and gives no multi-letter word a leading zero. */
static bool isValidSolution(const std::array<std::string, 3>& puzzle, const std::optional<Assignment>& solution) {
    if (!solution.has_value()) {
        return false;
    }
    std::set<int32_t> digits;
    for (const auto& entry : *solution) {
        digits.insert(entry.second);
    }
    bool ok = evaluate(puzzle[0], *solution) + evaluate(puzzle[1], *solution) == evaluate(puzzle[2], *solution) &&
              digits.size() == solution->size();
    for (const std::string& w : puzzle) {
        if (w.size() > 1 && lookup(*solution, w[0]) == 0) {
            ok = false;
        }
    }
    return ok;
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Map.toString form ({S=9, E=5}) or "null".
static std::string fmt(const std::optional<Assignment>& solution) {
    if (!solution.has_value()) {
        return "null";
    }
    std::string out = "{";
    bool firstEntry = true;
    for (const auto& entry : *solution) {
        if (!firstEntry) {
            out += ", ";
        }
        firstEntry = false;
        out += std::format("{}={}", entry.first, entry.second);
    }
    out += "}";
    return out;
}

// Map.equals: same keys with same values, ignoring order.
static bool sameMapping(const Assignment& x, const std::optional<Assignment>& y) {
    if (!y.has_value() || x.size() != y->size()) {
        return false;
    }
    for (const auto& entry : x) {
        bool found = false;
        for (const auto& other : *y) {
            if (other.first == entry.first && other.second == entry.second) {
                found = true;
            }
        }
        if (!found) {
            return false;
        }
    }
    return true;
}

int main() {
    std::optional<Assignment> solution = solveCryptarithm("SEND", "MORE", "MONEY");
    const Assignment expected = {{'S', 9}, {'E', 5}, {'N', 6}, {'D', 7}, {'M', 1}, {'O', 0}, {'R', 8}, {'Y', 2}};
    check(1, sameMapping(expected, solution),
          std::format("SEND + MORE = MONEY, the prompt's solution | Got: {}", fmt(solution)));

    const std::vector<std::array<std::string, 3>> puzzles = {{"TWO", "TWO", "FOUR"},
                                                             {"CROSS", "ROADS", "DANGER"},
                                                             {"A", "B", "C"}};
    int number = 1;
    for (const auto& puzzle : puzzles) {
        number++;
        solution = solveCryptarithm(puzzle[0], puzzle[1], puzzle[2]);
        check(number, isValidSolution(puzzle, solution),
              std::format("{} + {} = {} has a valid solution | Got: {}", puzzle[0], puzzle[1], puzzle[2],
                          fmt(solution)));
    }

    check(5, !solveCryptarithm("AA", "BB", "CCC").has_value(), "AA + BB = CCC is impossible | Expected: null");
    check(6, !solveCryptarithm("ABC", "D", "EF").has_value(), "the sum is shorter than an addend | Expected: null");
    check(7, !solveCryptarithm("ABCDEF", "GHIJKL", "MNOPQRS").has_value(),
          "13 distinct letters cannot get distinct digits | Expected: null");
    check(8, solveCryptarithm("A", "A", "B").has_value(), "A + A = B (solutions exist, e.g. 1 + 1 = 2)");

    solution = solveCryptarithm("send", "more", "money");
    check(9, sameMapping(expected, solution), "lower-case input is accepted");

    JavaRandom rng(69);
    std::vector<std::string> bad;
    bool sawSolvable = false;
    bool sawUnsolvable = false;
    for (int round = 0; round < 80; round++) {
        std::array<std::string, 3> words;
        for (std::string& word : words) {
            const int32_t length = 1 + rng.nextInt(3);
            for (int32_t i = 0; i < length; i++) {
                word.push_back("ABCDE"[rng.nextInt(5)]);
            }
        }
        const std::optional<Assignment> ours = solveCryptarithm(words[0], words[1], words[2]);
        const std::optional<Assignment> theirs = solveByPermutations(words[0], words[1], words[2]);
        if (theirs.has_value()) {
            sawSolvable = true;
        } else {
            sawUnsolvable = true;
        }
        const bool valid = !ours.has_value() || isValidSolution(words, ours);
        if (ours.has_value() != theirs.has_value() || !valid) {
            bad.push_back(std::format("{} {} {}", words[0], words[1], words[2]));
        }
    }
    const bool ok = bad.empty() && sawSolvable && sawUnsolvable;
    std::string badText = "[";
    for (size_t i = 0; i < bad.size() && i < 2; i++) {
        if (i > 0) {
            badText += ", ";
        }
        badText += bad[i];
    }
    badText += "]";
    check(10, ok,
          std::format("80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every "
                      "solution is valid | Bad: {}",
                      badText));

    return failures > 0 ? 1 : 0;
}
