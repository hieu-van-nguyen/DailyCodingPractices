"""
This problem was asked by Twitter.

A teacher must divide a class of students into two teams to play dodgeball.
Unfortunately, not all the kids get along, and several refuse to be put on
the same team as that of their enemies.

Given an adjacency list of students and their enemies, write an algorithm
that finds a satisfactory pair of teams, or returns False if none exists.

For example, given the following enemy graph you should return the teams
{0, 1, 4, 5} and {2, 3}.

students = {
    0: [3],
    1: [2],
    2: [1, 4],
    3: [0, 4, 5],
    4: [2, 3],
    5: [3]
}

On the other hand, given the input below, you should return False.

students = {
    0: [3],
    1: [2],
    2: [1, 3, 4],
    3: [0, 2, 4, 5],
    4: [2, 3],
    5: [3]
}
"""

from collections import deque


def split_into_teams(students):
    """
    Two teams with no enemies inside a team exist exactly when the enemy
    graph is bipartite. Colour it with a breadth-first search: put the
    first student of each connected group on team A, every enemy of a
    team-A student on team B and vice versa; if some enemy turns out to be
    on the same team already, there is an odd cycle and no valid split.

    Enmity is treated as mutual even if only one side lists the other (a
    student who appears only inside someone's list is included). Groups are
    started from the smallest student first, and the first student of each
    group goes to team A, so the result is deterministic; for the prompt's
    first graph it is ({0, 1, 4, 5}, {2, 3}). A student listed as their own
    enemy can never satisfy the condition: False. A student with no enemies
    is placed on team A. An empty class gives two empty teams.

    Returns (team_a, team_b) as two sets, or False.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    enemies = {}
    for student, listed in students.items():
        enemies.setdefault(student, set())
        for enemy in listed:
            enemies.setdefault(enemy, set())
            enemies[student].add(enemy)
            enemies[enemy].add(student)

    team = {}
    for start in sorted(enemies):
        if start in team:
            continue
        team[start] = 0
        queue = deque([start])
        while queue:
            current = queue.popleft()
            for enemy in enemies[current]:
                if enemy not in team:
                    team[enemy] = 1 - team[current]
                    queue.append(enemy)
                elif team[enemy] == team[current]:
                    return False
    return ({s for s, t in team.items() if t == 0}, {s for s, t in team.items() if t == 1})


def teams_exist_by_brute_force(students):
    """Independent oracle: try every assignment of students to two teams."""
    from itertools import product
    names = sorted({s for s in students} | {e for listed in students.values() for e in listed})
    pairs = {(s, e) for s, listed in students.items() for e in listed}
    for assignment in product((0, 1), repeat=len(names)):
        side = dict(zip(names, assignment))
        if all(side[a] != side[b] for a, b in pairs):
            return True
    return False


def is_valid_split(students, teams):
    """True if the teams partition every student and no enemy pair shares a team."""
    team_a, team_b = teams
    everyone = {s for s in students} | {e for listed in students.values() for e in listed}
    if team_a & team_b or team_a | team_b != everyone:
        return False
    return all(not ({s, e} <= team_a or {s, e} <= team_b) for s, listed in students.items() for e in listed)


# --- Test Suite ---

def run_tests():
    students = {0: [3], 1: [2], 2: [1, 4], 3: [0, 4, 5], 4: [2, 3], 5: [3]}
    result = split_into_teams(students)
    print(f"Test 1: {'PASS' if result == ({0, 1, 4, 5}, {2, 3}) else 'FAIL'} | prompt example | Expected: ({{0, 1, 4, 5}}, {{2, 3}}), Got: {result}")

    impossible = {0: [3], 1: [2], 2: [1, 3, 4], 3: [0, 2, 4, 5], 4: [2, 3], 5: [3]}
    result = split_into_teams(impossible)
    print(f"Test 2: {'PASS' if result is False else 'FAIL'} | prompt example with the 2-3-4 triangle | Expected: False, Got: {result}")

    result = split_into_teams({})
    print(f"Test 3: {'PASS' if result == (set(), set()) else 'FAIL'} | empty class | Got: {result}")

    result = split_into_teams({0: [], 1: [], 2: []})
    print(f"Test 4: {'PASS' if result == ({0, 1, 2}, set()) else 'FAIL'} | nobody has enemies: all on team A | Got: {result}")

    result = split_into_teams({0: [1]})
    print(f"Test 5: {'PASS' if result == ({0}, {1}) else 'FAIL'} | an enemy listed one way only still separates them | Got: {result}")

    result = split_into_teams({0: [0]})
    print(f"Test 6: {'PASS' if result is False else 'FAIL'} | a student who is their own enemy cannot be placed | Got: {result}")

    result = split_into_teams({0: [1], 1: [2], 2: [3], 3: [0]})
    print(f"Test 7: {'PASS' if result == ({0, 2}, {1, 3}) else 'FAIL'} | an even cycle splits | Got: {result}")

    result = split_into_teams({0: [1], 1: [2], 2: [0]})
    print(f"Test 8: {'PASS' if result is False else 'FAIL'} | an odd cycle cannot | Got: {result}")

    result = split_into_teams({"ann": ["bob"], "cy": ["dee"], "dee": ["eve"]})
    print(f"Test 9: {'PASS' if result == ({'ann', 'cy', 'eve'}, {'bob', 'dee'}) else 'FAIL'} | two separate groups, string names | Got: {result}")

    import random
    rng = random.Random(112)
    bad, possible, impossible_count = [], 0, 0
    for _ in range(1000):
        n = rng.randint(0, 8)
        data = {i: [rng.randrange(n) for _ in range(rng.randint(0, 2))] for i in range(n)}
        result = split_into_teams(data)
        exists = teams_exist_by_brute_force(data)
        possible += exists
        impossible_count += not exists
        if (result is not False) != exists or (result is not False and not is_valid_split(data, result)):
            bad.append(data)
    ok = not bad and possible > 100 and impossible_count > 100
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | 1000 seeded random classes: a split is found exactly when one exists, and it is valid ({possible} possible, {impossible_count} not) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
