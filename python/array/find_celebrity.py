"""
This problem was asked by Pinterest.

At a party, there is a single person who everyone knows, but who does not
know anyone in return (the "celebrity").

To help figure out who this is, you have access to an O(1) method called
knows(a, b), which returns True if person a knows person b, else False.

Given a list of N people and the above operation, find a way to identify
the celebrity in O(N) time.
"""


def find_celebrity(people, knows):
    """
    Each call knows(a, b) rules one of the two out:
      - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
      - if a does not know b, b cannot be the celebrity (everyone knows
        the celebrity).
    So keep a single candidate and compare it with each next person: if the
    candidate knows them, the candidate is out and the newcomer takes over;
    otherwise the newcomer is out. After N - 1 questions only one person
    can still be the celebrity. That person is then CHECKED against
    everybody else (the elimination only says nobody else can be it, not
    that this person is), costing at most 2(N - 1) more questions: 3N in
    total, O(N).

    Returns the celebrity, or None if there is none (the prompt promises
    one exists, but with bad data this is the honest answer).

    Time Complexity: O(N) calls to knows
    Space Complexity: O(1)
    """
    if not people:
        return None
    candidate = people[0]
    for person in people[1:]:
        if knows(candidate, person):
            candidate = person
    for person in people:
        if person != candidate and (knows(candidate, person) or not knows(person, candidate)):
            return None
    return candidate


def find_celebrity_by_checking_everyone(people, knows):
    """Independent oracle: test each person against the definition, O(N^2)."""
    found = [c for c in people if all(p == c or (knows(p, c) and not knows(c, p)) for p in people)]
    return found[0] if found else None


# --- Test Suite ---

def make_party(n, celebrity=None, rng=None):
    """Returns (people, knows) where everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances."""
    people = list(range(n))
    acquaintances = {(a, b) for a in people for b in people if a != b and rng is not None and rng.random() < 0.5}
    if celebrity is not None:
        acquaintances = {(a, b) for a, b in acquaintances if a != celebrity}
        acquaintances |= {(p, celebrity) for p in people if p != celebrity}
    return people, acquaintances


def run_tests():
    import random
    rng = random.Random(142)

    class Party:
        def __init__(self, acquaintances):
            self.acquaintances = acquaintances
            self.calls = 0

        def knows(self, a, b):
            self.calls += 1
            return (a, b) in self.acquaintances

    people, acquaintances = make_party(5, celebrity=3, rng=rng)
    party = Party(acquaintances)
    print(f"Test 1: {'PASS' if find_celebrity(people, party.knows) == 3 else 'FAIL'} | a party of five with celebrity 3")

    print(f"Test 2: {'PASS' if find_celebrity([], lambda a, b: True) is None else 'FAIL'} | nobody at the party")
    print(f"Test 3: {'PASS' if find_celebrity(['solo'], lambda a, b: False) == 'solo' else 'FAIL'} | a single person is vacuously the celebrity")

    people, acquaintances = make_party(4, rng=None)
    print(f"Test 4: {'PASS' if find_celebrity(people, Party(acquaintances).knows) is None else 'FAIL'} | nobody knows anybody: no celebrity")

    people = [0, 1, 2]
    party = Party({(0, 2), (1, 2), (2, 0)})                          # everyone knows 2, but 2 also knows 0
    print(f"Test 5: {'PASS' if find_celebrity(people, party.knows) is None else 'FAIL'} | someone everyone knows who also knows somebody is not a celebrity")

    bad, with_celebrity, without = [], 0, 0
    for _ in range(1500):
        n = rng.randint(1, 8)
        celebrity = rng.choice([None] + list(range(n))) if n > 1 else rng.choice([None, 0])
        people, acquaintances = make_party(n, celebrity, rng)
        if celebrity is None and n > 1 and rng.random() < 0.5:
            acquaintances = set(acquaintances)                      # leave random: usually no celebrity
        party = Party(acquaintances)
        result = find_celebrity(people, party.knows)
        expected = find_celebrity_by_checking_everyone(people, Party(acquaintances).knows)
        with_celebrity += expected is not None
        without += expected is None
        if result != expected or party.calls > 3 * n:
            bad.append((n, celebrity))
    ok = not bad and with_celebrity > 200 and without > 100
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | 1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ({with_celebrity} with a celebrity, {without} without) | Bad: {bad[:2]}")

    n = 100_000
    big = Party({(p, n - 7) for p in range(n) if p != n - 7})
    result = find_celebrity(list(range(n)), big.knows)
    print(f"Test 7: {'PASS' if result == n - 7 and big.calls <= 3 * n else 'FAIL'} | {n} people: found with {big.calls} calls to knows (3N = {3 * n})")


if __name__ == "__main__":
    run_tests()
