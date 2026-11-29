"""
This problem was asked by Twitter.

A permutation can be specified by an array P, where P[i] represents the
location of the element at i in the permutation. For example, [2, 1, 0]
represents the permutation where elements at the index 0 and 2 are
swapped.

Given an array and a permutation, apply the permutation to the array. For
example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
return ["c", "b", "a"]
"""


def apply_permutation(items, permutation):
    """
    Reading: permutation[i] is the NEW position of the element currently
    at index i, so result[permutation[i]] = items[i]. (The prompt's
    example [2, 1, 0] is its own inverse, so it cannot distinguish this
    from the opposite reading "result[i] = items[permutation[i]]". They
    differ for cycles: with ["a", "b", "c"] and [1, 2, 0] this reading
    gives ["c", "a", "b"], the other gives ["b", "c", "a"]. The wording
    "location of the element at i" supports the reading used here.)

    Returns a new list. Raises ValueError if the lengths differ or the
    permutation is not a rearrangement of 0..n-1.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    n = len(items)
    if len(permutation) != n or sorted(permutation) != list(range(n)):
        raise ValueError("permutation must contain each index 0..n-1 exactly once")

    result = [None] * n
    for i, destination in enumerate(permutation):
        result[destination] = items[i]
    return result


def invert_permutation(permutation):
    """The permutation that undoes `permutation`: inverse[permutation[i]] = i."""
    inverse = [0] * len(permutation)
    for i, destination in enumerate(permutation):
        inverse[destination] = i
    return inverse


# --- Test Suite ---

def run_tests():
    result = apply_permutation(["a", "b", "c"], [2, 1, 0])
    print(f"Test 1: {'PASS' if result == ['c', 'b', 'a'] else 'FAIL'} | prompt example | Expected: ['c', 'b', 'a'], Got: {result}")

    result = apply_permutation(["a", "b", "c"], [1, 2, 0])
    print(f"Test 2: {'PASS' if result == ['c', 'a', 'b'] else 'FAIL'} | a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: ['c', 'a', 'b'], Got: {result}")

    print(f"Test 3: {'PASS' if apply_permutation([], []) == [] else 'FAIL'} | empty")
    print(f"Test 4: {'PASS' if apply_permutation([5, 6, 7], [0, 1, 2]) == [5, 6, 7] else 'FAIL'} | identity permutation")

    items = ["w", "x", "y", "z"]
    permutation = [3, 0, 2, 1]
    ok = apply_permutation(apply_permutation(items, permutation), invert_permutation(permutation)) == items
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | the inverse permutation restores the original")

    source = ["a", "b", "c"]
    apply_permutation(source, [2, 1, 0])
    print(f"Test 6: {'PASS' if source == ['a', 'b', 'c'] else 'FAIL'} | input is not modified")

    for number, items, bad in ((7, [1, 2, 3], [0, 0, 1]), (8, [1, 2, 3], [0, 1]), (9, [1, 2], [1, 2])):
        try:
            apply_permutation(items, bad)
            print(f"Test {number}: FAIL | invalid permutation {bad} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | invalid permutation {bad} raises ValueError")

    import random
    rng = random.Random(32)
    bad_cases = []
    for _ in range(200):
        n = rng.randint(0, 9)
        items = [rng.randint(0, 99) for _ in range(n)]
        permutation = rng.sample(range(n), n)
        result = apply_permutation(items, permutation)
        # Each element must sit exactly where the permutation says it goes.
        if any(result[permutation[i]] != items[i] for i in range(n)):
            bad_cases.append((items, permutation))
    print(f"Test 10: {'PASS' if not bad_cases else 'FAIL'} | 200 seeded random permutations place every element where P says | Bad: {bad_cases[:1]}")


if __name__ == "__main__":
    run_tests()
