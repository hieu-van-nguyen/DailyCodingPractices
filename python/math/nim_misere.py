"""
This problem was asked by Google.

The game of Nim is played as follows. Starting with three heaps, each
containing a variable number of items, two players take turns removing one
or more items from a single pile. The player who eventually is forced to
take the last stone loses. For example, if the initial heap sizes are 3, 4,
and 5, a game could be played as shown below:

  A  |  B  |  C
-----------------
  3  |  4  |  5
  3  |  1  |  3
  3  |  1  |  3
  0  |  1  |  3
  0  |  1  |  0
  0  |  0  |  0

In other words, to start, the first player takes three items from pile B.
The second player responds by removing two stones from pile C. The game
continues in this way until player one takes last stone and loses.

Given a list of non-zero starting values [a, b, c], and assuming optimal
play, determine whether the first player has a forced win.
"""

from functools import lru_cache
from itertools import product


def first_player_wins(heaps):
    """
    This is the MISERE form of Nim (taking the last stone loses), whose
    solution is the classic Bouton / Sprague-Grundy result with one
    exception:
      - if some heap has two or more stones, play exactly as in normal
        Nim: the player to move wins iff the XOR of the heap sizes is
        non-zero (move to a position with XOR 0 and, at the end, leave an
        odd number of single-stone heaps);
      - if every heap has at most one stone, the players are forced to
        alternate taking single stones, so the player to move wins iff the
        number of one-stone heaps is EVEN (the opponent is then the one
        left with the last stone).
    An all-empty position counts as a win for the player to move, because
    the previous player just took the last stone and lost. Works for any
    number of heaps, not only three; empty heaps are allowed.

    Time Complexity: O(number of heaps)
    Space Complexity: O(1)
    """
    if any(not isinstance(h, int) or h < 0 for h in heaps):
        raise ValueError("heap sizes must be non-negative integers")
    if all(h <= 1 for h in heaps):
        return sum(heaps) % 2 == 0
    xor = 0
    for h in heaps:
        xor ^= h
    return xor != 0


def first_player_wins_by_search(heaps):
    """Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored)."""
    @lru_cache(maxsize=None)
    def wins(state):
        if sum(state) == 0:
            return True                                    # the opponent just took the last stone
        for i, size in enumerate(state):
            for take in range(1, size + 1):
                after = tuple(sorted(state[:i] + (size - take,) + state[i + 1:]))
                if not wins(after):
                    return True
        return False

    return wins(tuple(sorted(heaps)))


# --- Test Suite ---

def run_tests():
    result = first_player_wins([3, 4, 5])
    print(f"Test 1: {'PASS' if result is True else 'FAIL'} | the prompt's heaps: XOR is 2, so the first player can win | Expected: True, Got: {result}")

    test_cases = [
        ([1], False),               # forced to take the only (last) stone
        ([2], True),                # take one, leaving the opponent the last stone
        ([1, 1], True),             # take one; the opponent must take the last
        ([1, 1, 1], False),
        ([2, 2], False),            # XOR 0
        ([1, 2], True),
        ([1, 1, 2], True),          # XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
        ([3, 3], False),
        ([1, 2, 3], False),
        ([4, 5, 6], True),
        ([7], True),
        ([2, 1, 1], True),
    ]
    test_number = 1
    for heaps, expected in test_cases:
        test_number += 1
        result = first_player_wins(heaps)
        oracle = first_player_wins_by_search(heaps)
        print(f"Test {test_number}: {'PASS' if result is expected and oracle is expected else 'FAIL'} | heaps={heaps} | Expected: {expected}, Got: {result}, search says: {oracle}")

    test_number += 1
    bad = []
    for count in range(1, 5):
        for heaps in product(range(0, 5), repeat=count):
            if first_player_wins(list(heaps)) != first_player_wins_by_search(heaps):
                bad.append(heaps)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: {bad[:3]}")

    test_number += 1
    bad = [heaps for heaps in product(range(0, 3), repeat=7) if first_player_wins(list(heaps)) != first_player_wins_by_search(heaps)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every position of 7 heaps of size 0-2, where the single-stone rule matters most | Bad: {bad[:3]}")

    test_number += 1
    bad = [h for h in ([3, 4, 5], [1, 2, 3], [5, 5, 1], [0, 0, 6]) if first_player_wins(h) != first_player_wins(list(reversed(h)))]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | the order of the heaps does not matter | Bad: {bad}")

    test_number += 1
    errors = []
    for heaps in ([-1, 2], [1.5], ["a"]):
        try:
            first_player_wins(heaps)
            errors.append(heaps)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative, fractional and non-numeric sizes raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
