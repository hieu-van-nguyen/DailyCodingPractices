"""
This problem was asked by Microsoft.

You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.

For example, given the following jobs (there is no guarantee that jobs will be sorted):

```python
[(0, 6),
(1, 4),
(3, 5),
(3, 8),
(4, 7),
(5, 9),
(6, 10),
(8, 11)]
```

Return:

```python
[(1, 4),
(4, 7),
(8, 11)]
```
"""


def max_compatible_jobs(jobs):
    """
    Activity selection, solved greedily: always take the job that FINISHES
    first among those compatible with what has been chosen, because that
    leaves the most room for the rest (an exchange argument: replacing the
    first job of any optimal schedule by the earliest-finishing one never
    makes it worse).
      1. Sort jobs by end time (ties by start time).
      2. Scan; take a job if it starts at or after the end of the last job taken.
    Jobs that merely touch (one ends at 4, the next starts at 4) do not
    overlap, so they are compatible: (1, 4) and (4, 7) both fit, as in the
    prompt. The result is listed in time order. A job with start after end
    raises ValueError. Several optimal subsets can exist; this returns the
    one the greedy rule gives (for the prompt it is exactly the prompt's).

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    for start, end in jobs:
        if start > end:
            raise ValueError(f"job ({start}, {end}) ends before it starts")
    chosen = []
    last_end = None
    for start, end in sorted(jobs, key=lambda job: (job[1], job[0])):
        if last_end is None or start >= last_end:
            chosen.append((start, end))
            last_end = end
    return chosen


def max_compatible_count_by_dp(jobs):
    """Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the next job that starts after it ends'."""
    from functools import lru_cache
    ordered = sorted(jobs)

    @lru_cache(maxsize=None)
    def best(index, free_from):
        if index == len(ordered):
            return 0
        start, end = ordered[index]
        result = best(index + 1, free_from)
        if start >= free_from:
            result = max(result, 1 + best(index + 1, end))
        return result

    return best(0, float("-inf"))


def are_compatible(jobs):
    ordered = sorted(jobs)
    return all(a_end <= b_start for (_, a_end), (b_start, _) in zip(ordered, ordered[1:]))


# --- Test Suite ---

def run_tests():
    import random

    jobs = [(0, 6), (1, 4), (3, 5), (3, 8), (4, 7), (5, 9), (6, 10), (8, 11)]
    result = max_compatible_jobs(jobs)
    print(f"Test 1: {'PASS' if result == [(1, 4), (4, 7), (8, 11)] else 'FAIL'} | prompt example | Got: {result}")

    shuffled = jobs[:]
    random.Random(5).shuffle(shuffled)
    print(f"Test 2: {'PASS' if max_compatible_jobs(shuffled) == result else 'FAIL'} | the order of the input does not matter")

    test_cases = [([], []), ([(1, 2)], [(1, 2)]), ([(1, 5), (2, 3), (4, 6)], [(2, 3), (4, 6)]), ([(1, 3), (3, 5)], [(1, 3), (3, 5)]),
                  ([(1, 10), (2, 3), (4, 5), (6, 7)], [(2, 3), (4, 5), (6, 7)]), ([(1, 4), (2, 5), (3, 6)], [(1, 4)]), ([(2, 2), (2, 2)], [(2, 2), (2, 2)]),
                  ([(0, 100)], [(0, 100)])]
    test_number = 2
    for items, expected in test_cases:
        test_number += 1
        result = max_compatible_jobs(items)
        print(f"Test {test_number}: {'PASS' if result == expected and len(result) == max_compatible_count_by_dp(items) else 'FAIL'} | {items} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        max_compatible_jobs([(5, 1)])
        ok = False
    except ValueError:
        ok = True
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | a job that ends before it starts raises ValueError")

    test_number += 1
    rng = random.Random(197)
    bad = []
    for _ in range(1500):
        items = []
        for _ in range(rng.randint(0, 10)):
            start = rng.randint(0, 20)
            items.append((start, start + rng.randint(0, 8)))
        chosen = max_compatible_jobs(items)
        remaining = list(items)
        subset_ok = True
        for job in chosen:
            if job in remaining:
                remaining.remove(job)
            else:
                subset_ok = False
        if not subset_ok or not are_compatible(chosen) or len(chosen) != max_compatible_count_by_dp(items):
            bad.append(items)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the DP optimum | Bad: {bad[:1]}")

    test_number += 1
    items = [(i, i + 3) for i in range(0, 300_000)]
    print(f"Test {test_number}: {'PASS' if len(max_compatible_jobs(items)) == 100_000 else 'FAIL'} | 300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken")


if __name__ == "__main__":
    run_tests()
