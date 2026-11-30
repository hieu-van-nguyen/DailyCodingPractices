/*
 * This problem was asked by Google.
 *
 * The game of Nim is played as follows. Starting with three heaps, each
 * containing a variable number of items, two players take turns removing one
 * or more items from a single pile. The player who eventually is forced to
 * take the last stone loses. For example, if the initial heap sizes are 3, 4,
 * and 5, a game could be played as shown below:
 *
 *   A  |  B  |  C
 * -----------------
 *   3  |  4  |  5
 *   3  |  1  |  3
 *   3  |  1  |  3
 *   0  |  1  |  3
 *   0  |  1  |  0
 *   0  |  0  |  0
 *
 * In other words, to start, the first player takes three items from pile B.
 * The second player responds by removing two stones from pile C. The game
 * continues in this way until player one takes last stone and loses.
 *
 * Given a list of non-zero starting values [a, b, c], and assuming optimal
 * play, determine whether the first player has a forced win.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
 * Sprague-Grundy result with one exception:
 * - if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
 *   XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
 *   single-stone heaps);
 * - if every heap has at most one stone, the players are forced to alternate taking single stones, so the
 *   player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
 *   last stone).
 *
 * An all-empty position counts as a win for the player to move, because the previous player just took the
 * last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
 * heap size throws std::invalid_argument (the Python non-integer checks have no C++ counterpart).
 *
 * Time Complexity: O(number of heaps)
 * Space Complexity: O(1)
 */
static bool firstPlayerWins(const std::vector<int32_t>& heaps) {
    for (const int32_t h : heaps) {
        if (h < 0) {
            throw std::invalid_argument("heap sizes must be non-negative integers");
        }
    }
    bool allAtMostOne = true;
    int64_t sum = 0;
    for (const int32_t h : heaps) {
        if (h > 1) {
            allAtMostOne = false;
        }
        sum += h;
    }
    if (allAtMostOne) {
        return sum % 2 == 0;
    }
    int32_t xorValue = 0;
    for (const int32_t h : heaps) {
        xorValue ^= h;
    }
    return xorValue != 0;
}

static std::vector<int32_t> sortedKey(std::vector<int32_t> heaps) {
    std::sort(heaps.begin(), heaps.end());
    return heaps;
}

static bool wins(const std::vector<int32_t>& state, std::map<std::vector<int32_t>, bool>& memo) {
    const auto cached = memo.find(state);
    if (cached != memo.end()) {
        return cached->second;
    }
    bool result = false;
    int32_t total = 0;
    for (const int32_t h : state) {
        total += h;
    }
    if (total == 0) {
        result = true;                                    // the opponent just took the last stone
    } else {
        for (std::size_t i = 0; i < state.size() && !result; i++) {
            const int32_t size = state[i];
            for (int32_t take = 1; take <= size; take++) {
                std::vector<int32_t> after = state;
                after[i] = size - take;
                if (!wins(sortedKey(after), memo)) {
                    result = true;
                    break;
                }
            }
        }
    }
    memo[state] = result;
    return result;
}

/** Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored). */
static bool firstPlayerWinsBySearch(const std::vector<int32_t>& heaps) {
    std::map<std::vector<int32_t>, bool> memo;
    return wins(sortedKey(heaps), memo);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java Arrays.toString text for an int[]: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(list[i]);
    }
    return out + "]";
}

/** Java-style List<String> text: [a, b, c] (no quotes). */
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

static std::vector<std::string> firstThree(const std::vector<std::string>& list) {
    return std::vector<std::string>(list.begin(),
                                    list.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, list.size())));
}

/** Calls {@code visit} for every heap vector of the given length with entries in [0, maxSize]. */
static void forEachPosition(int32_t length, int32_t maxSize,
                            const std::function<void(const std::vector<int32_t>&)>& visit) {
    std::vector<int32_t> heaps(static_cast<std::size_t>(length), 0);
    while (true) {
        visit(heaps);
        int32_t i = length - 1;
        while (i >= 0 && heaps[static_cast<std::size_t>(i)] == maxSize) {
            heaps[static_cast<std::size_t>(i)] = 0;
            i--;
        }
        if (i < 0) {
            return;
        }
        heaps[static_cast<std::size_t>(i)]++;
    }
}

struct NimCase {
    std::vector<int32_t> heaps;
    bool expected;
};

int main() {
    const bool first = firstPlayerWins({3, 4, 5});
    check(1, first, std::format("the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: {}", first));

    const std::vector<NimCase> testCases = {
        {{1}, false},               // forced to take the only (last) stone
        {{2}, true},                // take one, leaving the opponent the last stone
        {{1, 1}, true},             // take one; the opponent must take the last
        {{1, 1, 1}, false},
        {{2, 2}, false},            // XOR 0
        {{1, 2}, true},
        {{1, 1, 2}, true},          // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
        {{3, 3}, false},
        {{1, 2, 3}, false},
        {{4, 5, 6}, true},
        {{7}, true},
        {{2, 1, 1}, true},
    };
    int number = 1;
    for (const NimCase& testCase : testCases) {
        number++;
        const bool result = firstPlayerWins(testCase.heaps);
        const bool oracle = firstPlayerWinsBySearch(testCase.heaps);
        check(number, result == testCase.expected && oracle == testCase.expected,
              std::format("heaps={} | Expected: {}, Got: {}, search says: {}", fmt(testCase.heaps), testCase.expected,
                          result, oracle));
    }

    number++;
    std::vector<std::string> bad;
    for (int32_t count = 1; count < 5; count++) {
        forEachPosition(count, 4, [&bad](const std::vector<int32_t>& heaps) {
            if (firstPlayerWins(heaps) != firstPlayerWinsBySearch(heaps)) {
                bad.push_back(fmt(heaps));
            }
        });
    }
    check(number, bad.empty(),
          "every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: " + fmt(firstThree(bad)));

    number++;
    std::vector<std::string> bad7;
    forEachPosition(7, 2, [&bad7](const std::vector<int32_t>& heaps) {
        if (firstPlayerWins(heaps) != firstPlayerWinsBySearch(heaps)) {
            bad7.push_back(fmt(heaps));
        }
    });
    check(number, bad7.empty(),
          "every position of 7 heaps of size 0-2, where the single-stone rule matters most | Bad: " +
              fmt(firstThree(bad7)));

    number++;
    std::vector<std::string> badOrder;
    for (const std::vector<int32_t>& h : std::vector<std::vector<int32_t>>{{3, 4, 5}, {1, 2, 3}, {5, 5, 1}, {0, 0, 6}}) {
        const std::vector<int32_t> reversed(h.rbegin(), h.rend());
        if (firstPlayerWins(h) != firstPlayerWins(reversed)) {
            badOrder.push_back(fmt(h));
        }
    }
    check(number, badOrder.empty(), "the order of the heaps does not matter | Bad: " + fmt(badOrder));

    // Python checks that negative, fractional and non-numeric sizes raise ValueError; the C++ vector<int32_t>
    // type rules out the latter two, so only the negative sizes are checked here.
    number++;
    std::vector<std::string> errors;
    for (const std::vector<int32_t>& heaps : std::vector<std::vector<int32_t>>{
             {-1, 2}, {2, -1}, {std::numeric_limits<int32_t>::min()}}) {
        try {
            firstPlayerWins(heaps);
            errors.push_back(fmt(heaps));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, errors.empty(), "negative sizes raise IllegalArgumentException | Accepted: " + fmt(errors));

    return failures > 0 ? 1 : 0;
}
