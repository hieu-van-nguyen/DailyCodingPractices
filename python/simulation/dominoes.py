"""
This problem was asked by Microsoft.

You are given an string representing the initial conditions of some
dominoes. Each element can take one of three values:

L, meaning the domino has just been pushed to the left,
R, meaning the domino has just been pushed to the right, or
., meaning the domino is standing still.
Determine the orientation of each tile when the dominoes stop falling.
Note that if a domino receives a force from the left and right side
simultaneously, it will remain upright.

For example, given the string .L.R....L, you should return LL.RRRLLL.

Given the string ..R...L.L, you should return ..RR.LLLL
"""


def final_dominoes(dominoes):
    """
    Force-array method, two sweeps, no simulation of time steps.
      - Left to right: an 'R' sets a force equal to the board length,
        which then fades by one per tile; an 'L' blocks it (force 0).
        A tile's rightward force is how strongly (how recently) the nearest
        'R' on its left pushes it, if nothing blocks it in between.
      - Right to left: the same with 'L' and a leftward (negative) force.
    Adding both: a positive total means the nearest push came from the
    left and is closer than any from the right, so the tile falls right;
    a negative total falls left; zero means equal distances (or no push)
    and the tile stays upright. A starting 'R' or 'L' keeps its own
    direction, since the other sweep resets to 0 there.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    n = len(dominoes)
    forces = [0] * n

    force = 0
    for i, tile in enumerate(dominoes):
        if tile == "R":
            force = n
        elif tile == "L":
            force = 0
        else:
            force = max(force - 1, 0)
        forces[i] += force

    force = 0
    for i in range(n - 1, -1, -1):
        tile = dominoes[i]
        if tile == "L":
            force = n
        elif tile == "R":
            force = 0
        else:
            force = max(force - 1, 0)
        forces[i] -= force

    return "".join("R" if f > 0 else "L" if f < 0 else "." for f in forces)


def final_dominoes_by_simulation(dominoes):
    """Independent oracle: advance time one step at a time until nothing changes."""
    current = dominoes
    while True:
        nxt = list(current)
        for i, tile in enumerate(current):
            if tile != ".":
                continue
            from_left = i > 0 and current[i - 1] == "R"
            from_right = i + 1 < len(current) and current[i + 1] == "L"
            if from_left != from_right:                 # exactly one side pushes; both cancel out
                nxt[i] = "R" if from_left else "L"
        nxt = "".join(nxt)
        if nxt == current:
            return current
        current = nxt


# --- Test Suite ---

def run_tests():
    test_cases = [
        (".L.R....L", "LL.RRRLLL"),
        ("..R...L.L", "..RR.LLLL"),
        ("", ""),
        ("...", "..."),
        ("R...", "RRRR"),
        ("...L", "LLLL"),
        ("R.L", "R.L"),              # equal force from both sides: stays upright
        ("R..L", "RRLL"),
        ("RL", "RL"),
        ("L.R", "L.R"),
        ("R.R.L", "RRR.L"),
        (".R.L.", ".R.L."),
        ("L...R", "L...R"),
        ("R.....L", "RRR.LLL"),
    ]

    test_number = 0
    for dominoes, expected in test_cases:
        test_number += 1
        result = final_dominoes(dominoes)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {dominoes!r} | Expected: {expected!r}, Got: {result!r}")

    import random
    test_number += 1
    rng = random.Random(96)
    bad, upright = [], 0
    for _ in range(2000):
        dominoes = "".join(rng.choice(".LR..") for _ in range(rng.randint(0, 14)))
        result = final_dominoes(dominoes)
        upright += "." in result
        if result != final_dominoes_by_simulation(dominoes):
            bad.append(dominoes)
    ok = not bad and upright > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 2000 seeded random strings match the step-by-step simulation ({upright} keep a tile upright) | Bad: {bad[:2]}")

    test_number += 1
    big = "R" + "." * 49999 + "L" + "." * 50000 + "R" + "." * 49999
    result = final_dominoes(big)
    ok = (len(result) == len(big) and result[0] == "R" and result[50000] == "L"
          and result[25000] == "." and result[1:25000] == "R" * 24999 and result[25001:50000] == "L" * 24999
          and result[50001:100001] == "." * 50000 and result.endswith("R" * 50000))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)")


if __name__ == "__main__":
    run_tests()
