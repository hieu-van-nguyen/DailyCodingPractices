"""
This problem was asked by Google.

Given a string, split it into as few strings as possible such that each
string is a palindrome.

For example, given the input string racecarannakayak, return
["racecar", "anna", "kayak"].

Given the input string abc, return ["a", "b", "c"]
"""


def min_palindrome_partition(s):
    """
    Two-stage DP.
    1. is_pal[j][i] says whether s[j:i] is a palindrome, filled from the
       inside out: s[j:i] is one when its end characters match and its
       interior s[j+1:i-1] is one (or has length <= 1).
    2. best[i] = fewest pieces for the prefix s[:i], taken over every
       split point j with s[j:i] a palindrome: best[i] = best[j] + 1.
       `previous[i]` remembers the chosen j so the pieces can be rebuilt
       by walking back from the end.

    Ties are broken toward the earliest split point j (a longer last
    piece), so the result is deterministic; the number of pieces is
    always minimal. An empty string gives [].

    Time Complexity: O(n^2)
    Space Complexity: O(n^2) for the palindrome table
    """
    n = len(s)
    if n == 0:
        return []

    is_pal = [[False] * (n + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        is_pal[i][i] = True                       # empty slice
    for length in range(1, n + 1):
        for j in range(0, n - length + 1):
            i = j + length
            if length == 1:
                is_pal[j][i] = True
            else:
                is_pal[j][i] = s[j] == s[i - 1] and is_pal[j + 1][i - 1]

    best = [0] + [n + 1] * n                      # n + 1 = "not reached yet" (n pieces is a real answer for e.g. 'abc')
    previous = [0] * (n + 1)
    for i in range(1, n + 1):
        for j in range(i):
            if is_pal[j][i] and best[j] + 1 < best[i]:
                best[i] = best[j] + 1
                previous[i] = j

    pieces, i = [], n
    while i > 0:
        pieces.append(s[previous[i]:i])
        i = previous[i]
    return pieces[::-1]


def min_pieces_brute_force(s):
    """Independent oracle: exhaustively try every first palindrome piece."""
    if not s:
        return 0
    return min(1 + min_pieces_brute_force(s[k:])
               for k in range(1, len(s) + 1) if s[:k] == s[:k][::-1])


# --- Test Suite ---

def run_tests():
    def valid(s, pieces):
        return "".join(pieces) == s and all(p and p == p[::-1] for p in pieces)

    result = min_palindrome_partition("racecarannakayak")
    print(f"Test 1: {'PASS' if result == ['racecar', 'anna', 'kayak'] else 'FAIL'} | prompt example | Expected: ['racecar', 'anna', 'kayak'], Got: {result}")

    result = min_palindrome_partition("abc")
    print(f"Test 2: {'PASS' if result == ['a', 'b', 'c'] else 'FAIL'} | no palindromes longer than 1 | Expected: ['a', 'b', 'c'], Got: {result}")

    print(f"Test 3: {'PASS' if min_palindrome_partition('') == [] else 'FAIL'} | empty string")
    print(f"Test 4: {'PASS' if min_palindrome_partition('a') == ['a'] else 'FAIL'} | single character")

    result = min_palindrome_partition("level")
    print(f"Test 5: {'PASS' if result == ['level'] else 'FAIL'} | whole string is a palindrome | Got: {result}")

    result = min_palindrome_partition("aab")
    print(f"Test 6: {'PASS' if result == ['aa', 'b'] else 'FAIL'} | Expected: ['aa', 'b'], Got: {result}")

    # Greedy-longest-prefix is wrong here: "aabaa" is whole, but "abaabaa"... use
    # a case where taking the longest first palindrome is suboptimal.
    s = "abacdc"                       # "aba" + "cdc" = 2; greedy also 2, so check count only
    result = min_palindrome_partition(s)
    print(f"Test 7: {'PASS' if valid(s, result) and len(result) == 2 else 'FAIL'} | two palindromes | Got: {result}")

    s = "abbaabc"                      # longest first piece "abba", then "a", "b", "c" = 4; optimal "a" + "bb"... verified by oracle below
    result = min_palindrome_partition(s)
    ok = valid(s, result) and len(result) == min_pieces_brute_force(s)
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | {s!r} is minimal and valid | Got: {result}")

    import random
    rng = random.Random(8)
    bad = []
    for _ in range(500):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 11)))
        pieces = min_palindrome_partition(s)
        if not valid(s, pieces) or len(pieces) != min_pieces_brute_force(s):
            bad.append((s, pieces))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 500 seeded random strings: valid pieces and minimal count match the oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
