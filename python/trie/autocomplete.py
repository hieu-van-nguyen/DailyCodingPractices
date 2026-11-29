"""
This problem was asked by Twitter.

Implement an autocomplete system. That is, given a query string s and a set
of all possible query strings, return all strings in the set that have s as
a prefix.

For example, given the query string de and the set of strings
[dog, deer, deal], return [deer, deal].

Hint: Try preprocessing the dictionary into a more efficient data structure
to speed up queries.
"""


class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_word = False


class Autocomplete:
    """
    Preprocesses the dictionary into a trie so a query only needs to walk
    down len(prefix) characters and then collect everything below that
    node, instead of scanning every word.

    Time Complexity: build O(total characters); query O(p + m) where p is
    the prefix length and m is the number of characters in all matches.
    Space Complexity: O(total characters) for the trie.
    """

    def __init__(self, words=None):
        self.root = TrieNode()
        for word in words or []:
            self.add(word)

    def add(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
        node.is_word = True

    def query(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node.children:
                return []
            node = node.children[ch]

        matches = []
        self._collect(node, prefix, matches)
        return matches

    def _collect(self, node, path, matches):
        if node.is_word:
            matches.append(path)
        for ch, child in node.children.items():
            self._collect(child, path + ch, matches)


# --- Test Suite ---

def run_tests():
    words = ["dog", "deer", "deal"]
    ac = Autocomplete(words)

    test_cases = [
        ("de", ["deal", "deer"]),
        ("d", ["deal", "deer", "dog"]),
        ("dog", ["dog"]),
        ("cat", []),         # no matches
        ("", ["deal", "deer", "dog"]),  # empty prefix matches everything
    ]

    for i, (prefix, expected) in enumerate(test_cases, 1):
        result = sorted(ac.query(prefix))
        status = "PASS" if result == sorted(expected) else "FAIL"
        print(f"Test {i}: {status} | Prefix: {prefix!r} | Expected: {sorted(expected)}, Got: {result}")


if __name__ == "__main__":
    run_tests()
