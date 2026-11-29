"""
This problem was asked by Google.

The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
using a Monte Carlo method.

Hint: The basic equation of a circle is x^2 + y^2 = r^2.

Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
of 1e7-1e8 samples, which is too slow for a quick inline test. The test
below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
sample size, which is enough to confirm the method converges correctly.
"""

import random


def estimate_pi(num_samples, rng=None):
    """
    Throws random (x, y) points into the unit square [-1, 1] x [-1, 1] and
    counts how many land inside the inscribed unit circle. The ratio of
    hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.

    Time Complexity: O(num_samples)
    Space Complexity: O(1)
    """
    rng = rng or random
    inside = 0

    for _ in range(num_samples):
        x = rng.uniform(-1, 1)
        y = rng.uniform(-1, 1)
        if x * x + y * y <= 1:
            inside += 1

    return 4 * inside / num_samples


# --- Test Suite ---

def run_tests():
    rng = random.Random(42)  # seeded for a deterministic, reproducible test
    estimate = estimate_pi(1_000_000, rng=rng)

    tolerance = 0.01
    passed = abs(estimate - 3.14159) < tolerance
    print(
        f"Test 1: {'PASS' if passed else 'FAIL'} | Estimate: {estimate:.4f} "
        f"| Expected: ~3.14159 (+/- {tolerance})"
    )

    # Sanity check: more samples should generally not make the estimate
    # wildly worse (loose regression guard, not a strict convergence proof).
    small_estimate = estimate_pi(1_000, rng=rng)
    reasonable = 2.5 < small_estimate < 3.8
    print(f"Test 2: {'PASS' if reasonable else 'FAIL'} | Small-sample estimate in plausible range: {small_estimate:.4f}")


if __name__ == "__main__":
    run_tests()
