"""
This problem was asked by Dropbox.

Given a list of words, determine whether the words can be chained to form
a circle. A word X can be placed in front of another word Y in a circle if
the last character of X is same as the first character of Y.

For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
form the following circle: chair --> racket --> touch --> height --> tunic
--> chair
"""

from collections import defaultdict


def word_circle(words):
    """
    Model every word as a directed edge from its first letter to its last
    letter. Chaining all the words into a circle is then an Eulerian
    circuit: a closed walk that uses every edge exactly once. Such a
    circuit exists exactly when
      1. every letter has as many words starting with it as ending with it
         (in-degree equals out-degree), and
      2. all the words are connected to one another through shared letters.
    When both hold, Hierholzer's algorithm builds the circuit: walk along
    unused edges until stuck (back at the start, because degrees balance),
    and splice in sub-loops while backing out.

    Returns the words in circle order (the last word's final letter equals
    the first word's first letter), or None if no circle exists. The
    circle starts with the first word of the input. An empty list returns
    None (there is nothing to form a circle with), and an empty string in
    the list raises ValueError.

    Time Complexity: O(n) edges and letters
    Space Complexity: O(n)
    """
    if any(not word for word in words):
        raise ValueError("words must not be empty")
    if not words:
        return None

    balance = defaultdict(int)
    adjacent = defaultdict(list)
    for index, word in enumerate(words):
        balance[word[0]] += 1
        balance[word[-1]] -= 1
        adjacent[word[0]].append(index)
    if any(balance.values()):
        return None

    stack = [(words[0][0], None)]
    circuit = []
    while stack:
        letter, via = stack[-1]
        if adjacent[letter]:
            index = adjacent[letter].pop()
            stack.append((words[index][-1], index))
        else:
            stack.pop()
            if via is not None:
                circuit.append(via)

    if len(circuit) != len(words):
        return None                              # some words are not connected to the rest
    circuit.reverse()
    return [words[i] for i in circuit]


def can_form_circle(words):
    return word_circle(words) is not None


def can_form_circle_brute_force(words):
    """Independent oracle: try every ordering of the words and test the circle condition."""
    from itertools import permutations
    if not words:
        return False
    return any(all(order[i][-1] == order[(i + 1) % len(order)][0] for i in range(len(order)))
               for order in permutations(words))


# --- Test Suite ---

def run_tests():
    def is_valid_circle(words, circle):
        return (sorted(circle) == sorted(words)
                and all(circle[i][-1] == circle[(i + 1) % len(circle)][0] for i in range(len(circle))))

    words = ["chair", "height", "racket", "touch", "tunic"]
    circle = word_circle(words)
    ok = circle is not None and is_valid_circle(words, circle) and circle[0] == "chair"
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | prompt example | Got: {circle}")

    print(f"Test 2: {'PASS' if word_circle(['ab', 'bc', 'cd']) is None else 'FAIL'} | a chain that does not close | Expected: None")
    print(f"Test 3: {'PASS' if word_circle(['ab', 'bc', 'ca']) is not None else 'FAIL'} | a triangle of letters | Expected: a circle")
    print(f"Test 4: {'PASS' if word_circle(['aba']) == ['aba'] else 'FAIL'} | a word that starts and ends with the same letter is a circle by itself")
    print(f"Test 5: {'PASS' if word_circle(['ab']) is None else 'FAIL'} | a lone word with different ends | Expected: None")
    print(f"Test 6: {'PASS' if word_circle([]) is None else 'FAIL'} | empty list | Expected: None")

    # Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
    print(f"Test 7: {'PASS' if word_circle(['ab', 'ba', 'cd', 'dc']) is None else 'FAIL'} | balanced degrees but disconnected | Expected: None")

    words = ["ab", "ba", "ab", "ba"]
    circle = word_circle(words)
    print(f"Test 8: {'PASS' if circle is not None and is_valid_circle(words, circle) else 'FAIL'} | repeated words are used once each | Got: {circle}")

    # A figure of eight: two loops sharing the letter 'a' must be spliced together.
    words = ["ab", "ba", "ac", "ca"]
    circle = word_circle(words)
    print(f"Test 9: {'PASS' if circle is not None and is_valid_circle(words, circle) else 'FAIL'} | two loops through one letter are spliced into one circle | Got: {circle}")

    try:
        word_circle(["ab", ""])
        print("Test 10: FAIL | empty word | Expected: ValueError")
    except ValueError:
        print("Test 10: PASS | empty word raises ValueError")

    import random
    rng = random.Random(65)
    bad, outcomes = [], set()
    for _ in range(500):
        words = ["".join(rng.choice("abc") for _ in range(rng.randint(1, 3))) for _ in range(rng.randint(0, 6))]
        circle = word_circle(words)
        outcomes.add(circle is not None)
        if (circle is not None) != can_form_circle_brute_force(words) or (circle is not None and not is_valid_circle(words, circle)):
            bad.append(words)
    ok = not bad and outcomes == {True, False}
    print(f"Test 11: {'PASS' if ok else 'FAIL'} | 500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
