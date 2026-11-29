"""
This problem was asked by Microsoft.

You have n fair coins and you flip them all at the same time. Any that
come up tails you set aside.

The ones that come up heads you flip again. How many rounds do you
expect to play before only one coin remains?

Write a function that, given n, returns the number of rounds you'd
expect to play until one coin remains.
"""

import random
from math import exp, lgamma, log


def expected_rounds(n):
    """
    Exact expectation by recursion on the number of coins left.

    Interpretation: play stops as soon as *at most one* coin remains. (A
    round can knock out every remaining coin, e.g. two coins both landing
    tails; the prompt doesn't say what happens then, and "stop when no
    more than one coin is left" is the simplest consistent reading.) So
    E(0) = E(1) = 0.

    For m >= 2 coins, each round leaves k of them with probability
    C(m, k) / 2^m, so
        E(m) = 1 + sum_k  C(m, k) / 2^m * E(k).
    The k = m term is E(m) itself (no coin was removed), so solving for
    E(m) gives
        E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m).
    Binomial weights are computed with log-gamma so large n doesn't
    overflow. The result grows like log2(n), matching the intuition that
    each round roughly halves the coins.

    Time Complexity: O(n^2)
    Space Complexity: O(n)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    expected = [0.0] * (n + 1)
    ln2 = log(2)
    for m in range(2, n + 1):
        log_m_factorial = lgamma(m + 1)
        total = 0.0
        for k in range(1, m):
            weight = exp(log_m_factorial - lgamma(k + 1) - lgamma(m - k + 1) - m * ln2)
            total += weight * expected[k]
        expected[m] = (1 + total) / (1 - 2.0 ** -m)
    return expected[n]


def simulate_rounds(n, rng):
    """Direct simulation, used only as an independent cross-check."""
    rounds = 0
    while n > 1:
        n = sum(1 for _ in range(n) if rng.random() < 0.5)
        rounds += 1
    return rounds


# --- Test Suite ---

def run_tests():
    def close(a, b, tolerance=1e-9):
        return abs(a - b) <= tolerance

    result = expected_rounds(1)
    print(f"Test 1: {'PASS' if result == 0 else 'FAIL'} | one coin needs no rounds | Expected: 0, Got: {result}")

    result = expected_rounds(0)
    print(f"Test 2: {'PASS' if result == 0 else 'FAIL'} | no coins | Expected: 0, Got: {result}")

    # Two coins: play ends unless both land heads (prob 1/4), so the
    # expected number of rounds is 1 / (3/4) = 4/3.
    result = expected_rounds(2)
    print(f"Test 3: {'PASS' if close(result, 4 / 3) else 'FAIL'} | n=2 | Expected: {4 / 3}, Got: {result}")

    # Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
    result = expected_rounds(3)
    print(f"Test 4: {'PASS' if close(result, 12 / 7) else 'FAIL'} | n=3 | Expected: {12 / 7}, Got: {result}")

    try:
        expected_rounds(-1)
        print("Test 5: FAIL | n=-1 | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 5: PASS | n=-1 raises ValueError")

    result = expected_rounds(1024)
    print(f"Test 6: {'PASS' if 9.5 < result < 10.5 else 'FAIL'} | n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: {result}")

    # Cross-check the recursion against an independent Monte Carlo
    # simulation. The generator is seeded, so this is deterministic.
    rng = random.Random(12345)
    trials = 20000
    simulated = sum(simulate_rounds(8, rng) for _ in range(trials)) / trials
    exact = expected_rounds(8)
    print(f"Test 7: {'PASS' if abs(simulated - exact) < 0.05 else 'FAIL'} | n=8 simulation (seeded) vs recursion | Exact: {exact:.4f}, Simulated: {simulated:.4f}")


if __name__ == "__main__":
    run_tests()
