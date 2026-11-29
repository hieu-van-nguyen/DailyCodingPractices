"""
This problem was asked by Netflix.

Implement a queue using a set of fixed-length arrays.

The queue should support enqueue, dequeue, and get_size operations.
"""


class FixedArrayQueue:
    """
    A linked chain of fixed-length arrays ("blocks"). Every block is a
    Python list of exactly block_size slots, created once and never
    resized, plus a link to the next block.
      - enqueue writes at the tail position of the last block; when that
        block is full a new fixed-length block is linked on.
      - dequeue reads from the head position of the first block, clears
        the slot, and drops the block once all of its slots are consumed
        (it is then garbage collected, so memory follows the queue size).
      - when the queue becomes empty both positions are reset so the
        remaining block is reused.
    At most ceil(size / block_size) + 1 blocks exist at any time.

    Time Complexity: O(1) per operation (amortised over the cheap block allocation)
    Space Complexity: O(n) for n queued items
    """

    def __init__(self, block_size=4):
        if not isinstance(block_size, int) or isinstance(block_size, bool) or block_size < 1:
            raise ValueError("block_size must be a positive integer")
        self._block_size = block_size
        first = self._new_block()
        self._head, self._tail = first, first
        self._head_index = 0              # next slot to read in the head block
        self._tail_index = 0              # next slot to write in the tail block
        self._size = 0

    def _new_block(self):
        return [[None] * self._block_size, None]       # [fixed-length array, next block]

    def enqueue(self, item):
        if self._tail_index == self._block_size:
            block = self._new_block()
            self._tail[1] = block
            self._tail = block
            self._tail_index = 0
        self._tail[0][self._tail_index] = item
        self._tail_index += 1
        self._size += 1

    def dequeue(self):
        if self._size == 0:
            raise IndexError("dequeue from an empty queue")
        array = self._head[0]
        item = array[self._head_index]
        array[self._head_index] = None                 # do not keep the item alive
        self._head_index += 1
        self._size -= 1
        if self._size == 0:
            self._head = self._tail                    # reuse the last block from the start
            self._head_index = self._tail_index = 0
        elif self._head_index == self._block_size:
            self._head = self._head[1]
            self._head_index = 0
        return item

    def get_size(self):
        return self._size

    def __len__(self):
        return self._size

    def block_lengths(self):
        """Lengths of the arrays currently in use (all equal to block_size)."""
        lengths, block = [], self._head
        while block is not None:
            lengths.append(len(block[0]))
            block = block[1]
        return lengths


# --- Test Suite ---

def run_tests():
    from collections import deque
    import random

    queue = FixedArrayQueue(3)
    for value in range(1, 9):
        queue.enqueue(value)
    first = [queue.dequeue() for _ in range(3)]
    print(f"Test 1: {'PASS' if first == [1, 2, 3] and queue.get_size() == 5 else 'FAIL'} | enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: {first}, size {queue.get_size()}")

    queue = FixedArrayQueue()
    ok = queue.get_size() == 0 and len(queue) == 0
    try:
        queue.dequeue()
        ok = False
    except IndexError:
        pass
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | a new queue has size 0 and dequeue on it raises IndexError")

    queue = FixedArrayQueue(2)
    items = [None, 0, False, '', None]
    for item in items:
        queue.enqueue(item)
    got = [queue.dequeue() for _ in range(5)]
    print(f"Test 3: {'PASS' if [(type(x), x) for x in got] == [(type(x), x) for x in items] else 'FAIL'} | falsy values and None are real items, returned with their types (size is tracked, not inferred from slots) | Got: {got}")

    errors = []
    for bad in (0, -1, 2.5, "3", True, None):
        try:
            FixedArrayQueue(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 4: {'PASS' if not errors else 'FAIL'} | invalid block sizes raise ValueError | Accepted: {errors}")

    test_number = 4
    for block_size in (1, 2, 3, 7, 64):
        test_number += 1
        rng = random.Random(160 + block_size)
        queue, oracle, bad = FixedArrayQueue(block_size), deque(), None
        for step in range(6000):
            if oracle and rng.random() < 0.48:
                if queue.dequeue() != oracle.popleft():
                    bad = f"dequeue differs at step {step}"
                    break
            else:
                value = rng.randint(0, 99)
                queue.enqueue(value)
                oracle.append(value)
            if queue.get_size() != len(oracle) or len(queue.block_lengths()) > -(-len(oracle) // block_size) + 1 \
                    or set(queue.block_lengths()) != {block_size}:
                bad = f"size or block invariant broken at step {step}"
                break
        print(f"Test {test_number}: {'PASS' if bad is None else 'FAIL'} | block size {block_size}: 6000 seeded random operations match collections.deque; every block stays a fixed-length array and the block count stays within ceil(size/{block_size}) + 1 | {bad or ''}")

    test_number += 1
    queue = FixedArrayQueue(4)
    for value in range(10_000):
        queue.enqueue(value)
    peak = len(queue.block_lengths())
    drained = [queue.dequeue() for _ in range(10_000)]
    print(f"Test {test_number}: {'PASS' if drained == list(range(10_000)) and peak == 2500 and len(queue.block_lengths()) == 1 and queue.get_size() == 0 else 'FAIL'} | 10000 items use 2500 blocks and drain back to one reusable block | Peak {peak}, now {len(queue.block_lengths())}")

    test_number += 1
    queue = FixedArrayQueue(4)
    most = 0
    for value in range(100_000):
        queue.enqueue(value)
        if value >= 2:
            queue.dequeue()
        most = max(most, len(queue.block_lengths()))
    print(f"Test {test_number}: {'PASS' if most <= 2 and queue.get_size() == 2 else 'FAIL'} | 100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does not grow with traffic) | Max blocks: {most}")


if __name__ == "__main__":
    run_tests()
