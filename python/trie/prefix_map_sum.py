"""
This problem was asked by Google.

Implement a PrefixMapSum class with the following methods:

- insert(key: str, value: int): Set a given key's value in the map. If
  the key already exists, overwrite the value.
- sum(prefix: str): Return the sum of all values of keys that begin with
  a given prefix.

For example, you should be able to run the following code:

mapsum.insert("columnar", 3)
assert mapsum.sum("col") == 3

mapsum.insert("column", 2)
assert mapsum.sum("col") == 5
"""


class PrefixMapSum:
    """
    A trie in which every node stores the running total of the values of
    all keys passing through it, so sum(prefix) is a walk down the prefix
    followed by one read. Overwriting a key adds only the difference
    between the new and old value to each node on its path, and a separate
    dict remembers the current value of every key.

    insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
    """

    class _Node:
        __slots__ = ("children", "total")

        def __init__(self):
            self.children = {}
            self.total = 0

    def __init__(self):
        self._root = self._Node()
        self._values = {}

    def insert(self, key, value):
        delta = value - self._values.get(key, 0)
        self._values[key] = value
        node = self._root
        node.total += delta
        for char in key:
            node = node.children.setdefault(char, self._Node())
            node.total += delta

    def sum(self, prefix):
        """Sum of the values of every key starting with `prefix` (0 if none; "" means all keys)."""
        node = self._root
        for char in prefix:
            node = node.children.get(char)
            if node is None:
                return 0
        return node.total


# --- Test Suite ---

def run_tests():
    mapsum = PrefixMapSum()
    mapsum.insert("columnar", 3)
    ok = mapsum.sum("col") == 3
    mapsum.insert("column", 2)
    ok = ok and mapsum.sum("col") == 5
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | prompt example: 3, then 5")

    mapsum.insert("columnar", 10)
    ok = mapsum.sum("col") == 12 and mapsum.sum("columnar") == 10
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | overwriting a key replaces its value rather than adding | Got: {mapsum.sum('col')}")

    ok = mapsum.sum("x") == 0 and mapsum.sum("columnarx") == 0
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | unknown prefixes sum to 0")

    print(f"Test 4: {'PASS' if mapsum.sum('') == 12 else 'FAIL'} | the empty prefix covers every key | Got: {mapsum.sum('')}")

    fresh = PrefixMapSum()
    fresh.insert("a", 5)
    fresh.insert("ab", -2)
    fresh.insert("abc", 4)
    ok = fresh.sum("a") == 7 and fresh.sum("ab") == 2 and fresh.sum("abc") == 4
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | nested keys and negative values | Got: {fresh.sum('a')}, {fresh.sum('ab')}, {fresh.sum('abc')}")

    fresh.insert("a", 0)
    ok = fresh.sum("a") == 2 and fresh.sum("") == 2
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | overwriting with 0 removes the contribution | Got: {fresh.sum('a')}")

    import random
    rng = random.Random(52)
    mapsum, reference, bad = PrefixMapSum(), {}, []
    for _ in range(2000):
        if rng.random() < 0.6:
            key = "".join(rng.choice("abc") for _ in range(rng.randint(1, 4)))
            value = rng.randint(-5, 9)
            mapsum.insert(key, value)
            reference[key] = value
        else:
            prefix = "".join(rng.choice("abc") for _ in range(rng.randint(0, 3)))
            expected = sum(v for k, v in reference.items() if k.startswith(prefix))
            if mapsum.sum(prefix) != expected:
                bad.append(prefix)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 2000 seeded random operations match a plain dict scan | Bad: {bad[:3]}")


if __name__ == "__main__":
    run_tests()
