/*
 * This problem was asked by Walmart Labs.
 *
 * There are M people sitting in a row of N seats, where M < N. Your task is
 * to redistribute people such that there are no gaps between any of them,
 * while keeping overall movement to a minimum.
 *
 * For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
 * 1], where 0 represents an empty seat and 1 represents a person. In this
 * case, one solution would be to place the person on the right in the fourth
 * seat. We can consider the cost of a solution to be the sum of the absolute
 * distance each person must move, so that the cost here would be five.
 *
 * Given an input such as the one above, return the lowest possible cost of
 * moving people to remove all gaps.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row. */
static std::vector<int32_t> shiftedPositions(const std::vector<int32_t>& seats) {
    size_t people = 0;
    for (const int32_t seat : seats) {
        if (seat != 0 && seat != 1) {
            throw std::invalid_argument("seats must be 0 or 1");
        }
        people += static_cast<size_t>(seat);
    }
    std::vector<int32_t> shifted(people);
    size_t index = 0;
    for (size_t position = 0; position < seats.size(); position++) {
        if (seats[position] == 1) {
            shifted[index] = static_cast<int32_t>(position) - static_cast<int32_t>(index);
            index++;
        }
    }
    return shifted;
}

/**
 * Returns the lowest total distance people must move so that nobody has a gap between them.
 *
 * <p>The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
 * other never helps (swapping two people who cross can only shorten the total distance), so the i-th
 * person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
 * q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
 * classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
 * which keeps the block inside the row.
 *
 * <p>{@code seats} holds 0s and 1s (std::invalid_argument otherwise). With nobody seated the cost is 0.
 * The cost is returned as an int64_t.
 *
 * <p>Time Complexity: O(N)
 * <p>Space Complexity: O(M)
 */
int64_t minMoveCost(const std::vector<int32_t>& seats) {
    const std::vector<int32_t> shifted = shiftedPositions(seats);
    if (shifted.empty()) {
        return 0;
    }
    const int32_t median = shifted[shifted.size() / 2];                    // the q_i are already sorted
    int64_t cost = 0;
    for (const int32_t q : shifted) {
        cost += std::llabs(static_cast<int64_t>(q) - median);
    }
    return cost;
}

/**
 * One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
 */
std::vector<int32_t> compactedArrangement(const std::vector<int32_t>& seats) {
    const std::vector<int32_t> shifted = shiftedPositions(seats);
    if (shifted.empty()) {
        return seats;
    }
    const auto start = static_cast<size_t>(shifted[shifted.size() / 2]);
    std::vector<int32_t> arrangement(seats.size(), 0);
    for (size_t index = 0; index < shifted.size(); index++) {
        arrangement[start + index] = 1;
    }
    return arrangement;
}

/** Cheapest way to send people[index..] to the still-unused slots of the block that starts at {@code start}. */
static int64_t cheapestAssignment(const std::vector<int32_t>& people, int32_t start, size_t index,
                                  std::vector<bool>& used) {
    if (index == people.size()) {
        return 0;
    }
    int64_t best = std::numeric_limits<int64_t>::max();
    for (size_t slot = 0; slot < people.size(); slot++) {
        if (!used[slot]) {
            used[slot] = true;
            const int64_t rest = cheapestAssignment(people, start, index + 1, used);
            used[slot] = false;
            best = std::min(best, std::llabs(static_cast<int64_t>(people[index]) - (start + static_cast<int64_t>(slot))) + rest);
        }
    }
    return best;
}

/**
 * Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
 * block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
 */
int64_t minMoveCostByAssignment(const std::vector<int32_t>& seats) {
    size_t m = 0;
    for (const int32_t seat : seats) {
        m += static_cast<size_t>(seat);
    }
    const size_t n = seats.size();
    if (m == 0) {
        return 0;
    }
    std::vector<int32_t> people;
    for (size_t i = 0; i < n; i++) {
        if (seats[i] == 1) {
            people.push_back(static_cast<int32_t>(i));
        }
    }
    int64_t best = std::numeric_limits<int64_t>::max();
    for (size_t start = 0; start + m <= n; start++) {
        std::vector<bool> used(m, false);
        best = std::min(best, cheapestAssignment(people, static_cast<int32_t>(start), 0, used));
    }
    return best;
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

    // Uniform in [0, 1).
    double nextDouble() {
        return static_cast<double>(next64() >> 11) * 0x1.0p-53;
    }

private:
    uint64_t state_;
};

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

static std::vector<int32_t> occupied(const std::vector<int32_t>& row) {
    std::vector<int32_t> spots;
    for (size_t i = 0; i < row.size(); i++) {
        if (row[i] == 1) {
            spots.push_back(static_cast<int32_t>(i));
        }
    }
    return spots;
}

static bool gapFree(const std::vector<int32_t>& spots) {
    return spots.empty() || spots.back() - spots.front() == static_cast<int32_t>(spots.size()) - 1;
}

static int64_t totalMovement(const std::vector<int32_t>& people, const std::vector<int32_t>& spots) {
    int64_t moved = 0;
    for (size_t i = 0; i < std::min(people.size(), spots.size()); i++) {
        moved += std::llabs(static_cast<int64_t>(people[i]) - spots[i]);
    }
    return moved;
}

int main() {
    using Ints = std::vector<int32_t>;
    const Ints seats{0, 1, 1, 0, 1, 0, 0, 0, 1};
    const int64_t result = minMoveCost(seats);
    check(1, result == 5, "prompt example | Expected: 5, Got: " + std::to_string(result));

    const Ints arrangement = compactedArrangement(seats);
    const Ints positions = occupied(arrangement);
    const int64_t moved = totalMovement(occupied(seats), positions);
    check(2, gapFree(positions) && positions.size() == 4 && moved == 5,
          "the arrangement returned is gap-free, has everyone, and costs 5 | Got: " + fmt(arrangement));

    const std::vector<Ints> rows{{}, {0, 0, 0}, {1, 0, 0}, {1, 1, 1, 0},                  // already together
                                 {0, 1, 1, 0}, {1, 0, 1}, {1, 0, 0, 1}, {1, 0, 0, 0, 0, 1}, {1, 0, 1, 0, 1, 0, 1}, {1, 0, 0, 1, 0, 0, 1}};
    const std::vector<int64_t> expectedCosts{0, 0, 0, 0, 0, 1, 2, 4, 4, 4};
    int testNumber = 2;
    for (size_t i = 0; i < rows.size(); i++) {
        testNumber++;
        const int64_t got = minMoveCost(rows[i]);
        const int64_t oracle = minMoveCostByAssignment(rows[i]);
        check(testNumber, got == expectedCosts[i] && expectedCosts[i] == oracle, "seats=" + fmt(rows[i])
              + " | Expected: " + std::to_string(expectedCosts[i]) + ", Got: " + std::to_string(got)
              + ", exhaustive: " + std::to_string(oracle));
    }

    testNumber++;
    Random rng(124);
    int bad = 0;
    std::string firstBad = "[]";
    for (int round = 0; round < 800; round++) {
        Ints row(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < row.size(); i++) {
            row[i] = rng.nextInt(2);
        }
        const int64_t cost = minMoveCost(row);
        const Ints people = occupied(row);
        const Ints spots = occupied(compactedArrangement(row));
        if (cost != minMoveCostByAssignment(row) || spots.size() != people.size() || !gapFree(spots)
            || totalMovement(people, spots) != cost) {
            if (bad == 0) {
                firstBad = fmt(row);
            }
            bad++;
        }
    }
    check(testNumber, bad == 0,
          "800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: "
          + (bad == 0 ? std::string("[]") : firstBad));

    testNumber++;
    try {
        minMoveCost(Ints{1, 2, 0});
        check(testNumber, false, "seat value 2 | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(testNumber, true, "values other than 0 and 1 raise IllegalArgumentException");
    }

    testNumber++;
    Ints big(100000, 0);
    for (size_t i = 0; i < big.size(); i += 2) {
        big[i] = 1;
    }
    int64_t expectedBig = 0;                                              // the q_i are 0, 1, 2, ..., 49999 here
    for (int32_t q = 0; q < 50000; q++) {
        expectedBig += std::llabs(static_cast<int64_t>(q) - 25000);
    }
    const int64_t bigCost = minMoveCost(big);
    check(testNumber, bigCost == expectedBig, "100000 seats are handled in linear time (cost " + std::to_string(bigCost) + ")");

    return failures > 0 ? 1 : 0;
}
