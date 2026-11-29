"""
This problem was asked by Quora.

You are given a list of (website, user) pairs that represent users visiting
websites. Come up with a program that identifies the top k pairs of
websites with the greatest similarity.

For example, suppose k = 1, and the list of tuples is:

[('a', 1), ('a', 3), ('a', 5),
 ('b', 2), ('b', 6),
 ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
 ('d', 4), ('d', 5), ('d', 6), ('d', 7),
 ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
Then a reasonable similarity metric would most likely conclude that a and e
are the most similar, so your program should return [('a', 'e')]
"""

from fractions import Fraction
from itertools import combinations


def similarity(users_a, users_b):
    """Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction."""
    union = len(users_a | users_b)
    return Fraction(len(users_a & users_b), union) if union else Fraction(0)


def top_similar_websites(visits, k):
    """
    The chosen metric is Jaccard similarity of the websites' sets of
    users: shared users divided by all users of either site. It rewards
    overlap but not sheer size (a huge site that merely contains a small
    one's users is not "the same"), and it gives a and e 3/4 in the
    prompt's example, the top pair, as the prompt expects. Ratios are
    exact Fractions, so ties are exact, never decided by rounding.

    To avoid comparing every pair of sites, build user -> sites and, for
    each user, count one shared visit for every pair of sites that user
    visited. That yields |intersection| for every pair that overlaps at all,
    and |union| = |A| + |B| - |intersection|. Pairs with no shared user
    have similarity 0 and are only used, in alphabetical order, if fewer
    than k overlapping pairs exist.

    Ranking: highest similarity first; ties go to the alphabetically
    smaller pair. Each pair is returned as (smaller name, larger name).
    Repeated (website, user) rows count once. k <= 0 returns [], and k
    larger than the number of pairs returns all of them. Site names must
    be sortable.

    (The prompt's sample list has typos: a missing comma after ('c', 5)
    and ('e': 5) written with a colon. They are read as ('c', 5), ('e', 5).)

    Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
    Space Complexity: O(P + visits)
    """
    if k <= 0:
        return []

    users_of = {}
    sites_of = {}
    for site, user in visits:
        users_of.setdefault(site, set()).add(user)
        sites_of.setdefault(user, set()).add(site)

    shared = {}
    for sites in sites_of.values():
        for pair in combinations(sorted(sites), 2):
            shared[pair] = shared.get(pair, 0) + 1

    scored = [(Fraction(count, len(users_of[a]) + len(users_of[b]) - count), pair)
              for pair, count in shared.items() for a, b in [pair]]
    scored.sort(key=lambda item: (-item[0], item[1]))
    result = [pair for _, pair in scored[:k]]

    if len(result) < k:                                        # fill with zero-overlap pairs, alphabetically
        for pair in combinations(sorted(users_of), 2):
            if pair not in shared:
                result.append(pair)
                if len(result) == k:
                    break
    return result


def top_similar_websites_brute_force(visits, k):
    """Independent oracle: score every pair of sites with plain set operations and sort."""
    users_of = {}
    for site, user in visits:
        users_of.setdefault(site, set()).add(user)
    scored = [(similarity(users_of[a], users_of[b]), (a, b)) for a, b in combinations(sorted(users_of), 2)]
    scored.sort(key=lambda item: (-item[0], item[1]))
    return [pair for _, pair in scored[:max(k, 0)]]


# --- Test Suite ---

def run_tests():
    visits = [('a', 1), ('a', 3), ('a', 5),
              ('b', 2), ('b', 6),
              ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5),
              ('d', 4), ('d', 5), ('d', 6), ('d', 7),
              ('e', 1), ('e', 3), ('e', 5), ('e', 6)]

    result = top_similar_websites(visits, 1)
    print(f"Test 1: {'PASS' if result == [('a', 'e')] else 'FAIL'} | prompt example, k = 1 | Expected: [('a', 'e')], Got: {result}")

    result = top_similar_websites(visits, 3)
    print(f"Test 2: {'PASS' if result == [('a', 'e'), ('a', 'c'), ('c', 'e')] else 'FAIL'} | k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: {result}")

    users = {site: {u for s, u in visits if s == site} for site in "abcde"}
    scores = [similarity(users["a"], users["e"]), similarity(users["a"], users["c"]), similarity(users["c"], users["e"])]
    print(f"Test 3: {'PASS' if scores == [Fraction(3, 4), Fraction(3, 5), Fraction(1, 2)] else 'FAIL'} | the Jaccard scores worked out by hand | Got: {scores}")

    result = top_similar_websites(visits, 100)
    print(f"Test 4: {'PASS' if len(result) == 10 and len(set(result)) == 10 and result[:3] == [('a', 'e'), ('a', 'c'), ('c', 'e')] else 'FAIL'} | k above the number of pairs returns all 10, best first | Got: {result}")

    print(f"Test 5: {'PASS' if top_similar_websites(visits, 0) == [] and top_similar_websites(visits, -2) == [] else 'FAIL'} | k <= 0 gives no pairs")
    print(f"Test 6: {'PASS' if top_similar_websites([], 3) == [] and top_similar_websites([('a', 1)], 3) == [] else 'FAIL'} | fewer than two websites gives no pairs")

    result = top_similar_websites([('a', 1), ('b', 1), ('c', 1)], 3)
    print(f"Test 7: {'PASS' if result == [('a', 'b'), ('a', 'c'), ('b', 'c')] else 'FAIL'} | identical audiences tie: alphabetical order | Got: {result}")

    result = top_similar_websites([('x', 1), ('y', 2), ('z', 3)], 2)
    print(f"Test 8: {'PASS' if result == [('x', 'y'), ('x', 'z')] else 'FAIL'} | no shared users: zero-similarity pairs fill in alphabetically | Got: {result}")

    result = top_similar_websites([('a', 1), ('a', 1), ('b', 1), ('b', 1), ('a', 2)], 1)
    print(f"Test 9: {'PASS' if result == [('a', 'b')] else 'FAIL'} | repeated (site, user) rows count once")

    big_audience = [('big', u) for u in range(100)] + [('small', 1), ('small', 2), ('twin1', 500), ('twin1', 501), ('twin2', 500), ('twin2', 501)]
    result = top_similar_websites(big_audience, 1)
    print(f"Test 10: {'PASS' if result == [('twin1', 'twin2')] else 'FAIL'} | a small site inside a huge one is less similar than two sites with identical audiences | Got: {result}")

    import random
    rng = random.Random(109)
    bad = []
    for _ in range(500):
        data = [(rng.choice("abcdef"[:rng.randint(1, 6)]), rng.randint(1, 8)) for _ in range(rng.randint(0, 20))]
        k = rng.randint(-1, 16)
        if top_similar_websites(data, k) != top_similar_websites_brute_force(data, k):
            bad.append((data, k))
    print(f"Test 11: {'PASS' if not bad else 'FAIL'} | 500 seeded random visit logs match scoring every pair directly | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
