r"""
This problem was asked by Zillow.

A ternary search tree is a trie-like data structure where each node may
have up to three children. Here is an example which represents the words
code, cob, be, ax, war, and we.

       c
    /  |  \
   b   o   w
 / |   |   |
a  e   d   a
|    / |   | \
x   b  e   r  e

The tree is structured according to the following rules:

- left child nodes link to words lexicographically earlier than the parent
  prefix
- right child nodes link to words lexicographically later than the parent
  prefix
- middle child nodes continue the current word

For instance, since code is the first word inserted in the tree, and cob
lexicographically precedes cod, cob is represented as a left child
extending from cod.

Implement insertion and search functions for a ternary search tree.
"""


class _Node:
    __slots__ = ("char", "left", "middle", "right", "is_word")

    def __init__(self, char):
        self.char = char
        self.left = self.middle = self.right = None
        self.is_word = False


class TernarySearchTree:
    """
    Each node holds ONE character and three links. While matching a word,
    compare its current character with the node's: smaller goes to the
    LEFT link, larger to the RIGHT link (both stay on the same character
    position of the word, just trying a different sibling), and equal
    follows the MIDDLE link to the next character. A node marked
    `is_word` ends a stored word, which is how "be" and "bed" can both
    live on the same path.

    The shape depends on insertion order, exactly as in the prompt, where
    code goes in first so its letters form the central spine and the later
    words hang off it (cob branches left from the 'd' of "cod"). Everything
    is iterative, so long words cannot hit the recursion limit.

    Words must be non-empty strings (ValueError otherwise). Insertion is
    idempotent. n = number of words, L = word length:
    insert / search / starts_with: O(L + depth of sibling chains), O(log n + L)
    on average for random insertion order, O(n * L) worst case.
    """

    def __init__(self):
        self.root = None
        self.size = 0

    @staticmethod
    def _check(word):
        if not isinstance(word, str) or not word:
            raise ValueError("a word must be a non-empty string")

    def insert(self, word):
        """Adds `word`; returns True if it was new, False if it was already stored."""
        self._check(word)
        if self.root is None:
            self.root = _Node(word[0])
        node, index = self.root, 0
        while True:
            char = word[index]
            if char < node.char:
                if node.left is None:
                    node.left = _Node(char)
                node = node.left
            elif char > node.char:
                if node.right is None:
                    node.right = _Node(char)
                node = node.right
            else:
                if index == len(word) - 1:
                    new = not node.is_word
                    node.is_word = True
                    self.size += new
                    return new
                index += 1
                if node.middle is None:
                    node.middle = _Node(word[index])
                node = node.middle

    def _find(self, text):
        """The node reached after matching all of `text`, or None."""
        node, index = self.root, 0
        while node is not None:
            char = text[index]
            if char < node.char:
                node = node.left
            elif char > node.char:
                node = node.right
            elif index == len(text) - 1:
                return node
            else:
                index += 1
                node = node.middle
        return None

    def search(self, word):
        """True if exactly `word` was inserted (a mere prefix of a stored word does not count)."""
        if not isinstance(word, str) or not word:
            return False
        node = self._find(word)
        return node is not None and node.is_word

    __contains__ = search

    def starts_with(self, prefix):
        """All stored words beginning with `prefix`, in alphabetical order (the empty prefix lists everything)."""
        if not prefix:
            start, base = self.root, ""
            words = []
        else:
            node = self._find(prefix)
            if node is None:
                return []
            words = [prefix] if node.is_word else []
            start, base = node.middle, prefix
        stack = [(start, base, "visit")]
        # in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
        out = []
        while stack:
            node, prefix_text, state = stack.pop()
            if node is None:
                continue
            if state == "visit":
                stack.append((node.right, prefix_text, "visit"))
                stack.append((node.middle, prefix_text + node.char, "visit"))
                if node.is_word:
                    stack.append((node, prefix_text + node.char, "emit"))
                stack.append((node.left, prefix_text, "visit"))
            else:
                out.append(prefix_text)
        return words + out


# --- Test Suite ---

def run_tests():
    tree = TernarySearchTree()
    inserted = [tree.insert(w) for w in ("code", "cob", "be", "ax", "war", "we")]
    print(f"Test 1: {'PASS' if all(inserted) and tree.size == 6 else 'FAIL'} | the prompt's six words are all inserted as new")

    print(f"Test 2: {'PASS' if all(tree.search(w) for w in ('code', 'cob', 'be', 'ax', 'war', 'we')) else 'FAIL'} | every inserted word is found")
    absent = ["co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"]
    print(f"Test 3: {'PASS' if not any(tree.search(w) for w in absent) else 'FAIL'} | prefixes and unrelated words are not found | Wrongly found: {[w for w in absent if tree.search(w)]}")

    root = tree.root
    shape_ok = (root.char == 'c' and root.left.char == 'b' and root.right.char == 'w' and root.middle.char == 'o'
                and root.left.left.char == 'a' and root.left.middle.char == 'e' and root.left.left.middle.char == 'x'
                and root.middle.middle.char == 'd' and root.middle.middle.left.char == 'b'
                and root.middle.middle.middle.char == 'e' and root.right.middle.char == 'a'
                and root.right.middle.middle.char == 'r' and root.right.middle.right.char == 'e')
    print(f"Test 4: {'PASS' if shape_ok else 'FAIL'} | the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT of the d in cod; 'we' is the RIGHT sibling of the a in war)")

    print(f"Test 5: {'PASS' if tree.insert('code') is False and tree.size == 6 else 'FAIL'} | inserting a word again is a no-op that reports False")
    tree.insert("codes")
    tree.insert("co")
    print(f"Test 6: {'PASS' if tree.search('co') and tree.search('code') and tree.search('codes') and not tree.search('cod') and tree.size == 8 else 'FAIL'} | words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still absent")

    print(f"Test 7: {'PASS' if tree.starts_with('co') == ['co', 'cob', 'code', 'codes'] and tree.starts_with('w') == ['war', 'we'] and tree.starts_with('zz') == [] else 'FAIL'} | prefix listing in alphabetical order | Got: {tree.starts_with('co')}")
    print(f"Test 8: {'PASS' if tree.starts_with('') == sorted(['code', 'cob', 'be', 'ax', 'war', 'we', 'codes', 'co']) else 'FAIL'} | the empty prefix lists every word, sorted")

    errors = []
    for bad in ("", None, 5):
        try:
            tree.insert(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 9: {'PASS' if not errors and tree.search('') is False and TernarySearchTree().search('x') is False else 'FAIL'} | empty and non-string words raise ValueError on insert; searching an empty tree or for '' is just False")

    import random
    rng = random.Random(155)
    bad = []
    for _ in range(300):
        words = ["".join(rng.choice("abc") for _ in range(rng.randint(1, 5))) for _ in range(rng.randint(0, 25))]
        tree = TernarySearchTree()
        for word in words:
            tree.insert(word)
        stored = set(words)
        probes = ["".join(rng.choice("abc") for _ in range(rng.randint(1, 6))) for _ in range(40)]
        prefix = rng.choice(probes)
        if (tree.size != len(stored) or any(tree.search(p) != (p in stored) for p in probes)
                or tree.starts_with("") != sorted(stored) or tree.starts_with(prefix) != sorted(w for w in stored if w.startswith(prefix))):
            bad.append(words)
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 300 seeded random dictionaries: size, search, prefix listing and full listing all match a plain Python set | Bad: {bad[:1]}")

    tree = TernarySearchTree()
    long_word = "a" * 50_000
    tree.insert(long_word)
    print(f"Test 11: {'PASS' if tree.search(long_word) and not tree.search('a' * 49_999) else 'FAIL'} | a 50000-letter word (no recursion)")


if __name__ == "__main__":
    run_tests()
