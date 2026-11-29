/*
 * This problem was asked by Dropbox.
 *
 * A Boolean formula can be said to be satisfiable if there is a way to assign
 * truth values to each variable such that the entire formula evaluates to
 * true.
 *
 * For example, suppose we have the following formula, where the symbol ¬ is
 * used to denote negation:
 *
 * (¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)
 *
 * One way to satisfy this formula would be to let a = False, b = True, and c
 * = True.
 *
 * This type of formula, with AND statements joining tuples containing exactly
 * one OR, is known as 2-CNF.
 *
 * Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
 * return False if this is impossible.
 *
 * (In C++, solve2Sat returns a std::optional Assignment (variable name to bool), or std::nullopt when the
 * formula cannot be satisfied.)
 */

#include <cctype>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

namespace {

using Clause = std::vector<std::string>;
using Clauses = std::vector<Clause>;

// The negation sign used in the prompt (U+00AC), written as its UTF-8 bytes to keep the source ASCII.
// Text is handled as UTF-8 bytes; every other character the parser looks at is ASCII.
const std::string NOT_SIGN = "\xC2\xAC";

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
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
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

/** Insertion-ordered map from variable name to bool (Java's LinkedHashMap / HashMap<String, Boolean>). */
class Assignment {
public:
    void put(const std::string& name, bool value) {
        const auto it = index_.find(name);
        if (it == index_.end()) {
            index_.emplace(name, items_.size());
            items_.emplace_back(name, value);
        } else {
            items_[it->second].second = value;
        }
    }

    bool at(const std::string& name) const {
        const auto it = index_.find(name);
        if (it == index_.end()) {
            throw std::runtime_error("no value for " + name);   // Java would hit a NullPointerException
        }
        return items_[it->second].second;
    }

    std::size_t size() const {
        return items_.size();
    }

    bool empty() const {
        return items_.empty();
    }

    const std::vector<std::pair<std::string, bool>>& entries() const {
        return items_;
    }

private:
    std::vector<std::pair<std::string, bool>> items_;
    std::unordered_map<std::string, std::size_t> index_;
};

bool isSpace(char c) {
    return std::isspace(static_cast<unsigned char>(c)) != 0;
}

bool isWordChar(char c) {
    return std::isalnum(static_cast<unsigned char>(c)) != 0 || c == '_';
}

/** String.strip() for ASCII whitespace. */
std::string strip(const std::string& text) {
    std::size_t start = 0;
    std::size_t end = text.size();
    while (start < end && isSpace(text[start])) {
        start++;
    }
    while (end > start && isSpace(text[end - 1])) {
        end--;
    }
    return text.substr(start, end - start);
}

bool startsWith(const std::string& text, const std::string& prefix) {
    return text.compare(0, prefix.size(), prefix) == 0;
}

/** Case-insensitive (ASCII) test that text has `word` at position `at`. */
bool matchesWordAt(const std::string& text, std::size_t at, const std::string& word) {
    if (at + word.size() > text.size()) {
        return false;
    }
    for (std::size_t i = 0; i < word.size(); i++) {
        if (std::toupper(static_cast<unsigned char>(text[at + i])) != std::toupper(static_cast<unsigned char>(word[i]))) {
            return false;
        }
    }
    return true;
}

/**
 * Pattern.compile("\\bWORD\\b", CASE_INSENSITIVE).split(text, -1): splits at every whole-word, case-insensitive
 * occurrence of `word`, keeping empty pieces (including trailing ones).
 */
std::vector<std::string> splitOnWord(const std::string& text, const std::string& word) {
    std::vector<std::string> pieces;
    std::size_t pieceStart = 0;
    std::size_t i = 0;
    while (i < text.size()) {
        const bool boundaryBefore = i == 0 || !isWordChar(text[i - 1]);
        const std::size_t after = i + word.size();
        const bool boundaryAfter = after >= text.size() || !isWordChar(text[after]);
        if (boundaryBefore && boundaryAfter && matchesWordAt(text, i, word)) {
            pieces.push_back(text.substr(pieceStart, i - pieceStart));
            i = after;
            pieceStart = after;
        } else {
            i++;
        }
    }
    pieces.push_back(text.substr(pieceStart));
    return pieces;
}

/** Pattern "[A-Za-z_]\\w*" must match the whole string. */
bool isVariable(const std::string& text) {
    if (text.empty() || !(std::isalpha(static_cast<unsigned char>(text[0])) != 0 || text[0] == '_')) {
        return false;
    }
    for (const char c : text) {
        if (!isWordChar(c)) {
            return false;
        }
    }
    return true;
}

/** "a" becomes "~a" and "~a" becomes "a". */
std::string negate(const std::string& literal) {
    return startsWith(literal, "~") ? literal.substr(1) : "~" + literal;
}

std::string stripParentheses(const std::string& text) {
    std::size_t start = 0;
    std::size_t end = text.size();
    while (start < end && (text[start] == '(' || text[start] == ')')) {
        start++;
    }
    while (end > start && (text[end - 1] == '(' || text[end - 1] == ')')) {
        end--;
    }
    return text.substr(start, end - start);
}

/**
 * Reads a formula written like the prompt's: clauses joined by AND, each clause a parenthesised pair joined
 * by OR, negation written with the not sign, ~ or ! in front of a variable (also the word NOT). Returns a
 * list of clause vectors of literals, where a literal is a variable name or "~name". Malformed input raises
 * std::invalid_argument.
 */
Clauses parseFormula(const std::string& text) {
    Clauses clauses;
    for (const std::string& rawChunk : splitOnWord(text, "AND")) {
        const std::string chunk = strip(stripParentheses(strip(rawChunk)));
        if (chunk.empty()) {
            throw std::invalid_argument("empty clause in '" + text + "'");
        }
        Clause literals;
        for (const std::string& rawPart : splitOnWord(chunk, "OR")) {
            std::string part = strip(rawPart);
            bool negated = false;
            while (true) {
                if (!part.empty() && (startsWith(part, NOT_SIGN) || part[0] == '~' || part[0] == '!')) {
                    negated = !negated;
                    part = strip(part.substr(startsWith(part, NOT_SIGN) ? NOT_SIGN.size() : 1));
                } else if (matchesWordAt(part, 0, "NOT ")) {
                    negated = !negated;
                    part = strip(part.substr(4));
                } else {
                    break;
                }
            }
            if (!isVariable(part)) {
                throw std::invalid_argument("bad variable '" + part + "' in clause '" + chunk + "'");
            }
            literals.push_back(negated ? "~" + part : part);
        }
        if (literals.size() != 1 && literals.size() != 2) {
            throw std::invalid_argument("a 2-CNF clause has one or two literals: '" + chunk + "'");
        }
        clauses.push_back(literals);
    }
    return clauses;
}

using Graph = std::unordered_map<std::string, std::vector<std::string>>;

struct Frame {
    std::string node;
    const std::vector<std::string>* neighbours;
    std::size_t position;
};

/**
 * Iterative Tarjan. Returns a map from node to component number; components are numbered in the order they
 * are completed, which is a REVERSE topological order of the condensation (a component with no way out is
 * numbered first).
 */
std::unordered_map<std::string, int32_t> stronglyConnectedComponents(const Graph& graph,
                                                                      const std::vector<std::string>& nodes) {
    static const std::vector<std::string> noNeighbours;
    const auto neighboursOf = [&graph](const std::string& node) -> const std::vector<std::string>* {
        const auto it = graph.find(node);
        return it == graph.end() ? &noNeighbours : &it->second;
    };

    std::unordered_map<std::string, int32_t> index;
    std::unordered_map<std::string, int32_t> low;
    std::unordered_map<std::string, int32_t> component;
    std::unordered_set<std::string> onStack;
    std::vector<std::string> stack;
    int32_t counter = 0;
    int32_t components = 0;
    for (const std::string& root : nodes) {
        if (index.contains(root)) {
            continue;
        }
        index[root] = counter;
        low[root] = counter;
        counter++;
        stack.push_back(root);
        onStack.insert(root);
        std::deque<Frame> work;
        work.push_back(Frame{root, neighboursOf(root), 0});
        while (!work.empty()) {
            const std::string node = work.back().node;
            bool descended = false;
            while (work.back().position < work.back().neighbours->size()) {
                const std::string next = (*work.back().neighbours)[work.back().position++];
                if (!index.contains(next)) {
                    index[next] = counter;
                    low[next] = counter;
                    counter++;
                    stack.push_back(next);
                    onStack.insert(next);
                    work.push_back(Frame{next, neighboursOf(next), 0});
                    descended = true;
                    break;
                }
                if (onStack.contains(next)) {
                    low[node] = std::min(low.at(node), index.at(next));
                }
            }
            if (descended) {
                continue;
            }
            work.pop_back();
            if (!work.empty()) {
                const std::string& parent = work.back().node;
                low[parent] = std::min(low.at(parent), low.at(node));
            }
            if (low.at(node) == index.at(node)) {
                while (true) {
                    const std::string member = stack.back();
                    stack.pop_back();
                    onStack.erase(member);
                    component[member] = components;
                    if (member == node) {
                        break;
                    }
                }
                components++;
            }
        }
    }
    return component;
}

std::string variableName(const std::string& literal) {
    std::size_t i = 0;
    while (i < literal.size() && literal[i] == '~') {
        i++;
    }
    return literal.substr(i);
}

/**
 * Solves a 2-CNF formula in linear time with the implication graph. A clause (x OR y) says "if x is false
 * then y must be true" and "if y is false then x must be true": add the edges ~x -> y and ~y -> x. (A
 * one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is forced forward.
 *  - If some variable x and its negation ~x lie in the SAME strongly connected component, then x implies ~x
 *    and ~x implies x: no assignment works, so the formula is unsatisfiable (return std::nullopt).
 *  - Otherwise an assignment exists, and one is read off the components: set x true when its component is
 *    completed before ~x's in Tarjan's order, i.e. when x lies later in topological order (nearer the sinks).
 *    Truth then only ever flows from true to true literals, so no clause can be left with both literals
 *    false.
 *
 * `clauses` is a list of vectors of one or two literals, where a literal is a variable name or
 * "~name" for its negation (see parseFormula to read the prompt's text form); other clause sizes
 * raise std::invalid_argument. Returns an Assignment {variable to bool} covering every variable in the
 * formula, or std::nullopt if it cannot be satisfied.
 *
 * Time Complexity: O(V + C) for V variables and C clauses
 * Space Complexity: O(V + C)
 */
std::optional<Assignment> solve2Sat(const Clauses& clauses) {
    Graph graph;
    std::vector<std::string> variables;
    std::unordered_set<std::string> seen;
    for (const Clause& clause : clauses) {
        if (clause.size() != 1 && clause.size() != 2) {
            throw std::invalid_argument("a 2-CNF clause has one or two literals");
        }
        const std::string& first = clause.front();
        const std::string& second = clause.back();
        for (const std::string& literal : clause) {
            const std::string name = variableName(literal);
            if (seen.insert(name).second) {
                variables.push_back(name);
            }
        }
        graph[negate(first)].push_back(second);
        graph[negate(second)].push_back(first);
    }

    std::vector<std::string> nodes;
    for (const std::string& name : variables) {
        nodes.push_back(name);
        nodes.push_back("~" + name);
    }
    const std::unordered_map<std::string, int32_t> component = stronglyConnectedComponents(graph, nodes);
    Assignment assignment;
    for (const std::string& name : variables) {
        const int32_t positive = component.at(name);
        const int32_t negative = component.at("~" + name);
        if (positive == negative) {
            return std::nullopt;
        }
        assignment.put(name, positive < negative);
    }
    return assignment;
}

/** True if every clause has at least one true literal under `assignment`. */
bool satisfies(const Clauses& clauses, const Assignment& assignment) {
    for (const Clause& clause : clauses) {
        bool any = false;
        for (const std::string& literal : clause) {
            const bool value = startsWith(literal, "~") ? !assignment.at(literal.substr(1)) : assignment.at(literal);
            if (value) {
                any = true;
                break;
            }
        }
        if (!any) {
            return false;
        }
    }
    return true;
}

/** Independent oracle: try every assignment of the variables. */
bool isSatisfiableByBruteForce(const Clauses& clauses) {
    std::set<std::string> sorted;
    for (const Clause& clause : clauses) {
        for (const std::string& literal : clause) {
            sorted.insert(variableName(literal));
        }
    }
    const std::vector<std::string> names(sorted.begin(), sorted.end());
    for (int64_t bits = 0; bits < (int64_t{1} << names.size()); bits++) {
        Assignment assignment;
        for (std::size_t i = 0; i < names.size(); i++) {
            assignment.put(names[i], ((bits >> i) & 1) == 1);
        }
        if (satisfies(clauses, assignment)) {
            return true;
        }
    }
    return false;
}

// --- Test Suite ---

/** Arrays.toString(String[]): [a, b]. */
std::string fmt(const Clause& clause) {
    std::string out = "[";
    for (std::size_t i = 0; i < clause.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += clause[i];
    }
    return out + "]";
}

/** List<String[]> shown as a list of arrays. */
std::string show(const Clauses& clauses) {
    std::string out = "[";
    for (std::size_t i = 0; i < clauses.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(clauses[i]);
    }
    return out + "]";
}

/** Java's Map.toString: {a=true, b=false}; "null" for an absent result. */
std::string fmt(const std::optional<Assignment>& assignment) {
    if (!assignment) {
        return "null";
    }
    std::string out = "{";
    bool first = true;
    for (const auto& entry : assignment->entries()) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += entry.first + (entry.second ? "=true" : "=false");
    }
    return out + "}";
}

/** Map.of(...).equals(result): same entries regardless of order; a null result is never equal. */
bool sameAssignment(const std::map<std::string, bool>& expected, const std::optional<Assignment>& actual) {
    if (!actual || actual->size() != expected.size()) {
        return false;
    }
    for (const auto& [name, value] : expected) {
        bool found = false;
        for (const auto& entry : actual->entries()) {
            if (entry.first == name) {
                found = entry.second == value;
                break;
            }
        }
        if (!found) {
            return false;
        }
    }
    return true;
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::string n = NOT_SIGN;
    const std::string formula = "(" + n + "c OR b) AND (b OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)";
    const Clauses clauses = parseFormula(formula);
    check(1, clauses == Clauses{{"~c", "b"}, {"b", "c"}, {"~b", "c"}, {"~c", "~a"}},
          "the prompt's formula parses into its four clauses | Got: " + show(clauses));

    const std::optional<Assignment> result = solve2Sat(clauses);
    check(2, sameAssignment({{"c", true}, {"b", true}, {"a", false}}, result),
          "prompt example: the only solution is a = False, b = True, c = True | Got: " + fmt(result));

    const std::vector<std::string> texts = {
        "(a OR a) AND (" + n + "a OR " + n + "a)",                                  // x and not x
        "(a OR b) AND (" + n + "a OR b) AND (a OR " + n + "b) AND (" + n + "a OR " + n + "b)",
        "(a OR b)",
        "(" + n + "a OR b) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
        "(a OR b) AND (" + n + "a OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
        "(" + n + "x OR y) AND (" + n + "y OR z) AND (" + n + "z OR " + n + "x) AND (x OR x)",
        "(a) AND (" + n + "a OR b) AND (" + n + "b OR c)",
    };
    const std::vector<bool> satisfiableExpected = {false, false, true, true, true, false, true};
    int testNumber = 2;
    for (std::size_t i = 0; i < texts.size(); i++) {
        testNumber++;
        const Clauses parsed = parseFormula(texts[i]);
        const std::optional<Assignment> solved = solve2Sat(parsed);
        const bool ok = !solved.has_value() == !satisfiableExpected[i] && (!solved || satisfies(parsed, *solved))
                        && satisfiableExpected[i] == isSatisfiableByBruteForce(parsed);
        check(testNumber, ok,
              texts[i] + " | Satisfiable: " + (satisfiableExpected[i] ? "true" : "false")
                  + ", Got: " + (solved ? fmt(solved) : std::string("False")));
    }

    testNumber++;
    const std::optional<Assignment> empty = solve2Sat(Clauses{});
    check(testNumber, empty.has_value() && empty->empty(),
          "an empty formula is trivially satisfied by the empty assignment");

    testNumber++;
    const bool parserOk = parseFormula("(NOT a OR !b) AND (~c or d)") == Clauses{{"~a", "~b"}, {"~c", "d"}}
                          && parseFormula("(" + n + n + "a OR b)") == Clauses{{"a", "b"}};
    check(testNumber, parserOk,
          "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)");

    testNumber++;
    std::vector<std::string> accepted;
    for (const std::string& bad : std::vector<std::string>{"", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)"}) {
        try {
            parseFormula(bad);
            accepted.push_back(bad);
        } catch (const std::invalid_argument&) {
            // rejected, as required
        }
    }
    check(testNumber, accepted.empty(),
          "malformed formulas (3-literal clause, empty parts, bad names) raise IllegalArgumentException | Accepted: "
              + fmt(accepted));

    testNumber++;
    Random rng(141);
    int bad = 0;
    int satCount = 0;
    int unsatCount = 0;
    const std::vector<std::string> signs = {"", "~"};
    const std::vector<int32_t> sizes = {1, 2, 2, 2};
    for (int round = 0; round < 3000; round++) {
        const int32_t vars = 1 + rng.nextInt(6);
        Clauses clauseList;
        const int32_t count = rng.nextInt(13);
        for (int32_t c = 0; c < count; c++) {
            Clause literals(static_cast<std::size_t>(sizes[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(sizes.size())))]));
            for (auto& literal : literals) {
                // Sequenced explicitly: Java evaluates the sign before the variable index.
                const std::string sign = signs[static_cast<std::size_t>(rng.nextInt(2))];
                literal = sign + "v" + std::to_string(rng.nextInt(vars));
            }
            clauseList.push_back(literals);
        }
        const std::optional<Assignment> solved = solve2Sat(clauseList);
        const bool expected = isSatisfiableByBruteForce(clauseList);
        if (expected) {
            satCount++;
        } else {
            unsatCount++;
        }
        if (solved.has_value() != expected || (solved && !satisfies(clauseList, *solved))) {
            bad++;
        }
    }
    check(testNumber, bad == 0 && satCount > 300 && unsatCount > 300,
          "3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment "
          "returned really satisfies the formula (" + std::to_string(satCount) + " satisfiable, "
              + std::to_string(unsatCount) + " not) | Bad: " + std::to_string(bad));

    testNumber++;
    const int32_t steps = 50000;
    Clauses chain;                                                                 // x0 -> x1 -> ... -> x50000
    for (int32_t i = 0; i < steps; i++) {
        chain.push_back({"~x" + std::to_string(i), "x" + std::to_string(i + 1)});
    }
    Clauses forced = chain;
    forced.push_back({"x0"});
    const std::optional<Assignment> forcedResult = solve2Sat(forced);
    Clauses contradictory = forced;
    contradictory.push_back({"~x" + std::to_string(steps)});
    const std::optional<Assignment> contradiction = solve2Sat(contradictory);
    bool allTrue = forcedResult.has_value();
    for (int32_t i = 0; allTrue && i <= steps; i++) {
        allTrue = forcedResult->at("x" + std::to_string(i));
    }
    check(testNumber, allTrue && !contradiction.has_value(),
          "a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' "
          "makes it unsatisfiable");

    return failures > 0 ? 1 : 0;
}
