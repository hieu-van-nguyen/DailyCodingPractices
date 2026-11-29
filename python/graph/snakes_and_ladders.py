"""
This problem was asked by Flipkart.

Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
is get from square 1 to square 100. On each turn players will roll a
six-sided die and move forward a number of spaces equal to the result. If
they land on a square that represents a snake or ladder, they will be
transported ahead or behind, respectively, to a new square.

Find the smallest number of turns it takes to play snakes and ladders.

For convenience, here are the squares representing snakes and ladders,
and their outcomes:

snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}

Notes on the prompt: "ahead or behind, respectively" is the wrong way
round for its own tables (ladders go ahead, snakes go behind); the two
tables are simply merged here. Two rules are not stated and are options:
  - ladder_at_start: a player begins ON square 1, which has a ladder.
    By default that ladder does not apply (a ladder is taken by landing on
    its square after a roll), giving 7 turns. With ladder_at_start=True
    the player is lifted to 38 before the first roll, giving 6.
  - exact_finish: with True (default) a roll that would pass square 100 is
    not allowed; with False it simply finishes the game. On this board
    both rules give the same answer.
"""

from collections import deque

SNAKES = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
LADDERS = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}


def min_turns(snakes=SNAKES, ladders=LADDERS, size=100, ladder_at_start=False, exact_finish=True):
    """
    Breadth-first search over squares: every roll of 1..6 from a square is
    one edge, so the first time the final square is reached is by the
    fewest turns. A square hit by a roll is replaced by its snake or
    ladder destination (jumps are not chained: a destination is final,
    which cannot matter here because no destination is itself a jump).

    Returns (turns, rolls): the minimum number of turns and one list of
    die values that achieves it. Returns (None, None) if the end is
    unreachable (for example, a snake guarding every approach).

    Time Complexity: O(size * 6)
    Space Complexity: O(size)
    """
    jumps = {**snakes, **ladders}
    start = jumps.get(1, 1) if ladder_at_start else 1

    came_from = {start: None}
    queue = deque([start])
    while queue:
        square = queue.popleft()
        if square == size:
            rolls = []
            while came_from[square] is not None:
                square, roll = came_from[square]
                rolls.append(roll)
            rolls.reverse()
            return len(rolls), rolls
        for roll in range(1, 7):
            target = square + roll
            if target > size:
                if exact_finish:
                    continue
                target = size
            target = jumps.get(target, target)
            if target not in came_from:
                came_from[target] = (square, roll)
                queue.append(target)
    return None, None


def replay(rolls, snakes=SNAKES, ladders=LADDERS, size=100, ladder_at_start=False, exact_finish=True):
    """Independent check: play a list of rolls from the start and return the square reached."""
    jumps = {**snakes, **ladders}
    square = jumps.get(1, 1) if ladder_at_start else 1
    for roll in rolls:
        target = square + roll
        if target > size:
            if exact_finish:
                raise ValueError("overshoot")
            target = size
        square = jumps.get(target, target)
    return square


def min_turns_by_relaxation(snakes=SNAKES, ladders=LADDERS, size=100, ladder_at_start=False, exact_finish=True):
    """
    Independent oracle: Bellman-Ford style. Keep a best-known turn count
    for every square and repeatedly relax all moves until nothing
    improves.
    """
    jumps = {**snakes, **ladders}
    start = jumps.get(1, 1) if ladder_at_start else 1
    best = {start: 0}
    changed = True
    while changed:
        changed = False
        for square, turns in list(best.items()):
            for roll in range(1, 7):
                target = square + roll
                if target > size:
                    if exact_finish:
                        continue
                    target = size
                target = jumps.get(target, target)
                if best.get(target, float("inf")) > turns + 1:
                    best[target] = turns + 1
                    changed = True
    return best.get(size)


# --- Test Suite ---

def run_tests():
    turns, rolls = min_turns()
    print(f"Test 1: {'PASS' if turns == 7 else 'FAIL'} | prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: {turns}")

    ok = turns == len(rolls) and replay(rolls) == 100
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | the returned rolls, replayed by independent code, finish on square 100 | Rolls: {rolls}")

    turns_lifted, rolls_lifted = min_turns(ladder_at_start=True)
    ok = turns_lifted == 6 and replay(rolls_lifted, ladder_at_start=True) == 100
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | with the ladder on square 1 applied at the start | Expected: 6, Got: {turns_lifted}")

    turns_free, _ = min_turns(exact_finish=False)
    print(f"Test 4: {'PASS' if turns_free == 7 else 'FAIL'} | letting an overshoot finish the game does not change the answer | Got: {turns_free}")

    oracle = [min_turns_by_relaxation(ladder_at_start=a, exact_finish=e) for a in (False, True) for e in (True, False)]
    solver = [min_turns(ladder_at_start=a, exact_finish=e)[0] for a in (False, True) for e in (True, False)]
    print(f"Test 5: {'PASS' if oracle == solver == [7, 7, 6, 6] else 'FAIL'} | BFS equals the relaxation oracle under all four rule combinations | Got: {solver} vs {oracle}")

    turns, rolls = min_turns({}, {}, size=100)
    print(f"Test 6: {'PASS' if turns == 17 and replay(rolls, {}, {}) == 100 else 'FAIL'} | empty board from square 1: ceil(99 / 6) = 17 turns | Got: {turns}")

    # Every approach to square 10 is a snake back to 1: unreachable.
    blocked = {s: 1 for s in range(5, 11)}
    turns, rolls = min_turns(blocked, {}, size=10)
    print(f"Test 7: {'PASS' if (turns, rolls) == (None, None) else 'FAIL'} | a wall of snakes makes the end unreachable | Got: {turns}")

    turns, rolls = min_turns({}, {2: 10}, size=10)
    print(f"Test 8: {'PASS' if (turns, rolls) == (1, [1]) else 'FAIL'} | a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: {turns}, {rolls}")

    import random
    rng = random.Random(48)
    bad = []
    for _ in range(200):
        size = rng.randint(7, 30)
        jumps = {}
        for _ in range(rng.randint(0, 6)):
            a, b = rng.sample(range(2, size), 2)
            jumps[a] = b
        start_lift = rng.random() < 0.5
        exact = rng.random() < 0.5
        turns, rolls = min_turns(jumps, {}, size, start_lift, exact)
        expected = min_turns_by_relaxation(jumps, {}, size, start_lift, exact)
        valid = turns is None or replay(rolls, jumps, {}, size, start_lift, exact) == size
        if turns != expected or not valid:
            bad.append((size, jumps, start_lift, exact))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
