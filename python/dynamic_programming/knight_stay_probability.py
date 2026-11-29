"""
This problem was asked by Two Sigma.

A knight is placed on a given square on an 8 x 8 chessboard. It is then
moved randomly several times, where each move is a standard knight move. If
the knight jumps off the board at any point, however, it is not allowed to
jump back on.

After k moves, what is the probability that the knight remains on the
board?
"""

from fractions import Fraction

KNIGHT_MOVES = [(-2, -1), (-2, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (2, -1), (2, 1)]


def knight_stay_probability(k, start=(0, 0), size=8):
    """
    Each move picks one of the 8 knight jumps with probability 1/8 (jumps
    that leave the board are still chosen, they just end the knight's time
    on the board for good, since it may not return). So the probability of
    still being on the board after k moves is the probability mass that has
    never left.

    DP over moves: `mass[r][c]` is the probability that after j moves the
    knight is on the board AND standing on (r, c). One more move sends 1/8
    of each square's mass to every jump that lands on the board; the mass
    sent off the board is dropped. The answer is the total mass left after
    k moves. Fractions keep it exact (the answer is always a multiple of
    1/8^k).

    `start` is a (row, column) on the size x size board, and k >= 0
    (ValueError otherwise). With k = 0 the answer is 1.

    Time Complexity: O(k * size^2 * 8)
    Space Complexity: O(size^2)
    """
    row, col = start
    if k < 0:
        raise ValueError("k must not be negative")
    if not (0 <= row < size and 0 <= col < size):
        raise ValueError("the start square must be on the board")

    mass = [[Fraction(0)] * size for _ in range(size)]
    mass[row][col] = Fraction(1)
    for _ in range(k):
        after = [[Fraction(0)] * size for _ in range(size)]
        for r in range(size):
            for c in range(size):
                if mass[r][c]:
                    share = mass[r][c] / 8
                    for dr, dc in KNIGHT_MOVES:
                        if 0 <= r + dr < size and 0 <= c + dc < size:
                            after[r + dr][c + dc] += share
        mass = after
    return sum(sum(line) for line in mass)


def knight_stay_probability_by_paths(k, start=(0, 0), size=8):
    """Independent oracle: count the move sequences (out of 8^k) that never leave the board."""
    def count(r, c, moves_left):
        if moves_left == 0:
            return 1
        return sum(count(r + dr, c + dc, moves_left - 1) for dr, dc in KNIGHT_MOVES
                   if 0 <= r + dr < size and 0 <= c + dc < size)

    return Fraction(count(start[0], start[1], k), 8 ** k)


# --- Test Suite ---

def run_tests():
    print(f"Test 1: {'PASS' if knight_stay_probability(0, (3, 4)) == 1 else 'FAIL'} | with no moves the knight is certainly still on the board")
    print(f"Test 2: {'PASS' if knight_stay_probability(1, (0, 0)) == Fraction(1, 4) else 'FAIL'} | one move from a corner: only 2 of 8 jumps stay on the board")
    print(f"Test 3: {'PASS' if knight_stay_probability(1, (3, 3)) == 1 else 'FAIL'} | one move from a central square: all 8 jumps stay on")
    print(f"Test 4: {'PASS' if knight_stay_probability(1, (0, 3)) == Fraction(1, 2) else 'FAIL'} | one move from the middle of an edge: 4 of 8 stay | Got: {knight_stay_probability(1, (0, 3))}")

    bad = [(k, start) for k in range(0, 6) for start in ((0, 0), (0, 3), (1, 1), (3, 3), (2, 5), (7, 7))
           if knight_stay_probability(k, start) != knight_stay_probability_by_paths(k, start)]
    print(f"Test 5: {'PASS' if not bad else 'FAIL'} | k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: {bad[:3]}")

    values = [knight_stay_probability(k, (0, 0)) for k in range(0, 12)]
    print(f"Test 6: {'PASS' if all(a >= b for a, b in zip(values, values[1:])) and values[-1] < values[1] else 'FAIL'} | the probability never increases as k grows")

    symmetric = {knight_stay_probability(4, s) for s in ((0, 0), (0, 7), (7, 0), (7, 7))}
    mirrored = knight_stay_probability(5, (2, 6)) == knight_stay_probability(5, (5, 1)) == knight_stay_probability(5, (2, 1)) == knight_stay_probability(5, (5, 6))
    print(f"Test 7: {'PASS' if len(symmetric) == 1 and mirrored else 'FAIL'} | the four corners (and mirror-image squares) give identical answers")

    result = knight_stay_probability(7, (4, 4))
    print(f"Test 8: {'PASS' if 8 ** 7 % result.denominator == 0 and 0 < result < 1 else 'FAIL'} | exact result for k = 7: a fraction with denominator dividing 8^7 | Got: {result}")

    print(f"Test 9: {'PASS' if 0 < float(knight_stay_probability(100, (3, 3))) < 1e-6 else 'FAIL'} | after 100 moves the knight has almost surely fallen off ({float(knight_stay_probability(100, (3, 3))):.3e})")

    bad = [(size, k, start) for size in (3, 4, 5) for k in range(0, 5) for start in ((0, 0), (1, 1), (size - 1, 1))
           if knight_stay_probability(k, start, size) != knight_stay_probability_by_paths(k, start, size)]
    ok = not bad and knight_stay_probability(1, (1, 1), 3) == 0 and knight_stay_probability(1, (0, 0), 5) == Fraction(1, 4)
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: {bad[:3]}")

    errors = []
    for args in ((-1, (0, 0)), (1, (8, 0)), (1, (0, -1))):
        try:
            knight_stay_probability(*args)
            errors.append(args)
        except ValueError:
            pass
    print(f"Test 11: {'PASS' if not errors else 'FAIL'} | negative k or an off-board start raises ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
