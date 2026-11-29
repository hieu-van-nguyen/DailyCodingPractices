"""
This problem was asked by Google.

Determine whether a doubly linked list is a palindrome. What if it's
singly linked?

For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
False
"""


class DNode:
    def __init__(self, val, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next


class SNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def is_palindrome_doubly(head):
    """
    Walk to the tail, then move one pointer inward from each end,
    comparing values. Stop when the pointers meet (odd length) or when
    the front pointer's next is the back pointer (even length).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if head is None:
        return True

    tail = head
    while tail.next is not None:
        tail = tail.next

    lo, hi = head, tail
    while lo is not hi:
        if lo.val != hi.val:
            return False
        if lo.next is hi:
            break
        lo = lo.next
        hi = hi.prev
    return True


def _reverse(head):
    prev = None
    while head is not None:
        head.next, prev, head = prev, head, head.next
    return prev


def is_palindrome_singly(head):
    """
    No backward pointers, so find the middle with slow/fast pointers,
    reverse the second half in place, compare it against the first half,
    then reverse it back so the caller's list is left exactly as found.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if head is None:
        return True

    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next

    # Odd length: `fast` stops on the last node and `slow` on the middle,
    # which is skipped. Even length: `fast` is None and `slow` is the
    # first node of the second half.
    second_start = slow.next if fast is not None else slow
    reversed_head = _reverse(second_start)

    first, second = head, reversed_head
    result = True
    while second is not None:
        if first.val != second.val:
            result = False
            break
        first = first.next
        second = second.next

    _reverse(reversed_head)   # restore the second half
    return result


def build_singly(values):
    head = None
    for v in reversed(values):
        head = SNode(v, head)
    return head


def build_doubly(values):
    head = tail = None
    for v in values:
        node = DNode(v, prev=tail)
        if tail is None:
            head = node
        else:
            tail.next = node
        tail = node
    return head


def singly_to_list(head):
    values = []
    while head is not None:
        values.append(head.val)
        head = head.next
    return values


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 4, 3, 4, 1], True),
        ([1, 4], False),
        ([], True),
        ([7], True),
        ([1, 2, 2, 1], True),
        ([1, 2, 3, 1], False),
    ]

    test_number = 0
    for values, expected in test_cases:
        for kind, build, check in (
            ("doubly", build_doubly, is_palindrome_doubly),
            ("singly", build_singly, is_palindrome_singly),
        ):
            test_number += 1
            result = check(build(values))
            status = "PASS" if result == expected else "FAIL"
            print(f"Test {test_number}: {status} | {kind} {values} | Expected: {expected}, Got: {result}")

    # The singly-linked check temporarily reverses half the list; the
    # caller's list must come back intact for both outcomes.
    for values in ([1, 2, 3, 2, 1], [1, 2, 3, 4]):
        test_number += 1
        head = build_singly(values)
        is_palindrome_singly(head)
        restored = singly_to_list(head)
        status = "PASS" if restored == values else "FAIL"
        print(f"Test {test_number}: {status} | singly list restored after check | Expected: {values}, Got: {restored}")


if __name__ == "__main__":
    run_tests()
