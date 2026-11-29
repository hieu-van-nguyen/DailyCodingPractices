"""
This problem was asked by Google.

Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.

Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.

For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].

Hint: Try working backwards from the end state.
"""

from collections import deque


def interleave_stack(stack):
    """
    The stack is a list whose END is the top (bottom to top: [1, 2, 3, 4, 5]),
    changed in place; the only operations used are stack.append (push),
    stack.pop (pop) and len, plus enqueue (append) and dequeue (popleft) on one
    helper queue. Working backwards from the end state [1, 5, 2, 4, 3]
    (bottom to top), the pushes must happen in the order
    s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the
    ORIGINAL TOP of what is left.
      1. Pop everything into the queue. The queue now reads, front to back,
         from the old top to the old bottom: s(n-1), ..., s1, s0.
      2. Repeat until the queue is empty:
           - the back of the queue is the next element still at the bottom end:
             rotate the queue (dequeue the front, enqueue it again) len - 1
             times to bring it to the front, dequeue it and push it;
           - the front is the next element of the old top end: dequeue it and
             push it (if any is left).
    For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2:
    push 2, then 4; queue 3: push 3. The stack reads 1 5 2 4 3.
    Reaching the back of a queue costs a rotation, so the whole thing is O(n^2)
    queue operations, with no memory besides the one queue.

    Time Complexity: O(n^2)
    Space Complexity: O(n) for the queue (the stack itself is reused)
    """
    queue = deque()
    while len(stack):
        queue.append(stack.pop())
    while len(queue):
        for _ in range(len(queue) - 1):          # bring the back element to the front
            queue.append(queue.popleft())
        stack.append(queue.popleft())
        if len(queue):
            stack.append(queue.popleft())


# --- Test Suite ---

def run_tests():
    import random

    stack = [1, 2, 3, 4, 5]
    interleave_stack(stack)
    print(f"Test 1: {'PASS' if stack == [1, 5, 2, 4, 3] else 'FAIL'} | prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: {stack}")

    stack = [1, 2, 3, 4]
    interleave_stack(stack)
    print(f"Test 2: {'PASS' if stack == [1, 4, 2, 3] else 'FAIL'} | prompt example, even length | Expected: [1, 4, 2, 3], Got: {stack}")

    test_cases = [([], []), ([7], [7]), ([1, 2], [1, 2]), ([1, 2, 3], [1, 3, 2]), ([1, 2, 3, 4, 5, 6], [1, 6, 2, 5, 3, 4]), (list("abcdefg"), list("agbfced"))]
    test_number = 2
    for items, expected in test_cases:
        test_number += 1
        stack = list(items)
        interleave_stack(stack)
        print(f"Test {test_number}: {'PASS' if stack == expected else 'FAIL'} | {items} | Expected: {expected}, Got: {stack}")

    class StackOnly(list):
        """A list that refuses everything except push (append), pop and len."""
        def _no(self, *args, **kwargs):
            raise AssertionError("only push, pop and len are allowed on the stack")
        __getitem__ = __setitem__ = __delitem__ = __iter__ = __reversed__ = __contains__ = _no
        insert = remove = index = sort = reverse = extend = copy = count = clear = _no

    test_number += 1
    stack = StackOnly()
    for value in (1, 2, 3, 4, 5):
        stack.append(value)
    try:
        interleave_stack(stack)
        popped = [stack.pop() for _ in range(len(stack))]
        ok = popped == [3, 4, 2, 5, 1]
        message = ""
    except AssertionError as error:
        ok, message = False, str(error)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the algorithm runs on a stack that only allows push, pop and len (nothing else is touched) | {message}")

    test_number += 1
    rng = random.Random(573)
    bad = []
    for _ in range(500):
        items = [rng.randint(0, 99) for _ in range(rng.randint(0, 25))]
        n = len(items)
        expected = [items[i // 2] if i % 2 == 0 else items[n - 1 - i // 2] for i in range(n)]
        stack = list(items)
        interleave_stack(stack)
        if stack != expected:
            bad.append(items)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: {bad[:1]}")

    test_number += 1
    stack = list(range(300))
    same = stack
    interleave_stack(stack)
    print(f"Test {test_number}: {'PASS' if stack is same and sorted(stack) == list(range(300)) else 'FAIL'} | it works in place on the same list object and keeps every element once")


if __name__ == "__main__":
    run_tests()
