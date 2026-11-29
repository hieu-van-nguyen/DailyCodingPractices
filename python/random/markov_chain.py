"""
This problem was asked by Google.

You are given a starting state start, a list of transition probabilities
for a Markov chain, and a number of steps num_steps. Run the Markov chain
starting from start for num_steps and compute the number of times we
visited each state.

For example, given the starting state a, number of steps 5000, and the
following transition probabilities:

[
  ('a', 'a', 0.9),
  ('a', 'b', 0.075),
  ('a', 'c', 0.025),
  ('b', 'a', 0.15),
  ('b', 'b', 0.8),
  ('b', 'c', 0.05),
  ('c', 'a', 0.25),
  ('c', 'b', 0.25),
  ('c', 'c', 0.5)
]

One instance of running this Markov chain might produce
{ 'a': 3012, 'b': 1656, 'c': 332 }.
"""

import bisect
import random
from collections import Counter

EXAMPLE_TRANSITIONS = [
    ('a', 'a', 0.9), ('a', 'b', 0.075), ('a', 'c', 0.025),
    ('b', 'a', 0.15), ('b', 'b', 0.8), ('b', 'c', 0.05),
    ('c', 'a', 0.25), ('c', 'b', 0.25), ('c', 'c', 0.5),
]


def run_markov_chain(start, transitions, num_steps, uniform=random.random):
    """
    Counts visits to each state over `num_steps` states, in the same
    sense as the prompt's example (whose counts sum to num_steps): the
    starting state is the first visit and each of the remaining
    num_steps - 1 transitions adds one more. So the counts always sum to
    exactly num_steps (num_steps = 0 gives {}).

    Each state's outgoing probabilities are turned into a cumulative
    table once, and every step is a binary search of one uniform draw
    in [0, 1) -- the same technique as `weighted_random_choice.py`.
    `uniform` is injectable for deterministic tests.

    Raises ValueError if some state's outgoing probabilities don't sum
    to 1, or the walk reaches a state with no outgoing transitions.

    Time Complexity: O(num_steps * log k), k = outgoing edges per state
    Space Complexity: O(number of transitions)
    """
    table = {}
    for source, target, probability in transitions:
        targets, cumulative = table.setdefault(source, ([], []))
        targets.append(target)
        cumulative.append((cumulative[-1] if cumulative else 0.0) + probability)

    for source, (_, cumulative) in table.items():
        if abs(cumulative[-1] - 1.0) > 1e-9:
            raise ValueError(f"probabilities leaving {source!r} must sum to 1")

    visits = Counter()
    state = start
    for step in range(num_steps):
        visits[state] += 1
        if step == num_steps - 1:
            break
        if state not in table:
            raise ValueError(f"state {state!r} has no outgoing transitions")
        targets, cumulative = table[state]
        index = bisect.bisect_right(cumulative, uniform())
        state = targets[min(index, len(targets) - 1)]
    return dict(visits)


# --- Test Suite ---

def run_tests():
    def draws(*values):
        it = iter(values)
        return lambda: next(it)

    # Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
    # from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
    # Visits: a, b, a, c, c.
    result = run_markov_chain('a', EXAMPLE_TRANSITIONS, 5, uniform=draws(0.95, 0.0, 0.99, 0.5))
    print(f"Test 1: {'PASS' if result == {'a': 2, 'b': 1, 'c': 2} else 'FAIL'} | deterministic walk a,b,a,c,c | Expected: {{'a': 2, 'b': 1, 'c': 2}}, Got: {result}")

    # An absorbing state keeps the walk in place.
    absorbing = [('a', 'b', 1.0), ('b', 'b', 1.0)]
    result = run_markov_chain('a', absorbing, 5, uniform=lambda: 0.3)
    print(f"Test 2: {'PASS' if result == {'a': 1, 'b': 4} else 'FAIL'} | absorbing state | Expected: {{'a': 1, 'b': 4}}, Got: {result}")

    result = run_markov_chain('a', EXAMPLE_TRANSITIONS, 1)
    print(f"Test 3: {'PASS' if result == {'a': 1} else 'FAIL'} | one step visits only the start | Got: {result}")
    print(f"Test 4: {'PASS' if run_markov_chain('a', EXAMPLE_TRANSITIONS, 0) == {} else 'FAIL'} | zero steps")

    # Seeded live run: only hard invariants -- counts sum to num_steps and
    # every visited state belongs to the chain. No frequency assertions.
    rng = random.Random(2026)
    result = run_markov_chain('a', EXAMPLE_TRANSITIONS, 5000, uniform=rng.random)
    ok = sum(result.values()) == 5000 and set(result) <= {'a', 'b', 'c'} and result['a'] >= 1
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | seeded 5000-step run: counts sum to 5000, states within the chain | Got: {result}")

    for name, call in (
        ("probabilities don't sum to 1", lambda: run_markov_chain('a', [('a', 'a', 0.5)], 3)),
        ("dead-end state", lambda: run_markov_chain('a', [('a', 'z', 1.0)], 3, uniform=lambda: 0.1)),
    ):
        try:
            call()
            print(f"Test 6: FAIL | {name} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test 6: PASS | {name} raises ValueError")


if __name__ == "__main__":
    run_tests()
