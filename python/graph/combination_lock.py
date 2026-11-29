"""
This problem was asked by Citrix.

You are given a circular lock with three wheels, each of which display the
numbers 0 through 9 in order. Each of these wheels rotate clockwise and
counterclockwise.

In addition, the lock has a certain number of "dead ends", meaning that if
you turn the wheels to one of these combinations, the lock becomes stuck in
that state and cannot be opened.

Let us consider a "move" to be a rotation of a single wheel by one digit,
in either direction. Given a lock initially set to 000, a target
combination, and a list of dead ends, write a function that returns the
minimum number of moves required to reach the target state, or None if this
is impossible.
"""

from collections import deque


def _check(code):
    if not (isinstance(code, str) and len(code) == 3 and code.isdigit() and code.isascii()):
        raise ValueError(f"a combination is three digits like '027', got {code!r}")


def neighbours(code):
    """The six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0."""
    for wheel in range(3):
        digit = int(code[wheel])
        for step in (1, -1):
            yield code[:wheel] + str((digit + step) % 10) + code[wheel + 1:]


def min_moves(target, dead_ends=()):
    """
    Breadth-first search over the 1000 possible combinations: each
    combination is a node, the six one-wheel turns are its edges, dead ends
    are removed from the graph, and the first time the target is reached
    is the shortest route (every move costs 1).

    Combinations are strings of three digits, such as '019'. If the
    starting combination 000 is itself a dead end the lock is stuck
    immediately, and if the target is a dead end it can never be reached:
    both give None. A target of '000' (that is not a dead end) takes 0
    moves. Returns None whenever dead ends wall the target off.

    Time Complexity: O(1000 * 6), bounded by the size of the lock
    Space Complexity: O(1000)
    """
    _check(target)
    dead = set(dead_ends)
    for code in dead:
        _check(code)
    start = "000"
    if start in dead or target in dead:
        return None

    distance = {start: 0}
    queue = deque([start])
    while queue:
        current = queue.popleft()
        if current == target:
            return distance[current]
        for nxt in neighbours(current):
            if nxt not in dead and nxt not in distance:
                distance[nxt] = distance[current] + 1
                queue.append(nxt)
    return None


def min_moves_by_relaxation(target, dead_ends=()):
    """
    Independent oracle: no queue. Start with every distance unknown except
    000 = 0 and keep improving distances along allowed edges until nothing
    changes (Bellman-Ford style).
    """
    dead = set(dead_ends)
    if "000" in dead or target in dead:
        return None
    codes = [f"{i:03d}" for i in range(1000)]
    infinity = float("inf")
    distance = {code: infinity for code in codes if code not in dead}
    distance["000"] = 0
    changed = True
    while changed:
        changed = False
        for code in distance:
            if distance[code] == infinity:
                continue
            for nxt in neighbours(code):
                if nxt in distance and distance[code] + 1 < distance[nxt]:
                    distance[nxt] = distance[code] + 1
                    changed = True
    return None if distance[target] == infinity else distance[target]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("000", [], 0),
        ("001", [], 1),
        ("009", [], 1),                    # the wheels wrap around: 0 -> 9 is one move
        ("202", [], 4),
        ("555", [], 15),
        ("019", [], 2),                    # 0 + 1 + 1: the 9 is one turn back from 0
        ("002", ["001"], 4),               # 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
        ("001", ["001"], None),            # the target itself is a dead end
        ("123", ["000"], None),            # stuck from the start
        ("001", ["010", "100", "900", "090", "009", "001"], None),
    ]
    test_number = 0
    for target, dead, expected in test_cases:
        test_number += 1
        result = min_moves(target, dead)
        oracle = min_moves_by_relaxation(target, dead)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | target={target}, dead ends={dead} | Expected: {expected}, Got: {result}, relaxation: {oracle}")

    test_number += 1
    walled = [n for n in neighbours("555")]
    print(f"Test {test_number}: {'PASS' if min_moves('555', walled) is None else 'FAIL'} | all six neighbours of the target are dead: it is walled off | Expected: None")

    test_number += 1
    bad = [t for t in (f"{i:03d}" for i in range(1000)) if min_moves(t) != sum(min(int(d), 10 - int(d)) for d in t)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | without dead ends every target takes the sum of the wheel distances (each at most 5) | Bad: {bad[:3]}")

    test_number += 1
    errors = []
    for args in (("12", []), ("abc", []), ("1234", []), ("001", ["12"]), (123, [])):
        try:
            min_moves(*args)
            errors.append(args)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed combinations raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(126)
    bad, unreachable, reachable = [], 0, 0
    for _ in range(40):
        dead = [f"{rng.randrange(1000):03d}" for _ in range(rng.randint(0, 300))]
        target = f"{rng.randrange(1000):03d}"
        result = min_moves(target, dead)
        unreachable += result is None
        reachable += result is not None
        if result != min_moves_by_relaxation(target, dead):
            bad.append((target, dead[:3]))
    ok = not bad and reachable > 5 and unreachable > 2
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 40 seeded random locks with up to 300 dead ends match the relaxation oracle ({reachable} reachable, {unreachable} impossible) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
