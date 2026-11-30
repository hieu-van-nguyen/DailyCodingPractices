/*
 * This problem was asked by Google.
 *
 * You are given a starting state start, a list of transition probabilities
 * for a Markov chain, and a number of steps numSteps. Run the Markov chain
 * starting from start for numSteps and compute the number of times we
 * visited each state.
 *
 * For example, given the starting state a, number of steps 5000, and the
 * following transition probabilities (each entry is source, target, probability;
 * in C++ a vector of Transition objects):
 *
 * [
 *   ('a', 'a', 0.9),
 *   ('a', 'b', 0.075),
 *   ('a', 'c', 0.025),
 *   ('b', 'a', 0.15),
 *   ('b', 'b', 0.8),
 *   ('b', 'c', 0.05),
 *   ('c', 'a', 0.25),
 *   ('c', 'b', 0.25),
 *   ('c', 'c', 0.5)
 * ]
 *
 * One instance of running this Markov chain might produce
 * { 'a': 3012, 'b': 1656, 'c': 332 }.
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <initializer_list>
#include <iostream>
#include <map>
#include <random>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Java's 48-bit LCG java.util.Random (only the parts this file needs), so seeded runs match Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    double nextDouble() {
        int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Math.random(): an unseeded uniform draw in [0, 1). */
static double mathRandom() {
    static std::mt19937_64 engine{std::random_device{}()};
    return static_cast<double>(engine() >> 11) * 0x1.0p-53;
}

/** One edge of the chain: from {@code source} to {@code target} with the given probability. */
template <typename S>
struct Transition {
    S source;
    S target;
    double probability;
};

static const std::vector<Transition<char>> EXAMPLE_TRANSITIONS = {
    {'a', 'a', 0.9},  {'a', 'b', 0.075}, {'a', 'c', 0.025},
    {'b', 'a', 0.15}, {'b', 'b', 0.8},   {'b', 'c', 0.05},
    {'c', 'a', 0.25}, {'c', 'b', 0.25},  {'c', 'c', 0.5}};

/**
 * Visit counts that keep first-visit order (Java: LinkedHashMap<S, Integer>); equality ignores order, like
 * Map.equals. Needs S to be orderable and formattable.
 */
template <typename S>
class VisitMap {
public:
    VisitMap() = default;

    VisitMap(std::initializer_list<std::pair<S, int32_t>> init) {
        for (const auto& [key, count] : init) {
            index_[key] = entries_.size();
            entries_.emplace_back(key, count);
        }
    }

    /** visits.merge(key, 1, Integer::sum) */
    void increment(const S& key) {
        auto it = index_.find(key);
        if (it == index_.end()) {
            index_[key] = entries_.size();
            entries_.emplace_back(key, 1);
        } else {
            entries_[it->second].second++;
        }
    }

    bool empty() const { return entries_.empty(); }

    const std::vector<std::pair<S, int32_t>>& entries() const { return entries_; }

    /** The count of {@code key}, or nullptr if the state was never visited. */
    const int32_t* find(const S& key) const {
        auto it = index_.find(key);
        return it == index_.end() ? nullptr : &entries_[it->second].second;
    }

    bool operator==(const VisitMap& other) const {
        if (entries_.size() != other.entries_.size()) {
            return false;
        }
        for (const auto& [key, count] : entries_) {
            const int32_t* theirs = other.find(key);
            if (theirs == nullptr || *theirs != count) {
                return false;
            }
        }
        return true;
    }

    /** Java's Map.toString: {a=2, b=1}. */
    std::string toString() const {
        std::string out = "{";
        for (size_t i = 0; i < entries_.size(); i++) {
            out += std::format("{}{}={}", i > 0 ? ", " : "", entries_[i].first, entries_[i].second);
        }
        return out + "}";
    }

private:
    std::vector<std::pair<S, int32_t>> entries_;
    std::map<S, size_t> index_;
};

/** Cumulative outgoing-probability table of one state. */
template <typename S>
struct Row {
    std::vector<S> targets;
    std::vector<double> cumulative;
};

/** First index whose value is strictly greater than {@code x} (Python's bisect_right). */
static size_t bisectRight(const std::vector<double>& sorted, double x) {
    auto lo = static_cast<uint32_t>(0);
    auto hi = static_cast<uint32_t>(sorted.size());
    while (lo < hi) {
        uint32_t mid = (lo + hi) >> 1;
        if (x < sorted[mid]) {
            hi = mid;
        } else {
            lo = mid + 1;
        }
    }
    return lo;
}

/**
 * Counts visits to each state over {@code numSteps} states, in the same sense as the prompt's example (whose
 * counts sum to numSteps): the starting state is the first visit and each of the remaining numSteps - 1
 * transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a negative
 * number, gives an empty map).
 *
 * <p>Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
 * search of one uniform draw in [0, 1) (the same technique as a weighted random choice). {@code uniform} is
 * injectable for deterministic tests. The result keeps first-visit order.
 *
 * <p>Throws std::invalid_argument (Java: IllegalArgumentException) if some state's outgoing probabilities
 * don't sum to 1, or the walk reaches a state with no outgoing transitions.
 *
 * <p>Time Complexity: O(numSteps * log k), k = outgoing edges per state
 * <p>Space Complexity: O(number of transitions)
 */
template <typename S>
static VisitMap<S> runMarkovChain(const S& start, const std::vector<Transition<S>>& transitions, int32_t numSteps,
                                  const std::function<double()>& uniform) {
    std::unordered_map<S, Row<S>> table;
    for (const Transition<S>& t : transitions) {
        Row<S>& row = table[t.source];
        row.targets.push_back(t.target);
        double previous = row.cumulative.empty() ? 0.0 : row.cumulative.back();
        row.cumulative.push_back(previous + t.probability);
    }

    for (const auto& [key, row] : table) {
        if (std::abs(row.cumulative.back() - 1.0) > 1e-9) {
            throw std::invalid_argument(std::format("probabilities leaving {} must sum to 1", key));
        }
    }

    VisitMap<S> visits;
    S state = start;
    for (int32_t step = 0; step < numSteps; step++) {
        visits.increment(state);
        if (step == numSteps - 1) {
            break;
        }
        auto it = table.find(state);
        if (it == table.end()) {
            throw std::invalid_argument(std::format("state {} has no outgoing transitions", state));
        }
        const Row<S>& row = it->second;
        size_t index = bisectRight(row.cumulative, uniform());
        state = row.targets[std::min(index, row.targets.size() - 1)];
    }
    return visits;
}

/** Uses mathRandom() (Java: Math.random()) as the source of uniform draws in [0, 1). */
template <typename S>
static VisitMap<S> runMarkovChain(const S& start, const std::vector<Transition<S>>& transitions, int32_t numSteps) {
    return runMarkovChain<S>(start, transitions, numSteps, mathRandom);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** A supplier replaying the given draws in order (NoSuchElementException once they run out). */
static std::function<double()> draws(std::vector<double> values) {
    return [values = std::move(values), position = static_cast<size_t>(0)]() mutable {
        if (position >= values.size()) {
            throw NoSuchElementException("no more draws");
        }
        return values[position++];
    };
}

int main() {
    // Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
    // from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
    // Visits: a, b, a, c, c.
    VisitMap<char> result = runMarkovChain<char>('a', EXAMPLE_TRANSITIONS, 5, draws({0.95, 0.0, 0.99, 0.5}));
    VisitMap<char> expected = {{'a', 2}, {'b', 1}, {'c', 2}};
    check(1, result == expected,
          "deterministic walk a,b,a,c,c | Expected: " + expected.toString() + ", Got: " + result.toString());

    // An absorbing state keeps the walk in place.
    const std::vector<Transition<char>> absorbing = {{'a', 'b', 1.0}, {'b', 'b', 1.0}};
    result = runMarkovChain<char>('a', absorbing, 5, [] { return 0.3; });
    expected = {{'a', 1}, {'b', 4}};
    check(2, result == expected,
          "absorbing state | Expected: " + expected.toString() + ", Got: " + result.toString());

    result = runMarkovChain<char>('a', EXAMPLE_TRANSITIONS, 1);
    check(3, result == VisitMap<char>{{'a', 1}}, "one step visits only the start | Got: " + result.toString());
    check(4, runMarkovChain<char>('a', EXAMPLE_TRANSITIONS, 0).empty(), "zero steps");

    // Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
    // chain. No frequency assertions.
    JavaRandom rng(2026);
    result = runMarkovChain<char>('a', EXAMPLE_TRANSITIONS, 5000, [&rng] { return rng.nextDouble(); });
    int32_t total = 0;
    bool inChain = true;
    const std::set<char> chainStates = {'a', 'b', 'c'};
    for (const auto& [state, count] : result.entries()) {
        total += count;
        inChain = inChain && chainStates.contains(state);
    }
    const int32_t* aCount = result.find('a');
    bool ok = total == 5000 && inChain && aCount != nullptr && *aCount >= 1;
    check(5, ok, "seeded 5000-step run: counts sum to 5000, states within the chain | Got: " + result.toString());

    bool raised = false;
    try {
        runMarkovChain<char>('a', std::vector<Transition<char>>{{'a', 'a', 0.5}}, 3);
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(6, raised, "probabilities don't sum to 1 raises IllegalArgumentException");

    raised = false;
    try {
        runMarkovChain<char>('a', std::vector<Transition<char>>{{'a', 'z', 1.0}}, 3, [] { return 0.1; });
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(7, raised, "dead-end state raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
