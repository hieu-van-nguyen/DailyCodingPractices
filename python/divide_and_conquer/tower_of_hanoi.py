"""
The Tower of Hanoi is a puzzle game with three rods and n disks, each a
different size.

All the disks start off on the first rod in a stack. They are ordered by
size, with the largest disk on the bottom and the smallest one at the
top.

The goal of this puzzle is to move all the disks from the first rod to
the last rod while following these rules:

- You can only move one disk at a time.
- A move consists of taking the uppermost disk from one of the stacks
  and placing it on top of another stack.
- You cannot place a larger disk on top of a smaller disk.

Write a function that prints out all the steps necessary to complete the
Tower of Hanoi. You should assume that the rods are numbered, with the
first rod being 1, the second (auxiliary) rod being 2, and the last
(goal) rod being 3.

For example, with n = 3, we can do this in 7 moves:

Move 1 to 3
Move 1 to 2
Move 3 to 2
Move 1 to 3
Move 2 to 1
Move 2 to 3
Move 1 to 3
"""

import io
from contextlib import redirect_stdout


def hanoi_moves(n, source=1, auxiliary=2, target=3):
    """
    Divide and conquer: to move n disks from source to target, first move
    the top n - 1 disks out of the way onto the auxiliary rod, move the
    largest disk straight to the target, then move the n - 1 disks from
    the auxiliary rod onto the target. Each level makes two recursive
    calls, so the total is 2^n - 1 moves, which is the proven minimum.

    Returns the moves as (from_rod, to_rod) tuples.

    Time Complexity: O(2^n)
    Space Complexity: O(n) recursion depth (plus the output)
    """
    if n < 0:
        raise ValueError("n must be non-negative")
    if n == 0:
        return []
    return (hanoi_moves(n - 1, source, target, auxiliary)
            + [(source, target)]
            + hanoi_moves(n - 1, auxiliary, source, target))


def print_hanoi(n):
    for source, target in hanoi_moves(n):
        print(f"Move {source} to {target}")


def _is_valid_solution(n, moves):
    """Independent check: replay the moves on real stacks and verify every rule."""
    rods = {1: list(range(n, 0, -1)), 2: [], 3: []}
    for source, target in moves:
        if not rods[source]:
            return False
        disk = rods[source][-1]
        if rods[target] and rods[target][-1] < disk:
            return False
        rods[target].append(rods[source].pop())
    return rods[1] == [] and rods[2] == [] and rods[3] == list(range(n, 0, -1))


# --- Test Suite ---

def run_tests():
    expected3 = [(1, 3), (1, 2), (3, 2), (1, 3), (2, 1), (2, 3), (1, 3)]
    result = hanoi_moves(3)
    print(f"Test 1: {'PASS' if result == expected3 else 'FAIL'} | n=3 matches the prompt | Expected: {expected3}, Got: {result}")

    result = hanoi_moves(1)
    print(f"Test 2: {'PASS' if result == [(1, 3)] else 'FAIL'} | n=1 | Expected: [(1, 3)], Got: {result}")

    result = hanoi_moves(0)
    print(f"Test 3: {'PASS' if result == [] else 'FAIL'} | n=0 | Expected: [], Got: {result}")

    count = len(hanoi_moves(10))
    print(f"Test 4: {'PASS' if count == 1023 else 'FAIL'} | n=10 needs 2^10 - 1 moves | Expected: 1023, Got: {count}")

    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_hanoi(3)
    expected_text = "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n"
    print(f"Test 5: {'PASS' if buffer.getvalue() == expected_text else 'FAIL'} | printed output matches the prompt | Got: {buffer.getvalue()!r}")

    valid = _is_valid_solution(5, hanoi_moves(5))
    print(f"Test 6: {'PASS' if valid else 'FAIL'} | n=5 replayed on real stacks follows every rule and ends on rod 3")

    counts_ok = all(len(hanoi_moves(i)) == 2 ** i - 1 for i in range(1, 9))
    print(f"Test 7: {'PASS' if counts_ok else 'FAIL'} | move count is 2^n - 1 for n = 1..8")

    try:
        hanoi_moves(-1)
        print("Test 8: FAIL | n=-1 | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 8: PASS | n=-1 raises ValueError")


if __name__ == "__main__":
    run_tests()
