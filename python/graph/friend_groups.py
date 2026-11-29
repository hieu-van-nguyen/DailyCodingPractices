"""
This problem was asked by Twitter.

A classroom consists of N students, whose friendships can be represented in
an adjacency list. For example, the following descibes a situation where 0
is friends with 1 and 2, 3 is friends with 6, and so on.

{0: [1, 2],
 1: [0, 5],
 2: [0],
 3: [6],
 4: [],
 5: [1],
 6: [3]}

Each student can be placed in a friend group, which can be defined as the
transitive closure of that student's friendship relations. In other words,
this is the smallest set such that no student in the group has any friends
outside this group. For the example above, the friend groups would be {0,
1, 2, 5}, {3, 6}, {4}.

Given a friendship list such as the one above, determine the number of
friend groups in the class.
"""


def friend_groups(friendships):
    """
    The groups are the connected components of the friendship graph, found
    with an iterative depth-first search from each student not yet placed.
    Friendship is treated as mutual even if only one side lists it (a
    student who appears only inside someone else's list is still a student
    and is included).

    Returns a list of sets, ordered by their smallest member.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    neighbours = {}
    for student, friends in friendships.items():
        neighbours.setdefault(student, set())
        for friend in friends:
            neighbours.setdefault(friend, set())
            neighbours[student].add(friend)
            neighbours[friend].add(student)

    groups, placed = [], set()
    for start in sorted(neighbours):
        if start in placed:
            continue
        group, stack = {start}, [start]
        placed.add(start)
        while stack:
            for friend in neighbours[stack.pop()]:
                if friend not in placed:
                    placed.add(friend)
                    group.add(friend)
                    stack.append(friend)
        groups.append(group)
    return groups


def count_friend_groups(friendships):
    """The number the prompt asks for."""
    return len(friend_groups(friendships))


def friend_groups_by_closure(friendships):
    """Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students."""
    students = sorted({s for s, friends in friendships.items()} | {f for friends in friendships.values() for f in friends})
    index = {s: i for i, s in enumerate(students)}
    n = len(students)
    reach = [[i == j for j in range(n)] for i in range(n)]
    for s, friends in friendships.items():
        for f in friends:
            reach[index[s]][index[f]] = reach[index[f]][index[s]] = True
    for k in range(n):
        for i in range(n):
            if reach[i][k]:
                for j in range(n):
                    if reach[k][j]:
                        reach[i][j] = True
    groups = {frozenset(students[j] for j in range(n) if reach[i][j]) for i in range(n)}
    return sorted((set(g) for g in groups), key=min)


# --- Test Suite ---

def run_tests():
    classroom = {0: [1, 2], 1: [0, 5], 2: [0], 3: [6], 4: [], 5: [1], 6: [3]}
    result = friend_groups(classroom)
    print(f"Test 1: {'PASS' if result == [{0, 1, 2, 5}, {3, 6}, {4}] else 'FAIL'} | prompt example | Expected: [{{0, 1, 2, 5}}, {{3, 6}}, {{4}}], Got: {result}")
    print(f"Test 2: {'PASS' if count_friend_groups(classroom) == 3 else 'FAIL'} | the prompt example has 3 groups")

    print(f"Test 3: {'PASS' if friend_groups({}) == [] and count_friend_groups({}) == 0 else 'FAIL'} | empty class")
    print(f"Test 4: {'PASS' if count_friend_groups({0: [], 1: [], 2: []}) == 3 else 'FAIL'} | nobody has friends: every student is alone")
    print(f"Test 5: {'PASS' if count_friend_groups({0: [1], 1: [2], 2: [3], 3: [4], 4: []}) == 1 else 'FAIL'} | a chain, each friendship listed one way only")

    result = friend_groups({0: [9]})
    print(f"Test 6: {'PASS' if result == [{0, 9}] else 'FAIL'} | a student who appears only as someone's friend is included | Got: {result}")

    result = friend_groups({"a": ["b"], "b": ["a"], "c": ["c"]})
    expected = [{"a", "b"}, {"c"}]
    print(f"Test 7: {'PASS' if result == expected else 'FAIL'} | string names, and a student listed as their own friend | Got: {result}")

    import random
    rng = random.Random(102)
    bad = []
    for _ in range(500):
        n = rng.randint(0, 9)
        friendships = {i: [rng.randrange(n) for _ in range(rng.randint(0, 2))] for i in range(n)}
        if friend_groups(friendships) != friend_groups_by_closure(friendships):
            bad.append(friendships)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 500 seeded random classes match the transitive-closure oracle | Bad: {bad[:1]}")

    chain = {i: [i + 1] for i in range(50000)}
    print(f"Test 9: {'PASS' if count_friend_groups(chain) == 1 else 'FAIL'} | a 50000-student chain (no recursion)")


if __name__ == "__main__":
    run_tests()
