/*
 * This problem was asked by Microsoft.
 *
 * Given a number in the form of a list of digits, return all possible
 * permutations.
 *
 * For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
 * [3,1,2],[3,2,1]].
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

namespace {

template <typename T>
void backtrack(const std::vector<T>& digits, std::vector<T>& current, std::vector<bool>& used,
               std::vector<std::vector<T>>& result) {
    if (current.size() == digits.size()) {
        result.push_back(current);
        return;
    }
    for (size_t i = 0; i < digits.size(); ++i) {
        if (!used[i]) {
            used[i] = true;
            current.push_back(digits[i]);
            backtrack(digits, current, used, result);
            current.pop_back();
            used[i] = false;
        }
    }
}

}  // namespace

/**
 * Backtracking: build each permutation one position at a time, at each step choosing an unused digit (tracked
 * by a `used` array rather than removing from the input, so the original order is preserved for
 * choosing digits in input order) and recursing into the remaining positions. Choosing digits in their
 * original left-to-right order at every step produces the permutations in lexicographic order for free when
 * the input itself is already sorted. An empty input yields a list holding one empty permutation.
 *
 * Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
 * Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
 */
template <typename T>
static std::vector<std::vector<T>> permutations(const std::vector<T>& digits) {
    std::vector<std::vector<T>> result;
    std::vector<T> current;
    std::vector<bool> used(digits.size(), false);
    backtrack(digits, current, used, result);
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [1, 2, 3] (nested: [[1, 2], [3]])
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(list[i]);
    }
    return out + "]";
}

int main() {
    using Perms = std::vector<std::vector<int32_t>>;

    const Perms result1 = permutations(std::vector<int32_t>{1, 2, 3});
    const Perms expected1 = {{1, 2, 3}, {1, 3, 2}, {2, 1, 3}, {2, 3, 1}, {3, 1, 2}, {3, 2, 1}};
    check(1, result1 == expected1,
          std::format("permutations([1,2,3]) | Expected: {}, Got: {}", fmt(expected1), fmt(result1)));

    const Perms result2 = permutations(std::vector<int32_t>{});
    const Perms expected2(1);  // one empty permutation: [[]]
    check(2, result2 == expected2, std::format("permutations([]) | Expected: [[]], Got: {}", fmt(result2)));

    const Perms result3 = permutations(std::vector<int32_t>{7});
    const Perms expected3 = {{7}};
    check(3, result3 == expected3, std::format("permutations([7]) | Expected: [[7]], Got: {}", fmt(result3)));

    const Perms result4 = permutations(std::vector<int32_t>{1, 2});
    const Perms expected4 = {{1, 2}, {2, 1}};
    check(4, result4 == expected4,
          std::format("permutations([1,2]) | Expected: {}, Got: {}", fmt(expected4), fmt(result4)));

    return failures > 0 ? 1 : 0;
}
