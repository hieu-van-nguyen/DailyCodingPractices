"""
This problem was asked by IBM.

Given a string with repeated characters, rearrange the string so that no
two adjacent characters are the same. If this is not possible, return
None.

For example, given "aaabbc", you could return "ababac". Given "aaab",
return None
"""

import heapq
from collections import Counter


def rearrange_no_adjacent(s):
    """
    Greedy with a max-heap of (remaining count, character). Each step takes
    the most frequent character that is not the one just placed: pop the
    top, append it, and hold it OUT of the heap for one step so it cannot
    be chosen twice in a row; the character held from the previous step
    goes back in. Always spending the most frequent letter first keeps the
    remaining counts as even as possible, so a valid arrangement is found
    exactly when one exists. If the heap is empty while a held character
    still has copies left, only that character remains and it would have
    to sit next to itself, so the answer is None.

    Ties between equal counts are broken alphabetically, which gives the
    prompt's "ababac" for "aaabbc".

    Time Complexity: O(n log k) for k distinct characters
    Space Complexity: O(k)
    """
    heap = [(-count, char) for char, count in Counter(s).items()]
    heapq.heapify(heap)

    result = []
    held = None                                  # (negative count, char) skipped this step
    while heap or held:
        if not heap:
            return None                          # only the held character is left
        count, char = heapq.heappop(heap)
        result.append(char)
        if held:
            heapq.heappush(heap, held)
        held = (count + 1, char) if count + 1 < 0 else None
    return "".join(result)


def can_rearrange(s):
    """Independent feasibility rule: the most common character may fill at most every other slot."""
    return not s or max(Counter(s).values()) <= (len(s) + 1) // 2


# --- Test Suite ---

def run_tests():
    from itertools import permutations

    def valid(original, result):
        return (sorted(result) == sorted(original)
                and all(a != b for a, b in zip(result, result[1:])))

    result = rearrange_no_adjacent("aaabbc")
    print(f"Test 1: {'PASS' if result == 'ababac' else 'FAIL'} | prompt example | Expected: ababac, Got: {result}")

    result = rearrange_no_adjacent("aaab")
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | prompt example, impossible | Expected: None, Got: {result}")

    print(f"Test 3: {'PASS' if rearrange_no_adjacent('') == '' else 'FAIL'} | empty string")
    print(f"Test 4: {'PASS' if rearrange_no_adjacent('a') == 'a' else 'FAIL'} | single character")
    print(f"Test 5: {'PASS' if rearrange_no_adjacent('aa') is None else 'FAIL'} | two equal characters | Expected: None")

    result = rearrange_no_adjacent("aab")
    print(f"Test 6: {'PASS' if result == 'aba' else 'FAIL'} | the tightest possible fit | Expected: aba, Got: {result}")

    result = rearrange_no_adjacent("abcabc")
    print(f"Test 7: {'PASS' if valid('abcabc', result) else 'FAIL'} | already balanced | Got: {result}")

    bad = []
    for length in range(0, 8):
        for letters in ("ab", "abc"):
            import itertools
            for combo in itertools.product(letters, repeat=length):
                s = "".join(combo)
                result = rearrange_no_adjacent(s)
                exists = any(all(a != b for a, b in zip(p, p[1:])) for p in set(permutations(s)))
                if exists != (result is not None) or (result is not None and not valid(s, result)):
                    bad.append(s)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over permutations | Bad: {bad[:3]}")

    import random
    rng = random.Random(51)
    bad = []
    for _ in range(500):
        s = "".join(rng.choice("abcde") for _ in range(rng.randint(0, 30)))
        result = rearrange_no_adjacent(s)
        if (result is not None) != can_rearrange(s) or (result is not None and not valid(s, result)):
            bad.append(s)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 500 seeded random strings agree with the max-count <= ceil(n/2) rule | Bad: {bad[:3]}")


if __name__ == "__main__":
    run_tests()
