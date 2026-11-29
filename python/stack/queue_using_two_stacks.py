"""
This problem was asked by Apple.

Implement a queue using two stacks. Recall that a queue is a FIFO
(first-in, first-out) data structure with the following methods:
enqueue, which inserts an element into the queue, and dequeue, which
removes it.
"""


class QueueWithTwoStacks:
    """
    `in_stack` receives every enqueue in LIFO order. `out_stack` serves
    dequeues in FIFO order; it's refilled by reversing `in_stack` onto it
    only when it runs dry. Each element is moved from in_stack to
    out_stack at most once, so the amortized cost per operation is O(1)
    even though a single dequeue can occasionally be O(n).

    Time Complexity: O(1) amortized per enqueue/dequeue
    Space Complexity: O(n)
    """

    def __init__(self):
        self.in_stack = []
        self.out_stack = []

    def enqueue(self, value):
        self.in_stack.append(value)

    def dequeue(self):
        if not self.out_stack:
            while self.in_stack:
                self.out_stack.append(self.in_stack.pop())
        if not self.out_stack:
            return None
        return self.out_stack.pop()


# --- Test Suite ---

def run_tests():
    q = QueueWithTwoStacks()

    # Interleaved enqueue/dequeue -- this is the shape that catches a
    # broken "only refill when fully empty" implementation, since
    # out_stack still holds items when 3 is enqueued.
    q.enqueue(1)
    q.enqueue(2)
    result1 = q.dequeue()
    print(f"Test 1: {'PASS' if result1 == 1 else 'FAIL'} | dequeue() after enqueue(1),enqueue(2) | Expected: 1, Got: {result1}")

    q.enqueue(3)
    result2 = q.dequeue()
    result3 = q.dequeue()
    print(f"Test 2: {'PASS' if result2 == 2 else 'FAIL'} | dequeue() | Expected: 2, Got: {result2}")
    print(f"Test 3: {'PASS' if result3 == 3 else 'FAIL'} | dequeue() | Expected: 3, Got: {result3}")

    # Queue is now empty.
    result4 = q.dequeue()
    print(f"Test 4: {'PASS' if result4 is None else 'FAIL'} | dequeue() on empty queue | Expected: None, Got: {result4}")

    # Basic FIFO ordering over a longer run.
    q2 = QueueWithTwoStacks()
    for v in [10, 20, 30, 40]:
        q2.enqueue(v)
    results = [q2.dequeue() for _ in range(4)]
    print(f"Test 5: {'PASS' if results == [10, 20, 30, 40] else 'FAIL'} | FIFO order | Expected: [10, 20, 30, 40], Got: {results}")


if __name__ == "__main__":
    run_tests()
