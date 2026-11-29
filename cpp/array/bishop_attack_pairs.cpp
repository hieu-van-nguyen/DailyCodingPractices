/*
 * This problem was asked by Google.
 *
 * On our special chessboard, two bishops attack each other if they share
 * the same diagonal. This includes bishops that have another bishop
 * located between them, i.e. bishops can attack through pieces.
 *
 * You are given N bishops, represented as (row, column) tuples on a M by
 * M chessboard. Write a function to count the number of pairs of bishops
 * that attack each other. The ordering of the pair doesn't matter: (1, 2)
 * is considered the same as (2, 1).
 *
 * For example, given M = 5 and the list of bishops:
 *
 * (0, 0)
 * (1, 2)
 * (2, 2)
 * (4, 0)
 *
 * The board would look like this:
 *
 * [b 0 0 0 0]
 * [0 0 b 0 0]
 * [0 0 b 0 0]
 * [0 0 0 0 0]
 * [b 0 0 0 0]
 *
 * You should return 2, since bishops 1 and 3 attack each other, as well as
 * bishops 3 and 4.
 */

#include <cstdint>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

static int64_t pairs(int64_t count) {
    return count * (count - 1) / 2;
}

/**
 * Counts the pairs of bishops that share a diagonal. Each bishop is a {row, col} array.
 *
 * <p>Every square on one diagonal (top-left to bottom-right direction) shares the same value of
 * (row - col); every square on the other diagonal direction shares the same value of (row + col).
 * Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
 * group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
 *
 * <p>Time Complexity: O(n), where n is the number of bishops
 * <p>Space Complexity: O(n), for the diagonal group counts
 */
int64_t countAttackingPairs(const std::vector<std::vector<int32_t>>& bishops) {
    std::unordered_map<int32_t, int32_t> diag1Counts;   // row - col
    std::unordered_map<int32_t, int32_t> diag2Counts;   // row + col

    for (const auto& bishop : bishops) {
        diag1Counts[bishop[0] - bishop[1]] += 1;
        diag2Counts[bishop[0] + bishop[1]] += 1;
    }

    int64_t total = 0;
    for (const auto& entry : diag1Counts) {
        total += pairs(entry.second);
    }
    for (const auto& entry : diag2Counts) {
        total += pairs(entry.second);
    }
    return total;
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
    const std::vector<std::vector<int32_t>> bishops{{0, 0}, {1, 2}, {2, 2}, {4, 0}};
    const int64_t result1 = countAttackingPairs(bishops);
    check(1, result1 == 2, "Prompt example | Expected: 2, Got: " + std::to_string(result1));

    const std::vector<std::vector<int32_t>> noPairs{{0, 0}, {0, 3}, {3, 1}};
    const int64_t result2 = countAttackingPairs(noPairs);
    check(2, result2 == 0, "No shared diagonals | Expected: 0, Got: " + std::to_string(result2));

    const std::vector<std::vector<int32_t>> sameDiag{{0, 0}, {1, 1}, {2, 2}, {3, 3}};
    const int64_t result3 = countAttackingPairs(sameDiag);
    check(3, result3 == 6, "4 bishops on one diagonal | Expected: 6, Got: " + std::to_string(result3));

    check(4, countAttackingPairs({{0, 0}}) == 0, "Single bishop | Expected: 0");
    check(5, countAttackingPairs({}) == 0, "No bishops | Expected: 0");

    return failures > 0 ? 1 : 0;
}
