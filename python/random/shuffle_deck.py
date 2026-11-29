"""
This problem was asked by Facebook.

Given a function that generates perfectly random numbers between 1 and k
(inclusive), where k is an input, write a function that shuffles a deck
of cards represented as an array using only swaps.

It should run in O(N) time.

Hint: Make sure each one of the 52! permutations of the deck is equally
likely.
"""

import random


def rand_k(k):
    """Returns a perfectly random integer in [1, k], inclusive."""
    return random.randint(1, k)


def shuffle(deck, rand_k_fn=rand_k):
    """
    Fisher-Yates shuffle, in place. Walking from the last index down to 1,
    pick a uniformly random index in [0, i] (via rand_k_fn(i + 1), which
    returns 1..i+1) and swap it into position i. Each of the n! orderings
    is reached by exactly one sequence of choices, so every permutation
    is equally likely.

    Time Complexity: O(n)
    Space Complexity: O(1) extra (shuffles in place)
    """
    n = len(deck)
    for i in range(n - 1, 0, -1):
        j = rand_k_fn(i + 1) - 1
        deck[i], deck[j] = deck[j], deck[i]
    return deck


# --- Test Suite ---

def run_tests():
    # Deterministic trace on deck=[1,2,3,4]:
    #   i=3: rand_k_fn(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
    #   i=2: rand_k_fn(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
    #   i=1: rand_k_fn(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
    fixed_sequence = iter([4, 1, 2])
    fake_rand_k = lambda k: next(fixed_sequence)
    deck = [1, 2, 3, 4]
    result = shuffle(deck, fake_rand_k)
    expected = [3, 2, 1, 4]
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | Deterministic sequence | Expected: {expected}, Got: {result}")

    # Live-random path: only assert the hard invariant (it's still a
    # permutation of the original deck) -- never a distribution claim.
    original = list(range(1, 53))
    shuffled = shuffle(list(original))
    is_permutation = sorted(shuffled) == original
    print(f"Test 2: {'PASS' if is_permutation else 'FAIL'} | 52-card shuffle is a permutation of the original deck")

    # Edge cases: empty and single-element decks are no-ops.
    empty_result = shuffle([])
    print(f"Test 3: {'PASS' if empty_result == [] else 'FAIL'} | Empty deck | Expected: [], Got: {empty_result}")

    single_result = shuffle([7])
    print(f"Test 4: {'PASS' if single_result == [7] else 'FAIL'} | Single-card deck | Expected: [7], Got: {single_result}")


if __name__ == "__main__":
    run_tests()
