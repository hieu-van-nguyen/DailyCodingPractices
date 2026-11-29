"""
This problem was asked by Google.

You are given a set of synonyms, such as (big, large) and (eat, consume).

Using this set, determine if two sentences with the same number of words
are equivalent.

For example, the following two sentences are equivalent:

"He wants to eat food."
"He wants to consume food."
Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
consider the case of (coach, bus) and (coach, teacher).

Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
c)?
"""

import re


def words_of(sentence):
    """Lower-cased words of a sentence; punctuation is dropped ("food." is "food")."""
    return re.findall(r"[a-z0-9']+", sentence.lower())


def _pairs(synonyms):
    return {frozenset((a.lower(), b.lower())) for a, b in synonyms}


def equivalent(first, second, synonyms):
    """
    Two sentences are equivalent when they have the same number of words
    and, position by position, the two words are identical or are listed
    together as a synonym pair. Synonymy here is NOT transitive: with
    (coach, bus) and (coach, teacher), "bus" and "teacher" are not
    synonyms of each other, so only the listed pairs count. The pairs are
    kept in a set of unordered pairs so each check is O(1), and the
    relation is symmetric ((a, b) also means (b, a)). Case and punctuation
    are ignored.

    Time Complexity: O(S + n), S = number of synonym pairs, n = words
    Space Complexity: O(S)
    """
    pairs = _pairs(synonyms)
    a, b = words_of(first), words_of(second)
    return len(a) == len(b) and all(x == y or frozenset((x, y)) in pairs for x, y in zip(a, b))


class _UnionFind:
    def __init__(self):
        self.parent = {}

    def find(self, item):
        self.parent.setdefault(item, item)
        root = item
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[item] != root:
            self.parent[item], item = root, self.parent[item]
        return root

    def union(self, a, b):
        self.parent[self.find(a)] = self.find(b)


def equivalent_transitive(first, second, synonyms):
    """
    The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an
    equivalence relation, so words fall into groups of mutual synonyms. A
    union-find structure merges the words of every pair into one group
    (near-constant time per operation, no graph search needed), and two
    words match when they have the same group representative. Everything
    else is as above.

    Time Complexity: O((S + n) * alpha)
    Space Complexity: O(S)
    """
    groups = _UnionFind()
    for a, b in synonyms:
        groups.union(a.lower(), b.lower())
    x_words, y_words = words_of(first), words_of(second)
    return len(x_words) == len(y_words) and all(x == y or groups.find(x) == groups.find(y) for x, y in zip(x_words, y_words))


def equivalent_by_graph_search(first, second, synonyms, transitive):
    """Independent oracle: build the synonym graph and either look at direct neighbours or search for a path."""
    graph = {}
    for a, b in synonyms:
        graph.setdefault(a.lower(), set()).add(b.lower())
        graph.setdefault(b.lower(), set()).add(a.lower())

    def related(x, y):
        if x == y:
            return True
        if not transitive:
            return y in graph.get(x, ())
        seen, stack = {x}, [x]
        while stack:
            for neighbour in graph.get(stack.pop(), ()):
                if neighbour == y:
                    return True
                if neighbour not in seen:
                    seen.add(neighbour)
                    stack.append(neighbour)
        return False

    a, b = words_of(first), words_of(second)
    return len(a) == len(b) and all(related(x, y) for x, y in zip(a, b))


# --- Test Suite ---

def run_tests():
    synonyms = [("big", "large"), ("eat", "consume")]
    first, second = "He wants to eat food.", "He wants to consume food."
    print(f"Test 1: {'PASS' if equivalent(first, second, synonyms) is True else 'FAIL'} | prompt example: eat / consume | Expected: True")
    print(f"Test 2: {'PASS' if equivalent(second, first, synonyms) is True else 'FAIL'} | the relation is symmetric")
    print(f"Test 3: {'PASS' if equivalent('A big dog.', 'A large dog.', synonyms) and not equivalent('A big dog.', 'A tiny dog.', synonyms) else 'FAIL'} | big / large works, big / tiny does not")
    print(f"Test 4: {'PASS' if not equivalent('He eats', 'He eats food', synonyms) else 'FAIL'} | different numbers of words are never equivalent")
    print(f"Test 5: {'PASS' if equivalent('The BIG one!', 'the Large ONE', synonyms) else 'FAIL'} | case and punctuation are ignored")
    print(f"Test 6: {'PASS' if equivalent('same words', 'same words', []) and equivalent('', '', []) else 'FAIL'} | identical sentences need no synonyms; two empty sentences match")

    coach = [("coach", "bus"), ("coach", "teacher")]
    direct = equivalent("take the bus", "take the teacher", coach)
    transitive = equivalent_transitive("take the bus", "take the teacher", coach)
    print(f"Test 7: {'PASS' if direct is False and transitive is True else 'FAIL'} | the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up")
    print(f"Test 8: {'PASS' if equivalent('a coach', 'a bus', coach) and equivalent('a coach', 'a teacher', coach) and equivalent_transitive('a bus', 'a coach', coach) else 'FAIL'} | the listed pairs themselves work in both versions")

    chain = [("a", "b"), ("b", "c"), ("c", "d")]
    print(f"Test 9: {'PASS' if equivalent_transitive('a', 'd', chain) and not equivalent('a', 'd', chain) else 'FAIL'} | a chain a-b-c-d links a and d only in the transitive version")

    import random
    rng = random.Random(152)
    vocabulary = [f"w{i}" for i in range(8)]
    bad = []
    for _ in range(1500):
        pairs = [tuple(rng.sample(vocabulary, 2)) for _ in range(rng.randint(0, 6))]
        s1 = " ".join(rng.choice(vocabulary) for _ in range(rng.randint(0, 3)))
        s2 = " ".join(rng.choice(vocabulary) for _ in range(rng.randint(0, 3)))
        if (equivalent(s1, s2, pairs) != equivalent_by_graph_search(s1, s2, pairs, False)
                or equivalent_transitive(s1, s2, pairs) != equivalent_by_graph_search(s1, s2, pairs, True)):
            bad.append((s1, s2, pairs))
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
