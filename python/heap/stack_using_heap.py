"""
This problem was asked by Amazon.

Implement a stack API using only a heap. A stack implements the
following methods:

push(item), which adds an element to the stack
pop(), which removes and returns the most recently added element (or
throws an error if there is nothing on the stack)
Recall that a heap has the following operations:

push(item), which adds a new key to the heap
pop(), which removes and returns the max value of the heap
"""

import heapq
import random


class MaxHeap:
    """
    The only structure the stack may use: push(item) and pop() returning
    the maximum. Python's heapq is a min-heap, so values are negated on
    the way in and out; items must therefore be comparable numerically
    (here the heap holds plain integers).
    """

    def __init__(self):
        self._data = []

    def push(self, item):
        heapq.heappush(self._data, -item)

    def pop(self):
        return -heapq.heappop(self._data)

    def __len__(self):
        return len(self._data)


class HeapStack:
    """
    "Most recently added" must be the maximum, so each pushed element is
    paired with a strictly increasing sequence number and the heap is
    ordered by that number: the newest push always has the largest
    number and therefore pops first. The heap itself only ever holds
    those sequence numbers (keeping its contract: push a key, pop the
    max); a dict maps each sequence number back to the real value, so
    the stack can hold arbitrary, even non-comparable, values.

    pop() on an empty stack raises IndexError.

    Time Complexity: O(log n) per push/pop
    Space Complexity: O(n)
    """

    def __init__(self):
        self._heap = MaxHeap()
        self._values = {}
        self._counter = 0

    def push(self, item):
        self._counter += 1
        self._values[self._counter] = item
        self._heap.push(self._counter)

    def pop(self):
        if len(self._heap) == 0:
            raise IndexError("pop from empty stack")
        key = self._heap.pop()
        return self._values.pop(key)


# --- Test Suite ---

def run_tests():
    s = HeapStack()
    s.push('a')
    s.push('b')
    s.push('c')
    got = [s.pop(), s.pop(), s.pop()]
    print(f"Test 1: {'PASS' if got == ['c', 'b', 'a'] else 'FAIL'} | LIFO order | Expected: ['c', 'b', 'a'], Got: {got}")

    # Interleaved push/pop is the shape that catches an implementation
    # that only works for push-all-then-pop-all.
    t = HeapStack()
    t.push(1)
    t.push(2)
    first = t.pop()
    t.push(3)
    t.push(4)
    rest = [t.pop(), t.pop(), t.pop()]
    ok = first == 2 and rest == [4, 3, 1]
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | interleaved push/pop | Expected: 2 then [4, 3, 1], Got: {first} then {rest}")

    # Values smaller and larger than earlier ones: order is by arrival,
    # not by value (a plain max-heap of the values would get this wrong).
    u = HeapStack()
    for value in (50, 10, 99, 1):
        u.push(value)
    got = [u.pop() for _ in range(4)]
    print(f"Test 3: {'PASS' if got == [1, 99, 10, 50] else 'FAIL'} | order follows arrival, not value | Expected: [1, 99, 10, 50], Got: {got}")

    # Duplicates.
    v = HeapStack()
    v.push('x')
    v.push('x')
    print(f"Test 4: {'PASS' if v.pop() == 'x' and v.pop() == 'x' else 'FAIL'} | duplicate values both returned")

    try:
        HeapStack().pop()
        print("Test 5: FAIL | pop on empty | Expected: IndexError, Got: no exception")
    except IndexError:
        print("Test 5: PASS | pop on empty raises IndexError")

    # Emptying the stack and reusing it.
    w = HeapStack()
    w.push(1)
    w.pop()
    try:
        w.pop()
        print("Test 6: FAIL | pop after emptying | Expected: IndexError, Got: no exception")
    except IndexError:
        w.push(7)
        print(f"Test 6: {'PASS' if w.pop() == 7 else 'FAIL'} | stack is reusable after being emptied")

    # Arbitrary (non-numeric, non-comparable) values work.
    x = HeapStack()
    x.push({'k': 1})
    x.push(None)
    print(f"Test 7: {'PASS' if x.pop() is None and x.pop() == {'k': 1} else 'FAIL'} | non-comparable values (dict, None)")

    # Larger run against a plain list used as a reference stack.
    rng = random.Random(3)
    heap_stack, reference = HeapStack(), []
    ok = True
    for step in range(500):
        if reference and rng.random() < 0.45:
            ok = ok and heap_stack.pop() == reference.pop()
        else:
            value = rng.randint(0, 1000)
            heap_stack.push(value)
            reference.append(value)
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | 500 seeded random operations agree with a plain list stack")


if __name__ == "__main__":
    run_tests()
