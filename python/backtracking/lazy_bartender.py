"""
This problem was asked by Amazon.

At a popular bar, each customer has a set of favorite drinks, and will
happily accept any drink among this set. For example, in the following
situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.

preferences = {
    0: [0, 1, 3, 6],
    1: [1, 4, 7],
    2: [2, 4, 7, 5],
    3: [3, 2, 5],
    4: [5, 8]
}

A lazy bartender working at this bar is trying to reduce his effort by
limiting the drink recipes he must memorize. Given a dictionary input such
as the one above, return the fewest number of drinks he must learn in order
to satisfy all customers.

For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
everyone.
"""

from itertools import combinations


def fewest_drinks(preferences):
    """
    Minimum set cover: choose the fewest drinks so every customer likes at
    least one chosen drink. The problem is NP-hard in general, so this is an
    exact branch-and-bound search that is fast on realistic bar sizes.
      - Take the uncovered customer with the FEWEST liked drinks: some
        drink they like must be chosen, so branch over exactly those
        drinks (a small branching factor). Choosing one covers every
        customer who likes it.
      - Prune a branch when it cannot beat the best answer found so far:
        even if every further drink covered as many customers as the best
        single drink can, the customers still uncovered would need at least
        ceil(uncovered / best single coverage) more drinks.
      - The search starts from a greedy cover, which supplies a good bound
        immediately.

    Returns the chosen drinks as a sorted list (one optimal choice; its
    length is the answer). With no customers it is []. Raises ValueError if
    some customer likes no drink at all, since nobody can satisfy them.

    Time Complexity: exponential in the worst case, O(d^k) for answer size k
    Space Complexity: O(customers + drinks)
    """
    customers_of = {}
    for customer, drinks in preferences.items():
        if not drinks:
            raise ValueError(f"customer {customer!r} has no favorite drinks")
        for drink in drinks:
            customers_of.setdefault(drink, set()).add(customer)
    most_coverage = max((len(c) for c in customers_of.values()), default=1)

    def greedy():
        remaining, chosen = set(preferences), []
        while remaining:
            drink = max(sorted(customers_of), key=lambda d: len(customers_of[d] & remaining))
            chosen.append(drink)
            remaining -= customers_of[drink]
        return chosen

    best = greedy()

    def search(uncovered, chosen):
        nonlocal best
        if not uncovered:
            if len(chosen) < len(best):
                best = list(chosen)
            return
        needed_more = -(-len(uncovered) // most_coverage)
        if len(chosen) + needed_more >= len(best):
            return
        pivot = min(uncovered, key=lambda c: (len(preferences[c]), repr(c)))
        for drink in sorted(set(preferences[pivot]), key=repr):
            chosen.append(drink)
            search(uncovered - customers_of[drink], chosen)
            chosen.pop()

    search(set(preferences), [])
    return sorted(best)


def fewest_drinks_by_combinations(preferences):
    """Independent oracle: try every group of drinks, smallest size first."""
    drinks = sorted({d for liked in preferences.values() for d in liked})
    for size in range(0, len(drinks) + 1):
        for group in combinations(drinks, size):
            chosen = set(group)
            if all(chosen & set(liked) for liked in preferences.values()):
                return size
    raise ValueError("unsatisfiable")


# --- Test Suite ---

def run_tests():
    preferences = {0: [0, 1, 3, 6], 1: [1, 4, 7], 2: [2, 4, 7, 5], 3: [3, 2, 5], 4: [5, 8]}
    result = fewest_drinks(preferences)
    print(f"Test 1: {'PASS' if len(result) == 2 else 'FAIL'} | prompt example: two drinks suffice | Expected: 2 drinks, Got: {result}")

    satisfied = all(set(result) & set(liked) for liked in preferences.values())
    print(f"Test 2: {'PASS' if satisfied and result == [1, 5] else 'FAIL'} | the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: {result}")

    print(f"Test 3: {'PASS' if fewest_drinks({}) == [] else 'FAIL'} | no customers, no drinks to learn")
    print(f"Test 4: {'PASS' if len(fewest_drinks({0: [4], 1: [4], 2: [4, 9]})) == 1 else 'FAIL'} | one drink everyone likes")
    print(f"Test 5: {'PASS' if len(fewest_drinks({0: [1], 1: [2], 2: [3]})) == 3 else 'FAIL'} | nobody shares a favorite")

    # Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
    # needs both B and C (3 drinks); the optimum is B + C (2 drinks).
    tricky = {1: ["A", "B"], 2: ["A", "C"], 3: ["A", "B"], 4: ["A", "C"], 5: ["B"], 6: ["C"]}
    result = fewest_drinks(tricky)
    print(f"Test 6: {'PASS' if result == ['B', 'C'] and fewest_drinks_by_combinations(tricky) == 2 else 'FAIL'} | a case where the greedy choice (A first) is not optimal | Got: {result}")

    errors = []
    try:
        fewest_drinks({0: [1], 1: []})
        errors.append("empty favourites")
    except ValueError:
        pass
    print(f"Test 7: {'PASS' if not errors else 'FAIL'} | a customer with no favorite drinks raises ValueError")

    result = fewest_drinks({"ann": ["tea", "milk"], "bob": ["milk"], "cy": ["tea"]})
    print(f"Test 8: {'PASS' if result == ['milk', 'tea'] else 'FAIL'} | string names | Got: {result}")

    import random
    rng = random.Random(115)
    bad, sizes = [], set()
    for _ in range(600):
        drinks = rng.randint(1, 8)
        data = {c: rng.sample(range(drinks), rng.randint(1, min(drinks, 4))) for c in range(rng.randint(0, 8))}
        result = fewest_drinks(data)
        sizes.add(len(result))
        if len(result) != fewest_drinks_by_combinations(data) or not all(set(result) & set(liked) for liked in data.values()):
            bad.append(data)
    ok = not bad and len(sizes) >= 3
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | 600 seeded random bars: the answer is optimal (equals trying every group) and satisfies everyone; answer sizes seen: {sorted(sizes)} | Bad: {bad[:1]}")

    bar = {c: [c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12] for c in range(60)}
    result = fewest_drinks(bar)
    print(f"Test 10: {'PASS' if len(result) == fewest_drinks_by_combinations(bar) and all(set(result) & set(l) for l in bar.values()) else 'FAIL'} | a 60-customer, 12-drink bar is still solved exactly | Got: {result}")


if __name__ == "__main__":
    run_tests()
