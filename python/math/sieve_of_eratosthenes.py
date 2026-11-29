"""
This problem was asked by Square.

The Sieve of Eratosthenes is an algorithm used to generate all prime
numbers smaller than N. The method is to take increasingly larger prime
numbers, and mark their multiples as composite.

For example, to find all primes less than 100, we would first mark
[4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
three), and so on. Once we have done this for all primes less than N, the
unmarked numbers that remain will be prime.

Implement this algorithm.

Bonus: Create a generator that produces primes indefinitely (that is,
without taking N as an input)
"""

from itertools import islice


def sieve(n):
    """
    Returns every prime below n, in increasing order. A table marks each
    number as possibly prime; for every prime p with p * p < n, all of
    its multiples from p * p upward are crossed off (smaller multiples
    have a smaller prime factor and were already crossed off). What is
    left unmarked is prime.

    Time Complexity: O(n log log n)
    Space Complexity: O(n)
    """
    if n <= 2:
        return []

    is_prime = bytearray([1]) * n
    is_prime[0] = is_prime[1] = 0
    p = 2
    while p * p < n:
        if is_prime[p]:
            is_prime[p * p::p] = bytes(len(range(p * p, n, p)))
        p += 1
    return [i for i, flag in enumerate(is_prime) if flag]


def primes():
    """
    Bonus: an unbounded generator. Instead of a fixed table, keep a dict
    mapping each upcoming composite number to the primes that will hit it.
    When the counter n is not in the dict it is prime: yield it and
    schedule its square (smaller multiples were scheduled by smaller
    primes). When n is in the dict it is composite: move each recorded
    prime on to its next multiple, n + p.

    Time Complexity: O(log log n) amortised per number
    Space Complexity: O(number of primes below sqrt(n)) in the dict
    """
    upcoming = {}
    n = 2
    while True:
        factors = upcoming.pop(n, None)
        if factors is None:
            yield n
            upcoming[n * n] = [n]
        else:
            for p in factors:
                upcoming.setdefault(n + p, []).append(p)
        n += 1


def is_prime_by_trial_division(n):
    """Independent oracle."""
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True


# --- Test Suite ---

def run_tests():
    below_100 = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
    result = sieve(100)
    print(f"Test 1: {'PASS' if result == below_100 else 'FAIL'} | primes below 100 (25 of them) | Got {len(result)} primes")

    ok = sieve(0) == [] and sieve(1) == [] and sieve(2) == [] and sieve(3) == [2]
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | tiny limits; the bound itself is excluded")

    ok = sieve(11) == [2, 3, 5, 7] and sieve(12) == [2, 3, 5, 7, 11]
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | n is exclusive: sieve(11) leaves out 11")

    result = sieve(1000000)
    print(f"Test 4: {'PASS' if len(result) == 78498 and result[-1] == 999983 else 'FAIL'} | 78498 primes below a million, the last is 999983 | Got: {len(result)}, {result[-1]}")

    bad = [n for n in range(0, 2000) if (n in set(sieve(2000))) != is_prime_by_trial_division(n)]
    print(f"Test 5: {'PASS' if not bad else 'FAIL'} | every n below 2000 agrees with trial division | Bad: {bad[:3]}")

    first_25 = list(islice(primes(), 25))
    print(f"Test 6: {'PASS' if first_25 == below_100 else 'FAIL'} | the generator's first 25 values are the primes below 100")

    ten_thousand = list(islice(primes(), 10000))
    ok = ten_thousand == sieve(104730) and ten_thousand[-1] == 104729
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | the generator's first 10000 primes equal the sieve's; the 10000th is 104729")

    generator = primes()
    taken = [next(generator) for _ in range(5)]
    resumed = [next(generator) for _ in range(5)]
    print(f"Test 8: {'PASS' if taken + resumed == below_100[:10] else 'FAIL'} | the generator resumes where it left off | Got: {taken + resumed}")


if __name__ == "__main__":
    run_tests()
