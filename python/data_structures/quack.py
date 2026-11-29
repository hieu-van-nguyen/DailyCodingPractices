"""
This problem was asked by Google.

A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:

push(x): add a new item x to the left end of the list
pop(): remove and return the item on the left end of the list
pull(): remove the item on the right end of the list.
Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)
"""


class Quack:
    """
    Read as a list from left to right, the quack is
        left stack (top = left end), then right stack (bottom -> top = left -> right).
    push and pop work on the left stack, pull on the right stack, so each is
    O(1) while its stack has items. When one side runs dry, the third
    (helper) stack lets us rebalance using only stack moves (pop one, push
    onto another) and a few integer counters (O(1) extra memory): all the
    items are on the other stack, and we deal the half of them nearest the
    empty end across to the empty stack, lifting the other half out of the
    way onto the helper and back. After that both
    sides hold about half, so at least n/2 cheap operations must happen
    before the next rebalance of that size: the O(n) rebalance is paid for
    by those operations, giving O(1) amortised cost (potential
    = | left size - right size |). The helper is empty between operations.

    pull returns the removed item too (the prompt only says to remove it).
    pop or pull on an empty quack raises IndexError.

    Time Complexity: O(1) amortised for push, pop and pull
    Space Complexity: O(n) for the items, O(1) beyond the three stacks
    """

    def __init__(self):
        self._left = []
        self._right = []
        self._helper = []
        self.moves = 0                  # element transfers, to measure the amortised cost

    def _move(self, source, target):
        target.append(source.pop())
        self.moves += 1

    def push(self, item):
        self._left.append(item)

    def pop(self):
        if not self._left:
            if not self._right:
                raise IndexError("pop from an empty quack")
            self._rebalance(self._right, self._left)
        return self._left.pop()

    def pull(self):
        if not self._right:
            if not self._left:
                raise IndexError("pull from an empty quack")
            self._rebalance(self._left, self._right)
        return self._right.pop()

    def _rebalance(self, full, empty):
        """
        Move the half of `full` that is nearest to the empty side onto `empty`,
        keeping the order of everything. In `full` that half is the BOTTOM part,
        because the empty side's end of the list is at the bottom of the full stack.
        """
        n = len(full)
        keep_top = n // 2                       # items staying in `full` (the far half)
        for _ in range(keep_top):
            self._move(full, self._helper)      # lift the far half out of the way
        while full:
            self._move(full, empty)             # deal the near half across (this reverses it, as needed)
        while self._helper:
            self._move(self._helper, full)      # put the far half back, order restored

    def __len__(self):
        return len(self._left) + len(self._right)

    def to_list(self):
        """Left to right (for inspection and tests)."""
        return self._left[::-1] + self._right


# --- Test Suite ---

def run_tests():
    from collections import deque
    import random

    quack = Quack()
    for value in (1, 2, 3, 4):
        quack.push(value)                       # list is now 4 3 2 1 (left to right)
    ok = quack.to_list() == [4, 3, 2, 1] and quack.pop() == 4 and quack.pull() == 1 and quack.to_list() == [3, 2]
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: {quack.to_list()}")

    quack = Quack()
    ok = len(quack) == 0
    for operation in (quack.pop, quack.pull):
        try:
            operation()
            ok = False
        except IndexError:
            pass
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | pop and pull on an empty quack raise IndexError")

    quack = Quack()
    for value in range(1, 8):
        quack.push(value)
    pulled = [quack.pull() for _ in range(7)]
    print(f"Test 3: {'PASS' if pulled == [1, 2, 3, 4, 5, 6, 7] and len(quack) == 0 else 'FAIL'} | pulling everything returns the oldest first (queue behaviour) | Got: {pulled}")

    quack = Quack()
    for value in range(1, 8):
        quack.push(value)
    popped = [quack.pop() for _ in range(7)]
    print(f"Test 4: {'PASS' if popped == [7, 6, 5, 4, 3, 2, 1] else 'FAIL'} | popping everything returns the newest first (stack behaviour) | Got: {popped}")

    test_number = 4
    for seed, weights in ((167, (1, 1, 1)), (168, (3, 1, 1)), (169, (1, 3, 1)), (170, (1, 1, 3))):
        test_number += 1
        rng = random.Random(seed)
        quack, oracle, bad = Quack(), deque(), None
        for step in range(5000):
            action = rng.choices(("push", "pop", "pull"), weights)[0]
            if action == "push":
                quack.push(step)
                oracle.appendleft(step)
            elif not oracle:
                continue
            elif action == "pop":
                if quack.pop() != oracle.popleft():
                    bad = f"pop mismatch at step {step}"
                    break
            else:
                if quack.pull() != oracle.pop():
                    bad = f"pull mismatch at step {step}"
                    break
            if quack._helper or quack.to_list() != list(oracle):
                bad = f"state mismatch or helper not empty at step {step}"
                break
        print(f"Test {test_number}: {'PASS' if bad is None else 'FAIL'} | 5000 seeded random operations (weights push/pop/pull = {weights}) match collections.deque; the helper stack is empty after every operation | {bad or ''}")

    test_number += 1
    quack, operations = Quack(), 0
    for value in range(20_000):
        quack.push(value)
        operations += 1
    for _ in range(10_000):
        quack.pull()
        quack.pop()
        operations += 2
    print(f"Test {test_number}: {'PASS' if quack.moves <= 4 * operations else 'FAIL'} | alternating pull and pop after 20000 pushes: {quack.moves} element moves over {operations} operations (amortised under 4 per operation)")

    test_number += 1
    quack, operations = Quack(), 0
    for value in range(1000):
        quack.push(value)
        operations += 1
    for _ in range(200_000):                     # a pull then a push, over and over, from a full queue-like state
        quack.pull()
        quack.push(0)
        operations += 2
    for _ in range(200_000):                     # then a pop and a pull alternating on the same quack
        quack.pop()
        quack.pull()
        quack.push(0)
        quack.push(0)
        operations += 4
    print(f"Test {test_number}: {'PASS' if quack.moves <= 4 * operations else 'FAIL'} | repeated worst-case patterns stay amortised O(1): {quack.moves} moves over {operations} operations")


if __name__ == "__main__":
    run_tests()
