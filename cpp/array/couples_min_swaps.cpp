/*
 * This problem was asked by Spotify.
 *
 * There are N couples sitting in a row of length 2 * N. They are currently
 * ordered randomly, but would like to rearrange themselves so that each
 * couple's partners can sit side by side.
 *
 * What is the minimum number of swaps necessary for this to happen?
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

static bool isPermutation(const std::vector<int32_t>& row) {
    std::vector<bool> seen(row.size(), false);
    for (const int32_t person : row) {
        if (person < 0 || static_cast<size_t>(person) >= row.size() || seen[static_cast<size_t>(person)]) {
            return false;
        }
        seen[static_cast<size_t>(person)] = true;
    }
    return true;
}

/**
 * Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
 *
 * <p>People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is {@code person ^ 1}.
 * Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
 * into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
 * waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
 * fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
 * cycles.
 *
 * <p>Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
 * (std::invalid_argument otherwise). The input is not modified.
 *
 * <p>Time Complexity: O(N)
 * <p>Space Complexity: O(N)
 */
int32_t minSwapsForCouples(const std::vector<int32_t>& row) {
    const size_t n = row.size();
    if (n % 2 != 0 || !isPermutation(row)) {
        throw std::invalid_argument("row must be a permutation of 0..2N-1");
    }

    std::vector<int32_t> seats(row);
    std::vector<size_t> where(n);
    for (size_t seat = 0; seat < n; seat++) {
        where[static_cast<size_t>(seats[seat])] = seat;
    }
    int32_t swaps = 0;
    for (size_t i = 0; i < n; i += 2) {
        const int32_t partner = seats[i] ^ 1;
        if (seats[i + 1] != partner) {
            const size_t j = where[static_cast<size_t>(partner)];
            const int32_t displaced = seats[i + 1];
            seats[i + 1] = partner;
            seats[j] = displaced;
            where[static_cast<size_t>(partner)] = i + 1;
            where[static_cast<size_t>(displaced)] = j;
            swaps++;
        }
    }
    return swaps;
}

static bool solved(const std::vector<int32_t>& state) {
    for (size_t i = 0; i < state.size(); i += 2) {
        if ((state[i] ^ 1) != state[i + 1]) {
            return false;
        }
    }
    return true;
}

/**
 * Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
 * Returns -1 if no arrangement is solved (cannot happen for a valid row).
 */
int32_t minSwapsBruteForce(const std::vector<int32_t>& row) {
    std::set<std::vector<int32_t>> seen;   // ordered set of arrangements (stands in for a set of Arrays.toString keys)
    seen.insert(row);
    std::deque<std::pair<std::vector<int32_t>, int32_t>> queue;
    queue.emplace_back(row, 0);
    while (!queue.empty()) {
        auto [state, steps] = std::move(queue.front());
        queue.pop_front();
        if (solved(state)) {
            return steps;
        }
        for (size_t i = 0; i < state.size(); i++) {
            for (size_t j = i + 1; j < state.size(); j++) {
                std::vector<int32_t> swapped(state);
                swapped[i] = state[j];
                swapped[j] = state[i];
                if (seen.insert(swapped).second) {
                    queue.emplace_back(std::move(swapped), steps + 1);
                }
            }
        }
    }
    return -1;
}

// --- Test Suite ---

// Deterministic generator (splitmix64) standing in for java.util.Random; the numeric stream differs from Java.
class Random {
public:
    explicit Random(uint64_t seed) : state_(seed) {}

    uint64_t next64() {
        state_ += 0x9E3779B97F4A7C15ULL;
        uint64_t z = state_;
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }

    // Uniform in [0, bound) by rejection sampling.
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        const auto b = static_cast<uint64_t>(bound);
        const uint64_t limit = (UINT64_MAX / b) * b;
        uint64_t r = next64();
        while (r >= limit) {
            r = next64();
        }
        return static_cast<int32_t>(r % b);
    }

private:
    uint64_t state_;
};

// Fisher-Yates, like Collections.shuffle(list, rng).
template <typename T>
static void shuffle(std::vector<T>& v, Random& rng) {
    for (size_t i = v.size(); i > 1; i--) {
        std::swap(v[i - 1], v[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

// Formats a vector like Java's List.toString / Arrays.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static void permutations(std::vector<int32_t>& items, size_t k, std::vector<std::vector<int32_t>>& out) {
    if (k == items.size()) {
        out.push_back(items);
        return;
    }
    for (size_t i = k; i < items.size(); i++) {
        std::swap(items[k], items[i]);
        permutations(items, k + 1, out);
        std::swap(items[k], items[i]);
    }
}

int main() {
    using Ints = std::vector<int32_t>;
    const std::vector<Ints> rows{
        {0, 2, 1, 3},
        {3, 2, 0, 1},                 // both couples already adjacent
        {},
        {1, 0},
        {0, 2, 4, 6, 7, 1, 3, 5},     // a single cycle through all four couples: 4 - 1 swaps
        {5, 4, 2, 6, 3, 1, 0, 7},
        {0, 4, 2, 6, 1, 5, 3, 7},
        {1, 3, 0, 2},
    };
    const Ints expected{1, 0, 0, 0, 3, 2, 2, 1};

    int testNumber = 0;
    for (size_t i = 0; i < rows.size(); i++) {
        testNumber++;
        const Ints snapshot(rows[i]);
        const int32_t result = minSwapsForCouples(rows[i]);
        check(testNumber, result == expected[i] && rows[i] == snapshot, "row=" + fmt(rows[i])
              + " | Expected: " + std::to_string(expected[i]) + ", Got: " + std::to_string(result));
    }

    testNumber++;
    int bad = 0;
    std::string firstBad = "[]";
    for (const int32_t people : {2, 4, 6}) {
        Ints base(static_cast<size_t>(people));
        for (int32_t i = 0; i < people; i++) {
            base[static_cast<size_t>(i)] = i;
        }
        std::vector<Ints> all;
        permutations(base, 0, all);
        for (const Ints& arrangement : all) {
            if (minSwapsForCouples(arrangement) != minSwapsBruteForce(arrangement)) {
                if (bad == 0) {
                    firstBad = fmt(arrangement);
                }
                bad++;
            }
        }
    }
    check(testNumber, bad == 0, "every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: " + firstBad);

    testNumber++;
    Random rng(58);
    bad = 0;
    firstBad = "[]";
    for (int round = 0; round < 60; round++) {
        Ints arrangement;
        for (int32_t i = 0; i < 8; i++) {
            arrangement.push_back(i);
        }
        shuffle(arrangement, rng);
        if (minSwapsForCouples(arrangement) != minSwapsBruteForce(arrangement)) {
            if (bad == 0) {
                firstBad = fmt(arrangement);
            }
            bad++;
        }
    }
    check(testNumber, bad == 0, "60 random arrangements of 4 couples match the breadth-first minimum | Bad: " + firstBad);

    const std::vector<Ints> badRows{{0, 1, 2}, {0, 0, 1, 1}};
    for (const Ints& badRow : badRows) {
        testNumber++;
        try {
            minSwapsForCouples(badRow);
            check(testNumber, false, fmt(badRow) + " | Expected: IllegalArgumentException");
        } catch (const std::invalid_argument&) {
            check(testNumber, true, fmt(badRow) + " raises IllegalArgumentException");
        }
    }

    return failures > 0 ? 1 : 0;
}
