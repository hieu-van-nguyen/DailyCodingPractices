"""
This problem was asked by Palantir.

In academia, the h-index is a metric used to calculate the impact of a
researcher's papers. It is calculated as follows:

A researcher has index h if at least h of her N papers have h citations
each. If there are multiple h satisfying this formula, the maximum is
chosen.

For example, suppose N = 5, and the respective citations of each paper
are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
has 3 papers with at least 3 citations.

Given a list of paper citations of a researcher, calculate their h-index

This problem was asked by Google.

The h-index is a metric used to measure the impact and productivity of a scientist or researcher.

A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.

Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.

For example, if the array was:

[4, 0, 0, 2, 3]
This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively. 

The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.

(The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)
"""


def h_index(citations):
    """
    Counting sort. The h-index can never exceed N, the number of papers,
    so any citation count above N may be treated as N. Count how many
    papers have each (capped) citation total, then walk h downwards from N
    keeping a running total of papers with at least h citations; the first
    h where that total reaches h is the answer. Following the prompt's
    wording ("at least h citations each"), the answer is the largest such h
    and is 0 when no paper has a citation.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    n = len(citations)
    buckets = [0] * (n + 1)
    for count in citations:
        buckets[min(max(count, 0), n)] += 1

    papers_with_at_least = 0
    for h in range(n, 0, -1):
        papers_with_at_least += buckets[h]
        if papers_with_at_least >= h:
            return h
    return 0


def h_index_brute_force(citations):
    """Independent oracle: test every h from N down to 1 against the definition."""
    for h in range(len(citations), 0, -1):
        if sum(1 for c in citations if c >= h) >= h:
            return h
    return 0


def h_index_by_definition(citations):
    """Independent oracle for the second prompt: the largest h for which some h papers have at least h citations each and the other N - h have at most h."""
    ordered = sorted(citations, reverse=True)
    n = len(ordered)
    for h in range(n, -1, -1):
        if all(c >= h for c in ordered[:h]) and all(c <= h for c in ordered[h:]):
            return h
    return 0


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([4, 3, 0, 1, 5], 3),
        ([], 0),
        ([0], 0),
        ([0, 0, 0], 0),
        ([1], 1),
        ([100], 1),                    # one paper can give at most h = 1
        ([3, 3, 3], 3),
        ([10, 8, 5, 4, 3], 4),
        ([25, 8, 5, 3, 3], 3),
        ([1, 1, 1, 1], 1),
        ([5, 5, 5, 5, 5], 5),
    ]

    test_number = 0
    for citations, expected in test_cases:
        test_number += 1
        snapshot = list(citations)
        result = h_index(citations)
        print(f"Test {test_number}: {'PASS' if result == expected and citations == snapshot else 'FAIL'} | citations={citations} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(61)
    bad = []
    for _ in range(500):
        citations = [rng.randint(0, 12) for _ in range(rng.randint(0, 12))]
        if h_index(citations) != h_index_brute_force(citations):
            bad.append(citations)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random lists match the definition checked directly | Bad: {bad[:2]}")

    # --- second prompt: the definition with the "no more than h" clause ---
    import random

    result = h_index([4, 0, 0, 2, 3])
    print(f"Test {test_number + 1}: {'PASS' if result == 2 == h_index_by_definition([4, 0, 0, 2, 3]) else 'FAIL'} | second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: {result}")

    rng = random.Random(375)
    bad = []
    for _ in range(3000):
        citations = [rng.randint(0, 9) for _ in range(rng.randint(0, 10))]
        if h_index(citations) != h_index_by_definition(citations):
            bad.append(citations)
    test_number += 2
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 3000 seeded random citation lists: h_index equals the largest h satisfying both clauses of the definition | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
