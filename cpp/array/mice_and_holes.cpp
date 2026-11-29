/*
 * This problem was asked by Amazon.
 *
 * Consider the following scenario: there are N mice and N holes placed at
 * integer points along a line. Given this, find a method that maps mice to
 * holes such that the largest number of steps any mouse takes is minimized.
 *
 * Each move consists of moving one mouse one unit to the left or right, and
 * only one mouse can fit inside each hole.
 *
 * For example, suppose the mice are positioned at [1, 4, 9, 15], and the
 * holes are located at [10, -5, 0, 16]. In this case, the best pairing would
 * require us to send the mouse at 1 to the hole at -5, so our function should
 * return 6
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

// Exact port of java.util.Random (48-bit LCG) so seeded streams match Java.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); with wrapping int arithmetic.
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(sum) >= 0) {
                    break;
                }
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += "]";
    return out;
}

std::string fmt(const std::vector<std::vector<int32_t>>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    out += "]";
    return out;
}

std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += "]";
    return out;
}

struct SortedPair {
    std::vector<int32_t> mice;
    std::vector<int32_t> holes;
};

SortedPair sortedPairs(const std::vector<int32_t>& mice, const std::vector<int32_t>& holes) {
    if (mice.size() != holes.size()) {
        throw std::invalid_argument("there must be as many holes as mice");
    }
    SortedPair sorted{mice, holes};
    std::sort(sorted.mice.begin(), sorted.mice.end());
    std::sort(sorted.holes.begin(), sorted.holes.end());
    return sorted;
}

int64_t absDiff(int32_t a, int32_t b) {
    const int64_t d = static_cast<int64_t>(a) - b;
    return d < 0 ? -d : d;
}

int64_t tryAssignments(const std::vector<int32_t>& mice, const std::vector<int32_t>& holes, std::vector<bool>& taken,
                       std::size_t mouse, int64_t largestSoFar) {
    if (mouse == mice.size()) {
        return largestSoFar;
    }
    int64_t best = std::numeric_limits<int64_t>::max();
    for (std::size_t h = 0; h < holes.size(); ++h) {
        if (taken[h]) {
            continue;
        }
        taken[h] = true;
        const int64_t distance = absDiff(mice[mouse], holes[h]);
        best = std::min(best, tryAssignments(mice, holes, taken, mouse + 1, std::max(largestSoFar, distance)));
        taken[h] = false;
    }
    return best;
}

}  // namespace

/**
 * Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
 * Crossing pairs never help: if mouse a < b were sent to holes y > x (crossed), swapping to a->x and
 * b->y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
 * crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
 *
 * The vectors must have equal lengths (std::invalid_argument otherwise). With no mice the answer
 * is 0. The inputs are not modified. Distances are returned as int64_t so extreme int positions cannot
 * overflow.
 *
 * Time Complexity: O(N log N)
 * Space Complexity: O(N) for the sorted copies
 */
int64_t minLargestMove(const std::vector<int32_t>& mice, const std::vector<int32_t>& holes) {
    const SortedPair sorted = sortedPairs(mice, holes);
    int64_t largest = 0;
    for (std::size_t i = 0; i < mice.size(); ++i) {
        largest = std::max(largest, absDiff(sorted.mice[i], sorted.holes[i]));
    }
    return largest;
}

/**
 * The optimal pairing itself: a vector of {mouse position, hole position} pairs, ordered left to
 * right.
 */
std::vector<std::vector<int32_t>> assignHoles(const std::vector<int32_t>& mice, const std::vector<int32_t>& holes) {
    const SortedPair sorted = sortedPairs(mice, holes);
    std::vector<std::vector<int32_t>> pairs;
    pairs.reserve(mice.size());
    for (std::size_t i = 0; i < mice.size(); ++i) {
        pairs.push_back({sorted.mice[i], sorted.holes[i]});
    }
    return pairs;
}

/** Independent oracle: try every one-to-one assignment of mice to holes. */
int64_t minLargestMoveByPermutations(const std::vector<int32_t>& mice, const std::vector<int32_t>& holes) {
    if (mice.size() != holes.size()) {
        throw std::invalid_argument("there must be as many holes as mice");
    }
    if (mice.empty()) {
        return 0;
    }
    std::vector<bool> taken(holes.size(), false);
    return tryAssignments(mice, holes, taken, 0, 0);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const int64_t firstResult = minLargestMove({1, 4, 9, 15}, {10, -5, 0, 16});
    check(1, firstResult == 6,
          std::format("prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: {}", firstResult));

    const std::vector<std::vector<int32_t>> pairs = assignHoles({1, 4, 9, 15}, {10, -5, 0, 16});
    check(2, pairs == std::vector<std::vector<int32_t>>({{1, -5}, {4, 0}, {9, 10}, {15, 16}}),
          "the pairing is sorted against sorted | Got: " + fmt(pairs));

    struct Layout {
        std::vector<int32_t> mice;
        std::vector<int32_t> holes;
    };
    const std::vector<Layout> layouts = {
        {{}, {}},
        {{5}, {5}},
        {{5}, {-3}},
        {{1, 2}, {2, 1}},
        {{0, 10}, {4, 6}},
        {{-3, -1, 7}, {8, -2, 0}},
        {{3, 3, 3}, {1, 5, 3}},
    };
    const std::vector<int64_t> expected = {0, 0, 8, 0, 4, 1, 2};
    int testNumber = 2;
    for (std::size_t i = 0; i < layouts.size(); ++i) {
        ++testNumber;
        const std::vector<int32_t>& layoutMice = layouts[i].mice;
        const std::vector<int32_t>& layoutHoles = layouts[i].holes;
        const int64_t got = minLargestMove(layoutMice, layoutHoles);
        const int64_t oracle = minLargestMoveByPermutations(layoutMice, layoutHoles);
        check(testNumber, got == expected[i] && expected[i] == oracle,
              std::format("mice={}, holes={} | Expected: {}, Got: {}, all assignments: {}", fmt(layoutMice),
                          fmt(layoutHoles), expected[i], got, oracle));
    }

    ++testNumber;
    try {
        (void)minLargestMove({1, 2}, {1});
        check(testNumber, false, "different counts | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(testNumber, true, "different numbers of mice and holes raise IllegalArgumentException");
    }

    ++testNumber;
    const std::vector<int32_t> mice = {9, 1, 15, 4};
    const std::vector<int32_t> holes = {10, -5, 0, 16};
    (void)minLargestMove(mice, holes);
    check(testNumber, mice == std::vector<int32_t>({9, 1, 15, 4}) && holes == std::vector<int32_t>({10, -5, 0, 16}),
          "the inputs are not reordered");

    ++testNumber;
    JavaRandom rng(135);
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; ++round) {
        const int32_t n = rng.nextInt(8);
        std::vector<int32_t> randomMice(static_cast<std::size_t>(n));
        std::vector<int32_t> randomHoles(static_cast<std::size_t>(n));
        for (int32_t i = 0; i < n; ++i) {
            randomMice[static_cast<std::size_t>(i)] = rng.nextInt(41) - 20;
        }
        for (int32_t i = 0; i < n; ++i) {
            randomHoles[static_cast<std::size_t>(i)] = rng.nextInt(41) - 20;
        }
        if (minLargestMove(randomMice, randomHoles) != minLargestMoveByPermutations(randomMice, randomHoles)) {
            bad.push_back(fmt(randomMice) + " / " + fmt(randomHoles));
        }
    }
    check(testNumber, bad.empty(),
          "1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: " +
              fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(1, bad.size())))));

    return failures > 0 ? 1 : 0;
}
