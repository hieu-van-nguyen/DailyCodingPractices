/*
 * This problem was asked by Microsoft.
 *
 * Given a 2D matrix of characters and a target word, write a function that
 * returns whether the word can be found in the matrix by going
 * left-to-right, or up-to-down.
 *
 * For example, given the following matrix:
 *
 * [['F', 'A', 'C', 'I'],
 *  ['O', 'B', 'Q', 'P'],
 *  ['A', 'N', 'O', 'B'],
 *  ['M', 'A', 'S', 'S']]
 *
 * and the target word 'FOAM', you should return true, since it's the
 * leftmost column. Similarly, given the target word 'MASS', you should
 * return true, since it's the last row.
 */

#include <cstddef>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
 * reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
 * question becomes a plain substring check against each one.
 *
 * <p>Returns false for a matrix with no rows or empty rows. All rows are assumed to have the same
 * length as the first row (a shorter row would raise std::out_of_range, Java's
 * ArrayIndexOutOfBoundsException).
 *
 * <p>Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
 * string length
 * <p>Space Complexity: O(rows * cols), for the row/column strings
 */
bool wordSearch(const std::vector<std::vector<char>>& matrix, const std::string& word) {
    if (matrix.empty() || matrix[0].empty()) {
        return false;
    }

    const size_t rows = matrix.size();
    const size_t cols = matrix[0].size();

    for (const std::vector<char>& row : matrix) {
        if (std::string(row.begin(), row.end()).contains(word)) {
            return true;
        }
    }

    for (size_t c = 0; c < cols; c++) {
        std::string column;
        column.reserve(rows);
        for (size_t r = 0; r < rows; r++) {
            column.push_back(matrix[r].at(c));
        }
        if (column.contains(word)) {
            return true;
        }
    }

    return false;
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
    const std::vector<std::vector<char>> matrix = {
        {'F', 'A', 'C', 'I'},
        {'O', 'B', 'Q', 'P'},
        {'A', 'N', 'O', 'B'},
        {'M', 'A', 'S', 'S'},
    };

    const std::vector<std::string> words = {
        "FOAM",  // leftmost column, top-to-bottom
        "MASS",  // last row, left-to-right
        "ACIP",  // not a contiguous straight run
        "MAOF",  // 'FOAM' spelled backwards -- must NOT match (no reverse)
        "BQ",    // contiguous substring within row 1
        "XYZ",   // not present at all
    };
    const std::vector<bool> expecteds = {true, true, false, false, true, false};

    for (size_t i = 0; i < words.size(); i++) {
        const bool result = wordSearch(matrix, words[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("word='{}' | Expected: {}, Got: {}", words[i], expecteds[i], result));
    }

    return failures > 0 ? 1 : 0;
}
