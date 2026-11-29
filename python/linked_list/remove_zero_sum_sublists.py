"""
This problem was asked by Amazon.

Given a linked list, remove all consecutive nodes that sum to zero. Print
out the remaining nodes.

For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
only 5
"""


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


def remove_zero_sum_sublists(head):
    """
    Prefix sums. If two positions of the list have the same running sum,
    the nodes between them add up to zero and can be dropped. A dummy node
    in front stands for "sum 0 before the first element".
      Pass 1: walk the list and remember, for each running sum, the LAST
        node at which it occurs (later occurrences overwrite earlier ones).
      Pass 2: walk again; at each node, with running sum s, link it straight
        to the node AFTER the last node whose sum was s, which skips
        everything between.
    Taking the LAST occurrence removes the longest zero-sum stretch at once,
    which also swallows stretches that only appear after other removals
    (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
    the original node objects, in their original order.

    The result contains no run of consecutive nodes that sums to zero. (When
    several different removal orders are possible, the one chosen here is
    the leftmost-longest.)

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    dummy = ListNode(0, head)
    last_with_sum = {}
    running, node = 0, dummy
    while node:
        running += node.val
        last_with_sum[running] = node
        node = node.next

    running, node = 0, dummy
    while node:
        running += node.val
        node.next = last_with_sum[running].next
        node = node.next
    return dummy.next


def print_remaining(head):
    """Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left."""
    values = to_list(head)
    print(" -> ".join(str(v) for v in values) if values else "(empty)")


def has_zero_sum_run(values):
    return any(sum(values[i:j]) == 0 for i in range(len(values)) for j in range(i + 1, len(values) + 1))


def reachable_results(values):
    """
    Independent oracle: every list that can be reached by repeatedly
    deleting some consecutive run that sums to zero, until no such run
    remains. (Different deletion orders can end in different lists.)
    """
    seen, finals = set(), set()
    stack = [tuple(values)]
    while stack:
        current = stack.pop()
        if current in seen:
            continue
        seen.add(current)
        moves = [current[:i] + current[j:] for i in range(len(current)) for j in range(i + 1, len(current) + 1)
                 if sum(current[i:j]) == 0]
        if moves:
            stack.extend(moves)
        else:
            finals.add(current)
    return finals


# --- Test Suite ---

def run_tests():
    result = to_list(remove_zero_sum_sublists(from_list([3, 4, -7, 5, -6, 6])))
    print(f"Test 1: {'PASS' if result == [5] else 'FAIL'} | prompt example | Expected: [5], Got: {result}")

    test_cases = [
        ([], []),
        ([0], []),
        ([1], [1]),
        ([1, -1], []),
        ([1, 2, 3], [1, 2, 3]),
        ([1, 2, -3, 3, 1], [3, 1]),
        ([1, 2, 3, -3, 4], [1, 2, 4]),
        ([1, 2, 3, -3, -2], [1]),
        ([0, 0, 0], []),
        ([5, -5, 7, -7, 9], [9]),
    ]
    test_number = 1
    for values, expected in test_cases:
        test_number += 1
        result = to_list(remove_zero_sum_sublists(from_list(values)))
        ok = result == expected and tuple(result) in reachable_results(values)
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | {values} | Expected: {expected}, Got: {result}")

    test_number += 1
    import io
    from contextlib import redirect_stdout
    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_remaining(remove_zero_sum_sublists(from_list([3, 4, -7, 5, -6, 6, 2])))
        print_remaining(remove_zero_sum_sublists(from_list([1, -1])))
    print(f"Test {test_number}: {'PASS' if buffer.getvalue() == '5 -> 2' + chr(10) + '(empty)' + chr(10) else 'FAIL'} | the remaining nodes are printed with arrows | Got: {buffer.getvalue()!r}")

    test_number += 1
    head = from_list([1, 2, -3, 4, 5])
    nodes, walker = [], head
    while walker:
        nodes.append(walker)
        walker = walker.next
    kept = remove_zero_sum_sublists(head)
    kept_nodes = []
    while kept:
        kept_nodes.append(kept)
        kept = kept.next
    print(f"Test {test_number}: {'PASS' if kept_nodes == [nodes[3], nodes[4]] else 'FAIL'} | the surviving nodes are the original node objects, in order")

    import random
    test_number += 1
    rng = random.Random(120)
    bad, shrunk = [], 0
    for _ in range(1500):
        values = [rng.randint(-3, 3) for _ in range(rng.randint(0, 9))]
        result = to_list(remove_zero_sum_sublists(from_list(values)))
        shrunk += len(result) < len(values)
        if has_zero_sum_run(result) or tuple(result) not in reachable_results(values):
            bad.append(values)
    ok = not bad and shrunk > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1500 seeded random lists: no zero-sum run remains, and the result is one a sequence of removals can reach ({shrunk} lists shrank) | Bad: {bad[:2]}")

    test_number += 1
    big = from_list([1] * 50_000 + [-1] * 50_000 + [7])
    print(f"Test {test_number}: {'PASS' if to_list(remove_zero_sum_sublists(big)) == [7] else 'FAIL'} | 100001 nodes handled without recursion")


if __name__ == "__main__":
    run_tests()
