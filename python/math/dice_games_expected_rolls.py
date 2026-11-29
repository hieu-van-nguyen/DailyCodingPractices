"""
This problem was asked by Two Sigma.

Alice wants to join her school's Probability Student Club. Membership
dues are computed via one of two simple probabilistic games.

The first game: roll a die repeatedly. Stop rolling once you get a five
followed by a six. Your number of rolls is the amount you pay, in
dollars.

The second game: same, except that the stopping condition is a five
followed by a five.

Which of the two games should Alice elect to play? Does it even matter?
Write a program to simulate the two games and calculate their expected
value.

Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
game 2 (five then five) costs 42. Alice should choose the first game.
Both patterns occur at the same long-run rate (one position in 36), but
"55" can overlap itself (555 contains it twice) so its matches arrive in
clumps and the first one takes longer. Concretely, after rolling a 5, a
miss in game 1 can still be a 5, which keeps the partial match alive; a
miss in game 2 is never a 5, so progress always resets to zero.
"""

import random
from fractions import Fraction


def expected_rolls_formula(pattern, faces=6):
    """
    Closed form for the expected number of rolls until `pattern` first
    appears as a consecutive run: the sum of faces**k over every k for
    which the pattern's first k symbols equal its last k symbols
    (including k = len(pattern) itself). Self-overlap adds terms, which
    is exactly why "55" takes longer than "56".

    Time Complexity: O(len(pattern)^2)
    Space Complexity: O(1)
    """
    n = len(pattern)
    return sum(faces ** k for k in range(1, n + 1) if pattern[:k] == pattern[n - k:])


def expected_rolls_exact(pattern, faces=6):
    """
    Independent exact computation, by solving the linear equations of
    the pattern-matching automaton: state i means "the last i rolls match
    the first i symbols of the pattern". E[i] = 1 + sum over each face of
    (1/faces) * E[next state], with E[len(pattern)] = 0. The system is
    solved with Gaussian elimination in exact fractions.
    """
    pattern = tuple(pattern)
    n = len(pattern)
    symbols = sorted(set(pattern)) + ["<other>"]

    def next_state(state, symbol):
        text = (pattern[:state] + (symbol,)) if symbol != "<other>" else None
        if text is None:
            return 0
        for length in range(min(len(text), n), 0, -1):
            if text[-length:] == pattern[:length]:
                return length
        return 0

    other_faces = faces - len(set(pattern))
    weight = {s: Fraction(1, faces) for s in set(pattern)}
    weight["<other>"] = Fraction(other_faces, faces)

    # Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
    matrix = [[Fraction(0)] * (n + 1) for _ in range(n)]
    for i in range(n):
        matrix[i][i] += 1
        for s in symbols:
            j = next_state(i, s)
            if j < n:
                matrix[i][j] -= weight[s]
        matrix[i][n] = Fraction(1)

    for col in range(n):
        pivot = next(r for r in range(col, n) if matrix[r][col] != 0)
        matrix[col], matrix[pivot] = matrix[pivot], matrix[col]
        scale = matrix[col][col]
        matrix[col] = [value / scale for value in matrix[col]]
        for r in range(n):
            if r != col and matrix[r][col] != 0:
                factor = matrix[r][col]
                matrix[r] = [a - factor * b for a, b in zip(matrix[r], matrix[col])]
    return matrix[0][n]


def simulate_game(pattern, rng, faces=6):
    """Plays one game and returns the number of rolls it took."""
    rolls, recent = 0, []
    while True:
        recent.append(rng.randint(1, faces))
        rolls += 1
        if recent[-len(pattern):] == list(pattern):
            return rolls


def simulate_expected_rolls(pattern, trials, rng):
    return sum(simulate_game(pattern, rng) for _ in range(trials)) / trials


# --- Test Suite ---

def run_tests():
    game1, game2 = (5, 6), (5, 5)

    result1, result2 = expected_rolls_formula(game1), expected_rolls_formula(game2)
    print(f"Test 1: {'PASS' if result1 == 36 else 'FAIL'} | game 1 (five then six), formula | Expected: 36, Got: {result1}")
    print(f"Test 2: {'PASS' if result2 == 42 else 'FAIL'} | game 2 (five then five), formula | Expected: 42, Got: {result2}")

    exact1, exact2 = expected_rolls_exact(game1), expected_rolls_exact(game2)
    ok = exact1 == Fraction(36) and exact2 == Fraction(42)
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | exact automaton solve agrees: 36 and 42 | Got: {exact1}, {exact2}")

    ok = all(expected_rolls_formula(p) == expected_rolls_exact(p)
             for p in [(1,), (1, 2), (1, 1), (1, 2, 1), (3, 3, 3), (1, 2, 3), (2, 1, 2, 1), (4, 4, 5)])
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | formula equals the exact solver on 8 other patterns, incl. overlapping ones")

    print(f"Test 5: {'PASS' if result1 < result2 else 'FAIL'} | game 1 is cheaper, so Alice should pick it")

    # Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
    print(f"Test 6: {'PASS' if expected_rolls_formula((3,)) == 6 else 'FAIL'} | one specific face: 6 rolls")

    # Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
    rng = random.Random(2026)
    sim1 = simulate_expected_rolls(game1, 30000, rng)
    sim2 = simulate_expected_rolls(game2, 30000, rng)
    ok = abs(sim1 - 36) < 1.5 and abs(sim2 - 42) < 1.5 and sim1 < sim2
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | seeded simulation (30000 games each) is near 36 and 42 | Got: {sim1:.2f}, {sim2:.2f}")


if __name__ == "__main__":
    run_tests()
