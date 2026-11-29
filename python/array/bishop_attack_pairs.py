"""
This problem was asked by Google.

On our special chessboard, two bishops attack each other if they share
the same diagonal. This includes bishops that have another bishop
located between them, i.e. bishops can attack through pieces.

You are given N bishops, represented as (row, column) tuples on a M by
M chessboard. Write a function to count the number of pairs of bishops
that attack each other. The ordering of the pair doesn't matter: (1, 2)
is considered the same as (2, 1).

For example, given M = 5 and the list of bishops:

(0, 0)
(1, 2)
(2, 2)
(4, 0)

The board would look like this:

[b 0 0 0 0]
[0 0 b 0 0]
[0 0 b 0 0]
[0 0 0 0 0]
[b 0 0 0 0]

You should return 2, since bishops 1 and 3 attack each other, as well as
bishops 3 and 4.
"""

from collections import defaultdict


def count_attacking_pairs(bishops):
    """
    Every square on one diagonal (top-left to bottom-right direction)
    shares the same value of (row - col); every square on the other
    diagonal direction shares the same value of (row + col). Group
    bishops by each of those two keys; any two bishops sharing a group
    attack each other. Within a group of size k, the number of pairs is
    k choose 2 = k * (k - 1) / 2.

    Time Complexity: O(n), where n is the number of bishops
    Space Complexity: O(n), for the diagonal group counts
    """
    diag1_counts = defaultdict(int)   # row - col
    diag2_counts = defaultdict(int)   # row + col

    for row, col in bishops:
        diag1_counts[row - col] += 1
        diag2_counts[row + col] += 1

    def pairs(count):
        return count * (count - 1) // 2

    total = sum(pairs(c) for c in diag1_counts.values())
    total += sum(pairs(c) for c in diag2_counts.values())
    return total


# --- Test Suite ---

def run_tests():
    bishops = [(0, 0), (1, 2), (2, 2), (4, 0)]
    result1 = count_attacking_pairs(bishops)
    print(f"Test 1: {'PASS' if result1 == 2 else 'FAIL'} | Prompt example | Expected: 2, Got: {result1}")

    # No bishops share a diagonal (all row-col and row+col values distinct).
    no_pairs = [(0, 0), (0, 3), (3, 1)]
    result2 = count_attacking_pairs(no_pairs)
    print(f"Test 2: {'PASS' if result2 == 0 else 'FAIL'} | No shared diagonals | Expected: 0, Got: {result2}")

    # All on the same diagonal (row - col constant): C(4, 2) = 6 pairs.
    same_diag = [(0, 0), (1, 1), (2, 2), (3, 3)]
    result3 = count_attacking_pairs(same_diag)
    print(f"Test 3: {'PASS' if result3 == 6 else 'FAIL'} | 4 bishops on one diagonal | Expected: 6, Got: {result3}")

    # Single bishop or empty list -> no pairs possible.
    print(f"Test 4: {'PASS' if count_attacking_pairs([(0, 0)]) == 0 else 'FAIL'} | Single bishop | Expected: 0")
    print(f"Test 5: {'PASS' if count_attacking_pairs([]) == 0 else 'FAIL'} | No bishops | Expected: 0")


if __name__ == "__main__":
    run_tests()
