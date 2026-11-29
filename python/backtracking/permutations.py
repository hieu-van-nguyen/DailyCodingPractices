"""
This problem was asked by Microsoft.

Given a number in the form of a list of digits, return all possible
permutations.

For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
[3,1,2],[3,2,1]].
"""


def permutations(digits):
    """
    Backtracking: build each permutation one position at a time, at each
    step choosing an unused digit (tracked by a `used` list rather than
    removing from the input, so the original order is preserved for
    choosing digits in input order) and recursing into the remaining
    positions. Choosing digits in their original left-to-right order at
    every step produces the permutations in lexicographic order for free
    when the input itself is already sorted.

    Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
    Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
    """
    n = len(digits)
    result = []
    current = []
    used = [False] * n

    def backtrack():
        if len(current) == n:
            result.append(current[:])
            return
        for i in range(n):
            if not used[i]:
                used[i] = True
                current.append(digits[i])
                backtrack()
                current.pop()
                used[i] = False

    backtrack()
    return result


# --- Test Suite ---

def run_tests():
    result1 = permutations([1, 2, 3])
    expected1 = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
    print(f"Test 1: {'PASS' if result1 == expected1 else 'FAIL'} | permutations([1,2,3]) | Expected: {expected1}, Got: {result1}")

    result2 = permutations([])
    print(f"Test 2: {'PASS' if result2 == [[]] else 'FAIL'} | permutations([]) | Expected: [[]], Got: {result2}")

    result3 = permutations([7])
    print(f"Test 3: {'PASS' if result3 == [[7]] else 'FAIL'} | permutations([7]) | Expected: [[7]], Got: {result3}")

    result4 = permutations([1, 2])
    print(f"Test 4: {'PASS' if result4 == [[1, 2], [2, 1]] else 'FAIL'} | permutations([1,2]) | Expected: [[1, 2], [2, 1]], Got: {result4}")


if __name__ == "__main__":
    run_tests()
