/*
 * This problem was asked by Uber.
 *
 * One way to unlock an Android phone is through a pattern of swipes across
 * a 1-9 keypad.
 *
 * For a pattern to be valid, it must satisfy the following:
 *
 * All of its keys must be distinct.
 * It must not connect two keys by jumping over a third key, unless that key
 * has already been used.
 * For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.
 *
 * Find the total number of valid unlock patterns of length N, where
 * 1 <= N <= 9
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

// The keypad is
//     1 2 3
//     4 5 6
//     7 8 9
// SKIP[a][b] is the key lying exactly between a and b, or 0 if there is none.
using SkipTable = std::array<std::array<int32_t, 10>, 10>;

SkipTable buildSkip() {
    SkipTable skip{};
    const std::array<std::array<int32_t, 3>, 8> triples = {{{1, 3, 2}, {4, 6, 5}, {7, 9, 8}, {1, 7, 4},
                                                            {2, 8, 5}, {3, 9, 6}, {1, 9, 5}, {3, 7, 5}}};
    for (const auto& t : triples) {
        skip.at(static_cast<size_t>(t[0])).at(static_cast<size_t>(t[1])) = t[2];
        skip.at(static_cast<size_t>(t[1])).at(static_cast<size_t>(t[0])) = t[2];
    }
    return skip;
}

const SkipTable SKIP = buildSkip();

int32_t skipOf(int32_t a, int32_t b) {
    return SKIP.at(static_cast<size_t>(a)).at(static_cast<size_t>(b));
}

int64_t extend(int32_t key, int32_t length, int32_t used, int32_t n) {
    if (length == n) {
        return 1;
    }
    int64_t total = 0;
    for (int32_t next = 1; next < 10; next++) {
        if (((used >> next) & 1) != 0) {
            continue;
        }
        const int32_t middle = skipOf(key, next);
        if (middle != 0 && ((used >> middle) & 1) == 0) {
            continue;
        }
        total += extend(next, length + 1, used | (1 << next), n);
    }
    return total;
}

/** Key jumped over by a move from a to b, or 0 when the move jumps over nothing. */
int32_t jumpedKey(int32_t a, int32_t b) {
    const int32_t r1 = (a - 1) / 3;
    const int32_t c1 = (a - 1) % 3;
    const int32_t r2 = (b - 1) / 3;
    const int32_t c2 = (b - 1) % 3;
    if ((r1 + r2) % 2 == 0 && (c1 + c2) % 2 == 0) {
        return (r1 + r2) / 2 * 3 + (c1 + c2) / 2 + 1;
    }
    return 0;
}

bool contains(const std::array<int32_t, 10>& path, int32_t length, int32_t key) {
    for (int32_t i = 0; i < length; i++) {
        if (path.at(static_cast<size_t>(i)) == key) {
            return true;
        }
    }
    return false;
}

int64_t extendByGeometry(std::array<int32_t, 10>& path, int32_t length, int32_t n) {
    if (length == n) {
        return 1;
    }
    int64_t total = 0;
    for (int32_t next = 1; next < 10; next++) {
        if (contains(path, length, next)) {
            continue;
        }
        const int32_t middle = jumpedKey(path.at(static_cast<size_t>(length - 1)), next);
        if (middle != 0 && !contains(path, length, middle)) {
            continue;
        }
        path.at(static_cast<size_t>(length)) = next;
        total += extendByGeometry(path, length + 1, n);
    }
    return total;
}

}  // namespace

/**
 * Depth-first search over the keys. From the current key, move to any unused key; if the straight line to it
 * passes over another key (the SKIP table), that key must already have been used. The keypad's symmetry is
 * exploited: every corner (1, 3, 7, 9) has the same count, every edge key (2, 4, 6, 8) has the same count, so
 * only keys 1, 2 and 5 are searched and the results weighted by 4, 4 and 1.
 *
 * <p>Throws std::invalid_argument (Java: IllegalArgumentException) unless 1 <= n <= 9.
 *
 * <p>Time Complexity: O(9!) at worst, a few hundred thousand nodes
 * <p>Space Complexity: O(n) recursion
 */
int64_t countPatterns(int32_t n) {
    if (n < 1 || n > 9) {
        throw std::invalid_argument("n must be between 1 and 9");
    }
    return 4 * extend(1, 1, 1 << 1, n) + 4 * extend(2, 1, 1 << 2, n) + extend(5, 1, 1 << 5, n);
}

/**
 * Independent oracle: the same count with no lookup table. A move from key a to key b passes over a third key
 * exactly when the keys' grid coordinates have even sums in both directions (and a != b), and the key jumped
 * over is the midpoint of the two.
 */
int64_t countPatternsByGeometry(int32_t n) {
    int64_t total = 0;
    for (int32_t start = 1; start < 10; start++) {
        std::array<int32_t, 10> path{};
        path[0] = start;
        total += extendByGeometry(path, 1, n);
    }
    return total;
}

/** Checks a whole pattern move by move with the SKIP table: keys distinct, no unused key jumped over. */
bool isValidPattern(const std::vector<int32_t>& path) {
    std::array<bool, 10> used{};
    int32_t previous = 0;
    for (const int32_t key : path) {
        const int32_t middle = skipOf(previous, key);
        if (used.at(static_cast<size_t>(key)) || (middle != 0 && !used.at(static_cast<size_t>(middle)))) {
            return false;
        }
        used.at(static_cast<size_t>(key)) = true;
        previous = key;
    }
    return true;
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
    const std::array<int64_t, 9> expected = {9, 56, 320, 1624, 7152, 26016, 72912, 140704, 140704};

    int testNumber = 0;
    for (int32_t n = 1; n <= 9; n++) {
        testNumber++;
        const int64_t count = expected.at(static_cast<size_t>(n - 1));
        const int64_t oracle = countPatternsByGeometry(n);
        const int64_t result = countPatterns(n);
        check(testNumber, result == count && count == oracle,
              std::format("length {} | Expected: {}, Got: {}, geometry oracle: {}", n, count, result, oracle));
    }

    testNumber++;
    int64_t total = 0;
    for (int32_t n = 1; n <= 9; n++) {
        total += countPatterns(n);
    }
    check(testNumber, total == 389497, std::format("all lengths together | Expected: 389497, Got: {}", total));

    testNumber++;
    // The prompt's two examples, checked move by move with the table.
    check(testNumber, isValidPattern({4, 2, 1, 7}) && !isValidPattern({2, 1, 7}),
          "the prompt's 4-2-1-7 is valid and 2-1-7 is not");

    for (const int32_t bad : {0, 10}) {
        testNumber++;
        try {
            countPatterns(bad);
            check(testNumber, false, std::format("n={} | Expected: IllegalArgumentException", bad));
        } catch (const std::invalid_argument&) {
            check(testNumber, true, std::format("n={} raises IllegalArgumentException", bad));
        }
    }

    return failures > 0 ? 1 : 0;
}
