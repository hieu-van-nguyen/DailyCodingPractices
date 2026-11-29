"""
This problem was asked by Amazon.

The stable marriage problem is defined as follows:

Suppose you have N men and N women, and each person has ranked their
prospective opposite-sex partners in order of preference.

For example, if N = 3, the input could be something like this:

guy_preferences = {
    'andrew': ['caroline', 'abigail', 'betty'],
    'bill': ['caroline', 'betty', 'abigail'],
    'chester': ['betty', 'caroline', 'abigail'],
}

gal_preferences = {
    'abigail': ['andrew', 'bill', 'chester'],
    'betty': ['bill', 'andrew', 'chester'],
    'caroline': ['bill', 'chester', 'andrew']
}

Write an algorithm that pairs the men and women together in such a way that
no two people of opposite sex would both rather be with each other than
with their current partners.
"""

from collections import deque


def _validate(guy_preferences, gal_preferences):
    guys, gals = set(guy_preferences), set(gal_preferences)
    if len(guys) != len(gals):
        raise ValueError("there must be as many men as women")
    if any(len(prefs) != len(gals) or set(prefs) != gals for prefs in guy_preferences.values()):
        raise ValueError("each man must rank every woman exactly once")
    if any(len(prefs) != len(guys) or set(prefs) != guys for prefs in gal_preferences.values()):
        raise ValueError("each woman must rank every man exactly once")


def stable_matching(guy_preferences, gal_preferences):
    """
    The Gale-Shapley algorithm. Every free man proposes to the woman he
    likes best among those he has not yet proposed to. A woman who is free
    accepts; one who is engaged keeps whichever of her current partner and
    the new proposer she ranks higher and releases the other, who becomes
    free and proposes to his next choice. Women only ever trade up, men only
    ever work down their lists, and nobody proposes to the same woman twice,
    so it ends after at most N^2 proposals with everyone paired.

    The result is stable: a man m and woman w who prefer each other to their
    partners cannot exist, because m must have proposed to w before
    reaching his partner, and w would only have turned him down (or later
    dropped him) for someone she likes better than m. It is also the
    best stable outcome for the proposing side: every man gets the best
    partner he could have in ANY stable matching (and every woman the worst
    she could).

    Both preference dictionaries must be complete: N men, N women, and each
    list a ranking of the whole other side (ValueError otherwise).

    Returns {man: woman}.

    Time Complexity: O(N^2)
    Space Complexity: O(N^2) for the rank tables
    """
    _validate(guy_preferences, gal_preferences)
    rank = {gal: {guy: position for position, guy in enumerate(prefs)} for gal, prefs in gal_preferences.items()}
    next_proposal = {guy: 0 for guy in guy_preferences}
    fiance = {}                                                    # woman -> man she is engaged to
    free = deque(guy_preferences)
    while free:
        guy = free.popleft()
        gal = guy_preferences[guy][next_proposal[guy]]
        next_proposal[guy] += 1
        if gal not in fiance:
            fiance[gal] = guy
        elif rank[gal][guy] < rank[gal][fiance[gal]]:
            free.append(fiance[gal])
            fiance[gal] = guy
        else:
            free.append(guy)
    return {guy: gal for gal, guy in fiance.items()}


def blocking_pairs(matching, guy_preferences, gal_preferences):
    """
    Every (man, woman) pair who are NOT matched but each prefer the other
    to their own partner. A matching is stable exactly when there are none.
    """
    partner_of_gal = {gal: guy for guy, gal in matching.items()}
    pairs = []
    for guy, prefs in guy_preferences.items():
        for gal in prefs[:prefs.index(matching[guy])]:                  # women he likes better than his partner
            her_prefs = gal_preferences[gal]
            if her_prefs.index(guy) < her_prefs.index(partner_of_gal[gal]):
                pairs.append((guy, gal))
    return pairs


def all_stable_matchings(guy_preferences, gal_preferences):
    """Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair."""
    from itertools import permutations
    guys = list(guy_preferences)
    result = []
    for order in permutations(gal_preferences):
        matching = dict(zip(guys, order))
        if not blocking_pairs(matching, guy_preferences, gal_preferences):
            result.append(matching)
    return result


# --- Test Suite ---

def run_tests():
    guys = {'andrew': ['caroline', 'abigail', 'betty'],
            'bill': ['caroline', 'betty', 'abigail'],
            'chester': ['betty', 'caroline', 'abigail']}
    gals = {'abigail': ['andrew', 'bill', 'chester'],
            'betty': ['bill', 'andrew', 'chester'],
            'caroline': ['bill', 'chester', 'andrew']}

    result = stable_matching(guys, gals)
    expected = {'andrew': 'abigail', 'bill': 'caroline', 'chester': 'betty'}
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: {expected}, Got: {result}")

    stable = all_stable_matchings(guys, gals)
    print(f"Test 2: {'PASS' if not blocking_pairs(result, guys, gals) and result in stable else 'FAIL'} | no pair prefers each other to their partners, and exhaustive search agrees it is stable ({len(stable)} stable matching(s) exist)")

    # A classic instance with two stable matchings: each side's favourites differ.
    guys2 = {'a': ['x', 'y'], 'b': ['y', 'x']}
    gals2 = {'x': ['b', 'a'], 'y': ['a', 'b']}
    men_first = stable_matching(guys2, gals2)
    women_first = {guy: gal for gal, guy in stable_matching(gals2, guys2).items()}
    print(f"Test 3: {'PASS' if men_first == {'a': 'x', 'b': 'y'} and women_first == {'a': 'y', 'b': 'x'} and len(all_stable_matchings(guys2, gals2)) == 2 else 'FAIL'} | with two stable matchings the proposing side gets its favourites (swap the roles to favour the women) | Men propose: {men_first}, women propose: {women_first}")

    print(f"Test 4: {'PASS' if stable_matching({}, {}) == {} else 'FAIL'} | nobody to pair")
    print(f"Test 5: {'PASS' if stable_matching({'a': ['x']}, {'x': ['a']}) == {'a': 'x'} else 'FAIL'} | a single couple")

    errors = []
    for bad_guys, bad_gals in (
        ({'a': ['x', 'y'], 'b': ['x', 'y']}, {'x': ['a', 'b']}),                                  # unequal sizes
        ({'a': ['x']}, {'x': ['a'], 'y': ['a']}),
        ({'a': ['x'], 'b': ['x', 'y']}, {'x': ['a', 'b'], 'y': ['a', 'b']}),                      # a man ranks only one woman
        ({'a': ['x', 'x'], 'b': ['y', 'x']}, {'x': ['a', 'b'], 'y': ['a', 'b']}),                 # a repeated name
        ({'a': ['x', 'z'], 'b': ['y', 'x']}, {'x': ['a', 'b'], 'y': ['a', 'b']}),                 # an unknown woman
        ({'a': ['x', 'y'], 'b': ['y', 'x']}, {'x': ['a', 'a'], 'y': ['a', 'b']}),
    ):
        try:
            stable_matching(bad_guys, bad_gals)
            errors.append((bad_guys, bad_gals))
        except ValueError:
            pass
    print(f"Test 6: {'PASS' if not errors else 'FAIL'} | incomplete, mismatched or inconsistent preference lists raise ValueError | Accepted: {len(errors)}")

    import random
    rng = random.Random(140)
    bad, multiple = [], 0
    for _ in range(400):
        n = rng.randint(1, 6)
        men = [f"m{i}" for i in range(n)]
        women = [f"w{i}" for i in range(n)]
        g = {m: rng.sample(women, n) for m in men}
        w = {x: rng.sample(men, n) for x in women}
        result = stable_matching(g, w)
        every = all_stable_matchings(g, w)
        multiple += len(every) > 1
        man_optimal = all(g[m].index(result[m]) <= g[m].index(other[m]) for m in men for other in every)
        woman_pessimal = all(w[x].index({v: k for k, v in result.items()}[x]) >= w[x].index({v: k for k, v in other.items()}[x]) for x in women for other in every)
        if (sorted(result) != sorted(men) or sorted(result.values()) != sorted(women) or blocking_pairs(result, g, w)
                or result not in every or not man_optimal or not woman_pessimal):
            bad.append((g, w))
    ok = not bad and multiple > 30
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | 400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, best possible for every man and worst for every woman ({multiple} markets have several stable matchings) | Bad: {len(bad)}")

    n = 300
    men = [f"m{i}" for i in range(n)]
    women = [f"w{i}" for i in range(n)]
    g = {m: rng.sample(women, n) for m in men}
    w = {x: rng.sample(men, n) for x in women}
    result = stable_matching(g, w)
    print(f"Test 8: {'PASS' if len(result) == n and not blocking_pairs(result, g, w) else 'FAIL'} | 300 men and 300 women: a stable matching of everyone in O(N^2)")

    worst_g = {f"m{i}": [f"w{(i + j) % n}" for j in range(n)] for i in range(n)}
    worst_w = {f"w{i}": [f"m{(i - j) % n}" for j in range(n)] for i in range(n)}
    result = stable_matching(worst_g, worst_w)
    print(f"Test 9: {'PASS' if len(result) == n and not blocking_pairs(result, worst_g, worst_w) else 'FAIL'} | cyclic preferences (many proposals needed) are still resolved and stable")


if __name__ == "__main__":
    run_tests()
