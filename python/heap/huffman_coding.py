r"""
This problem was asked by Amazon.

Huffman coding is a method of encoding characters based on their
frequency. Each letter is assigned a variable-length binary string, such
as 0101 or 111110, where shorter lengths correspond to more common
letters. To accomplish this, a binary tree is built such that the path
from the root to any leaf uniquely maps to a character. When traversing
the path, descending to a left child corresponds to a 0 in the prefix,
while descending right corresponds to 1.

Here is an example tree (note that only the leaf nodes have letters):

        *
      /   \
    *       *
   / \     / \
  *   a   t   *
 /             \
c               s

With this encoding, cats would be represented as 0000110111.

Given a dictionary of character frequencies, build a Huffman tree, and use
it to determine a mapping between characters and their encoded binary
strings.
"""

import heapq


class HuffmanNode:
    def __init__(self, char=None, left=None, right=None):
        self.char = char                      # set on leaves only
        self.left = left
        self.right = right


def build_huffman_tree(frequencies):
    """
    Greedy merging with a min-heap. Start with one leaf per character,
    weighted by its frequency. Repeatedly remove the two lightest trees and
    join them under a new internal node whose weight is their sum, until
    one tree remains. Rare characters therefore end up deep and common ones
    near the root, and the result minimises the total encoded length
    (sum of frequency x code length). The lighter tree becomes the left
    child (code bit 0). A running counter breaks ties between equal
    weights, so the output is deterministic and nodes are never compared.

    Returns the root, or None for an empty dictionary. A single character
    gets a root that is itself the leaf. Frequencies must be positive.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if any(freq <= 0 for freq in frequencies.values()):
        raise ValueError("frequencies must be positive")

    heap = [(freq, order, HuffmanNode(char)) for order, (char, freq) in enumerate(frequencies.items())]
    heapq.heapify(heap)
    order = len(heap)
    while len(heap) > 1:
        weight_a, _, tree_a = heapq.heappop(heap)
        weight_b, _, tree_b = heapq.heappop(heap)
        heapq.heappush(heap, (weight_a + weight_b, order, HuffmanNode(left=tree_a, right=tree_b)))
        order += 1
    return heap[0][2] if heap else None


def codes_from_tree(root):
    """
    Walks the tree: left is 0, right is 1, and the path to a leaf is its
    code. A tree that is only a single leaf has an empty path, but a code
    must have at least one bit, so that lone character gets "0". Works for
    any tree, including the prompt's (which is not an optimal one).
    """
    if root is None:
        return {}
    if root.char is not None:
        return {root.char: "0"}

    codes = {}
    stack = [(root, "")]
    while stack:
        node, prefix = stack.pop()
        if node.char is not None:
            codes[node.char] = prefix
            continue
        if node.right is not None:
            stack.append((node.right, prefix + "1"))
        if node.left is not None:
            stack.append((node.left, prefix + "0"))
    return codes


def huffman_codes(frequencies):
    """The mapping the prompt asks for: character -> binary string."""
    return codes_from_tree(build_huffman_tree(frequencies))


def encode(text, codes):
    return "".join(codes[char] for char in text)


def decode(bits, codes):
    """Reads the prefix-free bit string back into text."""
    reverse = {code: char for char, code in codes.items()}
    text, current = [], ""
    for bit in bits:
        current += bit
        if current in reverse:
            text.append(reverse[current])
            current = ""
    if current:
        raise ValueError("bits end in the middle of a code")
    return "".join(text)


def optimal_cost(frequencies):
    """
    Independent oracle for the minimum total encoded length: with the
    classic fact that the cost equals the sum of every merged weight, found
    here by repeatedly merging the two smallest values of a plain sorted
    list (no tree, no heap).
    """
    weights = sorted(frequencies.values())
    cost = 0
    while len(weights) > 1:
        merged = weights[0] + weights[1]
        cost += merged
        weights = sorted(weights[2:] + [merged])
    return cost


# --- Test Suite ---

def run_tests():
    N = HuffmanNode
    # The prompt's tree, built by hand. Note that it is NOT a Huffman tree (c and s hang off one-child nodes).
    prompt_tree = N(left=N(left=N(left=N("c")), right=N("a")),
                    right=N(left=N("t"), right=N(right=N("s"))))
    codes = codes_from_tree(prompt_tree)
    ok = codes == {"c": "000", "a": "01", "t": "10", "s": "111"} and encode("cats", codes) == "0000110111"
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | the prompt's tree encodes 'cats' as 0000110111 | Got: {codes}")

    frequencies = {"a": 45, "b": 13, "c": 12, "d": 16, "e": 9, "f": 5}
    codes = huffman_codes(frequencies)
    cost = sum(frequencies[ch] * len(code) for ch, code in codes.items())
    lengths = sorted(len(code) for code in codes.values())
    print(f"Test 2: {'PASS' if cost == 224 == optimal_cost(frequencies) and lengths == [1, 3, 3, 3, 4, 4] else 'FAIL'} | the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: {codes}")

    def prefix_free(code_map):
        values = list(code_map.values())
        return all(not b.startswith(a) for i, a in enumerate(values) for j, b in enumerate(values) if i != j)

    kraft = sum(2 ** -len(code) for code in codes.values())
    print(f"Test 3: {'PASS' if prefix_free(codes) and kraft == 1 else 'FAIL'} | no code is a prefix of another and the code space is exactly full (Kraft sum {kraft})")

    text = "abacabadabacabaeabacabadabacabaf"
    bits = encode(text, huffman_codes({ch: text.count(ch) for ch in set(text)}))
    ok = decode(bits, huffman_codes({ch: text.count(ch) for ch in set(text)})) == text
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | encoding then decoding gives the text back ({len(bits)} bits for {len(text)} characters)")

    print(f"Test 5: {'PASS' if huffman_codes({'x': 7}) == {'x': '0'} else 'FAIL'} | a single character still gets one bit")
    print(f"Test 6: {'PASS' if huffman_codes({}) == {} else 'FAIL'} | no characters, no codes")

    codes = huffman_codes({"p": 5, "q": 5, "r": 5, "s": 5})
    print(f"Test 7: {'PASS' if sorted(len(c) for c in codes.values()) == [2, 2, 2, 2] else 'FAIL'} | four equal frequencies give four 2-bit codes | Got: {codes}")

    print(f"Test 8: {'PASS' if huffman_codes(frequencies) == huffman_codes(dict(frequencies)) else 'FAIL'} | the same input always gives the same codes")

    try:
        huffman_codes({"a": 0})
        print("Test 9: FAIL | zero frequency | Expected: ValueError")
    except ValueError:
        print("Test 9: PASS | non-positive frequency raises ValueError")

    import random
    rng = random.Random(91)
    bad = []
    for _ in range(300):
        freqs = {chr(97 + i): rng.randint(1, 30) for i in range(rng.randint(2, 9))}
        codes = huffman_codes(freqs)
        cost = sum(freqs[ch] * len(code) for ch, code in codes.items())
        if cost != optimal_cost(freqs) or not prefix_free(codes) or set(codes) != set(freqs):
            bad.append(freqs)
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 300 seeded random alphabets: prefix-free codes with the minimum possible total length | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
