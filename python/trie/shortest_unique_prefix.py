"""
This problem was asked by Square.

Given a list of words, return the shortest unique prefix of each word.
For example, given the list:

dog
cat
apple
apricot
fish

Return the list:

d
c
app
apr
f
"""


class _Node:
    def __init__(self):
        self.children = {}
        self.pass_count = 0      # how many words go through this node


def shortest_unique_prefixes(words):
    """
    Insert every word into a trie, counting how many words pass through
    each node. The shortest unique prefix of a word is the path up to and
    including the first node that only that word passes through
    (pass_count == 1).

    If no such node exists -- the word is a prefix of another word (e.g.
    "app" next to "apple") or appears twice -- it cannot be told apart by
    any proper prefix, so the whole word is returned.

    Time Complexity: O(total characters)
    Space Complexity: O(total characters)
    """
    root = _Node()
    for word in words:
        node = root
        for ch in word:
            node = node.children.setdefault(ch, _Node())
            node.pass_count += 1

    prefixes = []
    for word in words:
        node = root
        end = len(word)
        for i, ch in enumerate(word):
            node = node.children[ch]
            if node.pass_count == 1:
                end = i + 1
                break
        prefixes.append(word[:end])
    return prefixes


# --- Test Suite ---

def run_tests():
    test_cases = [
        (["dog", "cat", "apple", "apricot", "fish"], ["d", "c", "app", "apr", "f"]),
        ([], []),
        (["solo"], ["s"]),
        (["abc", "abd"], ["abc", "abd"]),                # differ only at the last letter
        (["app", "apple"], ["app", "appl"]),             # a word that is a prefix of another keeps all of itself
        (["same", "same"], ["same", "same"]),            # duplicates can't be told apart
        (["a", "b", "c"], ["a", "b", "c"]),
        (["zebra", "zoo", "zen"], ["zeb", "zo", "zen"]),
    ]

    for i, (words, expected) in enumerate(test_cases, 1):
        snapshot = list(words)
        result = shortest_unique_prefixes(words)
        ok = result == expected and words == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | words={words} | Expected: {expected}, Got: {result}")

    # Every returned prefix of a non-nested, non-duplicate word must
    # really be unique: no other word starts with it.
    words = ["dog", "cat", "apple", "apricot", "fish", "dove"]
    prefixes = shortest_unique_prefixes(words)
    unique = all(sum(other.startswith(p) for other in words) == 1 for p in prefixes)
    shortest = all(len(p) == 1 or sum(other.startswith(p[:-1]) for other in words) > 1 for p in prefixes)
    print(f"Test {len(test_cases) + 1}: {'PASS' if unique and shortest else 'FAIL'} | prefixes are unique and one letter shorter would not be | Got: {prefixes}")


if __name__ == "__main__":
    run_tests()
