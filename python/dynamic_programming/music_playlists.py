"""
This problem was asked by Apple.

You are going on a road trip, and would like to create a suitable music
playlist.

The trip will require N songs, though you only have M songs downloaded,
where M < N. A valid playlist should select each song at least once, and
guarantee a buffer of B songs between repeats.

Given N, M, and B, determine the number of valid playlists.
"""


def count_playlists(n, m, b):
    """
    Counts ordered playlists of N slots over M distinct songs such that
    every song is used at least once and two plays of the same song always
    have at least B other songs between them (so equal songs are at least
    B + 1 positions apart).

    DP over the slots, tracking j, the number of DISTINCT songs used so far.
    Let ways[j] count playlists of the slots filled so far that have used
    exactly j distinct songs. The next slot is either
      - a song not used yet: M - j choices (from a state with j used, to
        j + 1 used); or
      - a repeat: the song must not be among the last B played. Those last
        B plays are B distinct songs whenever j > B (anything closer would
        already have broken the buffer), so there are j - B eligible songs
        (none if j <= B).
    After N slots the answer is ways[M]: all M songs used. The counts are
    exact big integers (no modulus).

    If N < M, a playlist cannot use every song, so there are 0. Negative
    arguments raise ValueError.

    Time Complexity: O(N * M)
    Space Complexity: O(M)
    """
    if n < 0 or m < 0 or b < 0:
        raise ValueError("N, M and B must not be negative")
    ways = [1] + [0] * m
    for _ in range(n):
        new = [0] * (m + 1)
        for used in range(0, m + 1):
            if ways[used] == 0:
                continue
            if used < m:
                new[used + 1] += ways[used] * (m - used)
            if used > b:
                new[used] += ways[used] * (used - b)
        ways = new
    return ways[m]


def count_playlists_by_enumeration(n, m, b):
    """Independent oracle: build every sequence of N songs out of M and test the two rules directly."""
    from itertools import product
    count = 0
    for playlist in product(range(m), repeat=n):
        if len(set(playlist)) != m:
            continue
        last_seen = {}
        valid = True
        for position, song in enumerate(playlist):
            if song in last_seen and position - last_seen[song] <= b:
                valid = False
                break
            last_seen[song] = position
        count += valid
    return count


# --- Test Suite ---

def run_tests():
    test_cases = [
        ((3, 3, 1), 6),                 # no repeats possible: every ordering of the three songs
        ((3, 2, 0), 6),                 # with no buffer, any sequence that uses both songs
        ((3, 2, 1), 2),                 # a repeat needs one song between: ABA and BAB
        ((2, 3, 1), 0),                 # fewer slots than songs: cannot use them all
        ((0, 0, 0), 1),                 # nothing to play, nothing to choose
        ((4, 2, 1), 2),                 # ABAB, BABA
        ((4, 2, 2), 0),                 # a buffer of 2 cannot be kept with only 2 songs
        ((5, 3, 1), 42),
        ((1, 1, 5), 1),
    ]
    test_number = 0
    for (n, m, b), expected in test_cases:
        test_number += 1
        result = count_playlists(n, m, b)
        oracle = count_playlists_by_enumeration(n, m, b)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | N={n}, M={m}, B={b} | Expected: {expected}, Got: {result}, enumeration: {oracle}")

    test_number += 1
    bad = [(n, m, b) for m in range(0, 5) for n in range(0, 8) for b in range(0, 4)
           if m ** n <= 20_000 and count_playlists(n, m, b) != count_playlists_by_enumeration(n, m, b)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: {bad[:3]}")

    test_number += 1
    from math import factorial
    ok = all(count_playlists(m, m, b) == factorial(m) for m in range(0, 12) for b in range(0, 14))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | with N = M (each song exactly once) the answer is M! whatever the buffer")

    test_number += 1
    value = count_playlists(200, 100, 20)
    print(f"Test {test_number}: {'PASS' if value > 10 ** 300 and count_playlists(200, 100, 20) == value else 'FAIL'} | N = 200, M = 100, B = 20 is an exact {len(str(value))}-digit integer")

    test_number += 1
    errors = []
    for args in ((-1, 2, 1), (3, -2, 1), (3, 2, -1)):
        try:
            count_playlists(*args)
            errors.append(args)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative arguments raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
