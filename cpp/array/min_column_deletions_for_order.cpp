/*
 * This problem was asked by Google.
 *
 * You are given an N by M 2D matrix of lowercase letters. Determine the
 * minimum number of columns that can be removed to ensure that each row is
 * ordered from top to bottom lexicographically. That is, the letter at
 * each column is lexicographically later as you go down each row. It does
 * not matter whether each row itself is ordered lexicographically.
 *
 * For example, given the following table:
 *
 * cba
 * daf
 * ghi
 *
 * This is not ordered because of the a in the center. We can remove the
 * second column to make it ordered:
 *
 * ca
 * df
 * gi
 *
 * So your function should return 1, since we only needed to remove 1
 * column.
 *
 * As another example, given the following table:
 *
 * abcdef
 *
 * Your function should return 0, since the rows are already ordered
 * (there's only one row).
 *
 * As another example, given the following table:
 *
 * zyx
 * wvu
 * tsr
 *
 * Your function should return 3, since we would need to remove all the
 * columns to order it.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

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

}  // namespace

/**
 * Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
 * rows is non-decreasing (rows[r].at(col) <= rows[r + 1].at(col)). Any column that violates
 * this at even one row boundary must be removed. (This is a per-column check, not a whole-row lexicographic
 * comparison -- the given examples' first two rows can already compare as sorted strings while an individual
 * column still goes backwards.)
 *
 * The matrix is given as a vector of equal-length strings (one per row). Zero or one row needs no deletions.
 * Rows shorter than the first row cause a std::out_of_range (Java's StringIndexOutOfBoundsException), as the
 * Python version raises an IndexError. Rows are ASCII, compared as unsigned bytes.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
int32_t minColumnDeletions(const std::vector<std::string>& rows) {
    if (rows.size() <= 1) {
        return 0;
    }

    const std::size_t numCols = rows[0].size();
    int32_t removals = 0;

    for (std::size_t col = 0; col < numCols; ++col) {
        for (std::size_t r = 0; r + 1 < rows.size(); ++r) {
            if (static_cast<unsigned char>(rows[r].at(col)) > static_cast<unsigned char>(rows[r + 1].at(col))) {
                ++removals;
                break;
            }
        }
    }

    return removals;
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
    const std::vector<std::vector<std::string>> inputs = {
        {"cba", "daf", "ghi"},
        {"abcdef"},
        {"zyx", "wvu", "tsr"},
        {"ab", "cd", "ef"},   // already fully ordered
        {},
    };
    const std::vector<int32_t> expected = {1, 0, 3, 0, 0};

    for (std::size_t i = 0; i < inputs.size(); ++i) {
        const int32_t result = minColumnDeletions(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("rows={} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    return failures > 0 ? 1 : 0;
}
