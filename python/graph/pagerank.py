"""
This problem was asked by Google.

PageRank is an algorithm used by Google to rank the importance of different
websites. While there have been changes over the years, the central idea is
to assign each site a score based on the importance of other pages that
link to that page.

More mathematically, suppose there are N sites, and each site i has a
certain count Ci of outgoing links. Then the score for a particular site Sj
is defined as :

score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
score(Sz) / Cz))

Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
outgoing links to Sj, and d is a damping factor, usually set to around
0.85, used to model the probability that a user will stop searching.

Given a directed graph of links between various websites, write a program
that calculates each site's page rank.
"""


def pagerank(links, damping=0.85, tolerance=1e-12, max_iterations=100_000):
    """
    Power iteration on the prompt's formula. Start every site at 1 / N and
    repeatedly recompute
        score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
    until no score changes by more than `tolerance`. For d < 1 the update is
    a contraction, so it converges to the unique fixed point.

    `links` is {site: iterable of sites it links to}. Sites that appear
    only as targets are included. Repeated links count once, and a link from
    a site to itself is ignored (the prompt sums over OTHER sites).
    A "dangling" site with no outgoing links would otherwise leak its score
    away; the standard convention, used here, is to treat it as linking to
    every site equally, so scores always add up to 1.

    Returns {site: score}. d must be in [0, 1).

    Time Complexity: O(iterations * (N + E))
    Space Complexity: O(N + E)
    """
    if not 0 <= damping < 1:
        raise ValueError("damping must be in [0, 1)")
    sites = set(links)
    for targets in links.values():
        sites.update(targets)
    sites = sorted(sites, key=repr)
    n = len(sites)
    if n == 0:
        return {}
    outgoing = {site: set(links.get(site, ())) - {site} for site in sites}
    scores = {site: 1 / n for site in sites}
    for _ in range(max_iterations):
        dangling = sum(scores[s] for s in sites if not outgoing[s])
        base = (1 - damping) / n + damping * dangling / n
        new = {site: base for site in sites}
        for site in sites:
            if outgoing[site]:
                share = damping * scores[site] / len(outgoing[site])
                for target in outgoing[site]:
                    new[target] += share
        change = max(abs(new[s] - scores[s]) for s in sites)
        scores = new
        if change < tolerance:
            break
    return scores


def pagerank_by_linear_solve(links, damping=0.85):
    """
    Independent oracle: the scores are the solution of the linear system
    (I - d * M) s = (1 - d) / N * 1, with M the column-stochastic link matrix
    (dangling columns uniform). Solved by Gaussian elimination, no iteration.
    """
    sites = set(links)
    for targets in links.values():
        sites.update(targets)
    sites = sorted(sites, key=repr)
    n = len(sites)
    index = {s: i for i, s in enumerate(sites)}
    matrix = [[0.0] * n for _ in range(n)]
    for site in sites:
        out = set(links.get(site, ())) - {site}
        column = index[site]
        if out:
            for target in out:
                matrix[index[target]][column] += 1 / len(out)
        else:
            for row in range(n):
                matrix[row][column] += 1 / n
    system = [[(1.0 if r == c else 0.0) - damping * matrix[r][c] for c in range(n)] + [(1 - damping) / n] for r in range(n)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(system[r][col]))
        system[col], system[pivot] = system[pivot], system[col]
        for row in range(n):
            if row != col:
                factor = system[row][col] / system[col][col]
                for k in range(col, n + 1):
                    system[row][k] -= factor * system[col][k]
    return {sites[i]: system[i][n] / system[i][i] for i in range(n)}


# --- Test Suite ---

def run_tests():
    import math

    def close(a, b, tol=1e-9):
        return a.keys() == b.keys() and all(math.isclose(a[k], b[k], abs_tol=tol) for k in a)

    result = pagerank({"a": ["b"], "b": ["a"]})
    print(f"Test 1: {'PASS' if close(result, {'a': 0.5, 'b': 0.5}) else 'FAIL'} | two sites linking to each other share the rank equally | Got: {result}")

    links = {"a": ["b", "c"], "b": ["c"], "c": ["a"]}
    result = pagerank(links)
    print(f"Test 2: {'PASS' if math.isclose(sum(result.values()), 1, abs_tol=1e-9) and result['c'] > result['a'] > result['b'] else 'FAIL'} | a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: {result}")

    first = result
    d = 0.85
    ok = (math.isclose(first['a'], (1 - d) / 3 + d * first['c'], abs_tol=1e-9)
          and math.isclose(first['b'], (1 - d) / 3 + d * first['a'] / 2, abs_tol=1e-9)
          and math.isclose(first['c'], (1 - d) / 3 + d * (first['a'] / 2 + first['b']), abs_tol=1e-9))
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | the scores satisfy the prompt's formula exactly for every site")

    print(f"Test 4: {'PASS' if pagerank({}) == {} else 'FAIL'} | no sites")
    print(f"Test 5: {'PASS' if close(pagerank({'x': []}), {'x': 1.0}) else 'FAIL'} | a single site holds all the rank")

    star = {"hub": [], "s1": ["hub"], "s2": ["hub"], "s3": ["hub"]}
    result = pagerank(star)
    print(f"Test 6: {'PASS' if math.isclose(sum(result.values()), 1, abs_tol=1e-9) and result['hub'] > 2 * result['s1'] and math.isclose(result['s1'], result['s2']) else 'FAIL'} | a dangling hub (no outgoing links) keeps the total at 1 | Got: {result}")

    ring = {i: [(i + 1) % 6] for i in range(6)}
    print(f"Test 7: {'PASS' if close(pagerank(ring), {i: 1 / 6 for i in range(6)}) else 'FAIL'} | a symmetric ring gives every site 1/6")

    print(f"Test 8: {'PASS' if close(pagerank(links, damping=0), {s: 1 / 3 for s in 'abc'}) else 'FAIL'} | with damping 0 every site scores exactly 1/N")

    errors = []
    for d in (1, 1.5, -0.1):
        try:
            pagerank(links, damping=d)
            errors.append(d)
        except ValueError:
            pass
    print(f"Test 9: {'PASS' if not errors else 'FAIL'} | damping outside [0, 1) raises ValueError | Accepted: {errors}")

    import random
    rng = random.Random(143)
    bad = []
    for _ in range(200):
        n = rng.randint(1, 8)
        data = {i: [rng.randrange(n) for _ in range(rng.randint(0, 3))] for i in range(n)}
        damping = rng.choice([0.5, 0.85, 0.99])
        if not close(pagerank(data, damping), pagerank_by_linear_solve(data, damping), tol=1e-8) or not math.isclose(sum(pagerank(data, damping).values()), 1, abs_tol=1e-8):
            bad.append(data)
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
