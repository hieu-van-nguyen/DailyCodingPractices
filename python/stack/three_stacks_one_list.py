"""
This problem was asked by Microsoft.

Implement 3 stacks using a single list:

class Stack:
    def __init__(self):
        self.list = []

    def pop(self, stack_number):
        pass

    def push(self, item, stack_number):
        pass
"""


class Stack:
    """
    Interleaved layout: stack k (0, 1 or 2) stores its i-th element at
    index 3 * i + k of the single backing list. Each stack's elements
    are therefore in their own residue class mod 3, so the stacks can
    never overlap, and each push/pop only touches the end of its own
    slice.

    Because the list is contiguous, a shorter stack leaves unused slots
    ("holes", stored as None) behind a longer one; `_sizes` tracks each
    stack's real length so holes are never read. Trailing holes are
    trimmed after a pop so the list shrinks when the top of the layout
    empties.

    pop() on an empty stack raises IndexError; stack numbers outside
    0..2 raise ValueError.

    Time Complexity: O(1) amortized for both operations
    Space Complexity: O(3 * max stack size) -- the price of interleaving
    when one stack grows much larger than the others
    """

    def __init__(self):
        self.list = []
        self._sizes = [0, 0, 0]

    @staticmethod
    def _check(stack_number):
        if stack_number not in (0, 1, 2):
            raise ValueError("stack_number must be 0, 1 or 2")

    def push(self, item, stack_number):
        self._check(stack_number)
        index = 3 * self._sizes[stack_number] + stack_number
        while len(self.list) <= index:
            self.list.append(None)
        self.list[index] = item
        self._sizes[stack_number] += 1

    def pop(self, stack_number):
        self._check(stack_number)
        if self._sizes[stack_number] == 0:
            raise IndexError(f"pop from empty stack {stack_number}")
        self._sizes[stack_number] -= 1
        index = 3 * self._sizes[stack_number] + stack_number
        item = self.list[index]
        self.list[index] = None
        live_end = self._live_end()
        while len(self.list) > live_end:
            self.list.pop()
        return item

    def _live_end(self):
        """Smallest list length that still covers every live element."""
        ends = [3 * size - 3 + k + 1 for k, size in enumerate(self._sizes) if size > 0]
        return max(ends, default=0)


# --- Test Suite ---

def run_tests():
    s = Stack()
    s.push('a1', 0)
    s.push('b1', 1)
    s.push('c1', 2)
    s.push('a2', 0)
    s.push('a3', 0)
    s.push('b2', 1)

    got = [s.pop(0), s.pop(1), s.pop(2), s.pop(0), s.pop(1), s.pop(0)]
    expected = ['a3', 'b2', 'c1', 'a2', 'b1', 'a1']
    print(f"Test 1: {'PASS' if got == expected else 'FAIL'} | interleaved pushes, per-stack LIFO order | Expected: {expected}, Got: {got}")

    t = Stack()
    t.push(1, 0)
    t.push(2, 1)
    t.push(3, 2)
    print(f"Test 2: {'PASS' if t.list == [1, 2, 3] else 'FAIL'} | one backing list holds all three | Got: {t.list}")

    t.push(4, 0)
    t.push(5, 0)
    ok = t.pop(1) == 2 and t.pop(0) == 5 and t.pop(0) == 4 and t.pop(0) == 1 and t.pop(2) == 3
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | stacks are independent: popping one doesn't disturb the others")
    print(f"Test 4: {'PASS' if t.list == [] else 'FAIL'} | list shrinks back to empty | Got: {t.list}")

    u = Stack()
    for i in range(5):
        u.push(i, 1)
    u.push('x', 0)
    ok = [u.pop(1) for _ in range(5)] == [4, 3, 2, 1, 0] and u.pop(0) == 'x'
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | one deep stack beside shallow ones")

    for name, call, exception in (
        ("pop from empty", lambda: Stack().pop(0), IndexError),
        ("bad stack number", lambda: Stack().push(1, 3), ValueError),
    ):
        try:
            call()
            print(f"Test 6: FAIL | {name} | Expected: {exception.__name__}, Got: no exception")
        except exception:
            print(f"Test 6: PASS | {name} raises {exception.__name__}")

    v = Stack()
    v.push(None, 0)
    v.push(None, 0)
    ok = v.pop(0) is None and v.pop(0) is None
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | None values are stored and returned, not mistaken for holes")


if __name__ == "__main__":
    run_tests()
