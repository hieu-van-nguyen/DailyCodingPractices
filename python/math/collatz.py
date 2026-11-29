"""
This problem was asked by Apple.

A Collatz sequence in mathematics can be defined as follows. Starting
with any positive integer:

if n is even, the next number in the sequence is n / 2
if n is odd, the next number in the sequence is 3n + 1
It is conjectured that every such sequence eventually reaches the number
1. Test this conjecture.

Bonus: What input n <= 1000000 gives the longest sequence?
"""


def collatz_sequence(n):
    """The full sequence from n down to 1 (n and 1 included)."""
    if n < 1:
        raise ValueError("n must be a positive integer")
    sequence = [n]
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        sequence.append(n)
    return sequence


def collatz_lengths(limit):
    """
    Number of terms (n and 1 included, so steps + 1) of the Collatz
    sequence of every n in 1..limit, as a list indexed by n.

    Memoisation: a sequence started at n needs no further work once it
    drops below n, because the length for that smaller value is already
    stored. Only the part above n is walked, then the stored length is
    added; the walk is recorded and unwound so every visited value
    below the limit is cached too.

    Time Complexity: O(limit * small constant)
    Space Complexity: O(limit)
    """
    lengths = [0] * (limit + 1)
    if limit >= 1:
        lengths[1] = 1
    for start in range(2, limit + 1):
        path, n = [], start
        while n > limit or lengths[n] == 0:
            path.append(n)
            n = n // 2 if n % 2 == 0 else 3 * n + 1
        known = lengths[n]
        for offset, value in enumerate(reversed(path), 1):
            if value <= limit:
                lengths[value] = known + offset
    return lengths


def longest_collatz_start(limit):
    """(start, terms) with the most terms among 1..limit; the smallest start wins a tie."""
    lengths = collatz_lengths(limit)
    best = max(range(1, limit + 1), key=lambda n: (lengths[n], -n))
    return best, lengths[best]


def test_conjecture(limit):
    """
    Checks that every n in 1..limit reaches 1. A sequence that reached 1
    ended, so a finished memoised table is the proof; a hypothetical
    infinite loop would simply never return. Returns True when done. This
    can only ever confirm the conjecture for a finite range, never prove it.
    """
    lengths = collatz_lengths(limit)
    return all(lengths[n] > 0 for n in range(1, limit + 1))


# --- Test Suite ---

def run_tests():
    result = collatz_sequence(6)
    print(f"Test 1: {'PASS' if result == [6, 3, 10, 5, 16, 8, 4, 2, 1] else 'FAIL'} | sequence of 6 | Got: {result}")
    print(f"Test 2: {'PASS' if collatz_sequence(1) == [1] else 'FAIL'} | sequence of 1 is just [1]")

    result = len(collatz_sequence(27))
    print(f"Test 3: {'PASS' if result == 112 else 'FAIL'} | 27 takes 111 steps, 112 terms | Expected: 112, Got: {result}")

    lengths = collatz_lengths(100000)
    bad = [n for n in range(1, 100001, 7) if lengths[n] != len(collatz_sequence(n))]
    print(f"Test 4: {'PASS' if not bad else 'FAIL'} | memoised lengths match direct walks for every 7th n up to 100000 | Bad: {bad[:3]}")

    print(f"Test 5: {'PASS' if test_conjecture(100000) else 'FAIL'} | every n up to 100000 reaches 1")

    small = longest_collatz_start(30)
    expected = max(((n, len(collatz_sequence(n))) for n in range(1, 31)), key=lambda t: (t[1], -t[0]))
    print(f"Test 6: {'PASS' if small == expected == (27, 112) else 'FAIL'} | longest start up to 30 is 27 | Got: {small}")

    start, terms = longest_collatz_start(1000000)
    direct = len(collatz_sequence(start))
    print(f"Test 7: {'PASS' if terms == direct else 'FAIL'} | bonus, n <= 1,000,000: start {start} has {terms} terms ({terms - 1} steps), confirmed by a direct walk | Got: {direct}")

    # No other start in a sample beats it; the memo table covers all of them in test 7.
    lengths = collatz_lengths(1000000)
    ok = max(lengths) == terms and all(lengths[n] > 0 for n in range(1, 1000001))
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | no start up to 1,000,000 is longer and all reach 1")

    try:
        collatz_sequence(0)
        print("Test 9: FAIL | zero | Expected: ValueError")
    except ValueError:
        print("Test 9: PASS | zero raises ValueError (it would loop forever)")


if __name__ == "__main__":
    run_tests()
