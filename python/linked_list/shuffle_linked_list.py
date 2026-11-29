"""
This problem was asked by Apple.

Given a linked list, uniformly shuffle the nodes. What if we want to
prioritize space over time?
"""

import random


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def from_list(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def to_list(head):
    values = []
    while head:
        values.append(head.val)
        head = head.next
    return values


def shuffle_fast(head, rng=random):
    """
    Time first: copy the node references into an array, run a
    Fisher-Yates shuffle (for i from the end, swap with a uniformly random
    index 0..i), and relink the nodes in the new order. Every one of the n!
    orders is equally likely. The nodes themselves are reused, not copied.

    Time Complexity: O(n)
    Space Complexity: O(n) for the array of nodes
    """
    nodes = []
    while head:
        nodes.append(head)
        head = head.next
    for i in range(len(nodes) - 1, 0, -1):
        j = rng.randrange(i + 1)
        nodes[i], nodes[j] = nodes[j], nodes[i]
    for current, following in zip(nodes, nodes[1:]):
        current.next = following
    if nodes:
        nodes[-1].next = None
    return nodes[0] if nodes else None


def _length(head):
    count = 0
    while head:
        count, head = count + 1, head.next
    return count


def _split(head, count):
    """Cuts the list after `count` nodes; returns the head of the remainder."""
    for _ in range(count - 1):
        head = head.next
    rest, head.next = head.next, None
    return rest


def _random_merge(a, b, length_a, length_b, rng):
    """
    Interleaves two lists uniformly at random: take the next node from `a`
    with probability (nodes left in a) / (nodes left in both). Each of the
    C(length_a + length_b, length_a) ways to interleave is then equally likely.
    """
    dummy = tail = ListNode(None)
    while length_a and length_b:
        if rng.randrange(length_a + length_b) < length_a:
            tail.next, a, length_a = a, a.next, length_a - 1
        else:
            tail.next, b, length_b = b, b.next, length_b - 1
        tail = tail.next
    tail.next = a if length_a else b
    return dummy.next


def _shuffle_sized(head, length, rng):
    if length < 2:
        return head
    half = length // 2
    rest = _split(head, half)
    left = _shuffle_sized(head, half, rng)
    right = _shuffle_sized(rest, length - half, rng)
    return _random_merge(left, right, half, length - half, rng)


def shuffle_low_space(head, rng=random):
    """
    Space first: no array. Shuffle like a merge sort, a "random riffle":
    split the list in half, shuffle each half recursively, then merge the
    two halves by choosing the next node from the left half with
    probability left_remaining / (left_remaining + right_remaining).
    This is uniform: by induction each half is a uniformly random order of
    its own nodes, the merge is a uniformly random interleaving, and every
    final order arises from exactly one (split, orders, interleaving)
    combination, so all n! orders have equal probability.

    Only a handful of pointers and the O(log n) recursion stack are used
    (the nodes are relinked in place), at the price of O(n log n) time.

    Time Complexity: O(n log n)
    Space Complexity: O(log n) for the recursion
    """
    return _shuffle_sized(head, _length(head), rng)


# --- Test Suite ---

def run_tests():
    from collections import Counter
    from itertools import permutations
    from math import factorial

    for number, (name, shuffle) in enumerate((("fast", shuffle_fast), ("low-space", shuffle_low_space)), start=1):
        rng = random.Random(144)
        values = list(range(10))
        head = from_list(values)
        nodes = []
        walker = head
        while walker:
            nodes.append(walker)
            walker = walker.next
        result = shuffle(head, rng)
        shuffled_nodes = []
        walker = result
        while walker:
            shuffled_nodes.append(walker)
            walker = walker.next
        ok = (sorted(to_list(result)) == values and len(shuffled_nodes) == 10 and {id(n) for n in shuffled_nodes} == {id(n) for n in nodes}
              and shuffled_nodes[-1].next is None)
        print(f"Test {number}: {'PASS' if ok else 'FAIL'} | {name}: the same ten nodes come back, each exactly once, ending with None | Got: {to_list(result)}")

    test_number = 2
    for name, shuffle in (("fast", shuffle_fast), ("low-space", shuffle_low_space)):
        test_number += 1
        print(f"Test {test_number}: {'PASS' if shuffle(None) is None and to_list(shuffle(from_list([7]))) == [7] else 'FAIL'} | {name}: empty and single-node lists")

    for name, shuffle in (("fast", shuffle_fast), ("low-space", shuffle_low_space)):
        for n in (3, 4, 5):
            test_number += 1
            rng = random.Random(145 + n)
            trials = 3000 * factorial(n)
            counts = Counter(tuple(to_list(shuffle(from_list(list(range(n))), rng))) for _ in range(trials))
            expected = trials / factorial(n)
            worst = max(abs(c - expected) / expected for c in counts.values())
            ok = len(counts) == factorial(n) and set(counts) == set(permutations(range(n))) and worst < 0.12
            print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | {name}: n = {n}, all {factorial(n)} orders occur, each within 12% of {int(expected)} of {trials} shuffles (worst deviation {worst:.1%})")

    test_number += 1
    big = from_list(list(range(100_000)))
    result = shuffle_low_space(big, random.Random(1))
    print(f"Test {test_number}: {'PASS' if sorted(to_list(result)) == list(range(100_000)) else 'FAIL'} | the low-space shuffle handles 100000 nodes (recursion depth only about 17)")


if __name__ == "__main__":
    run_tests()
