"""
This problem was asked by Amazon.

Implement a stack that has the following methods:

push(val), which pushes an element onto the stack
pop(), which pops off and returns the topmost element of the stack. If
    there are no elements in the stack, then it should throw an error or
    return null.
max(), which returns the maximum value in the stack currently. If there
    are no elements in the stack, then it should throw an error or return
    null.

Each method should run in constant time.
"""


class MaxStack:
    def __init__(self):
        self._stack = []
        # Parallel stack: max_stack[i] is the max of _stack[0..i], so its
        # top is always the current overall max without ever rescanning.
        self._max_stack = []

    def push(self, val):
        """Time Complexity: O(1)"""
        self._stack.append(val)
        current_max = val if not self._max_stack else max(val, self._max_stack[-1])
        self._max_stack.append(current_max)

    def pop(self):
        """Time Complexity: O(1)"""
        if not self._stack:
            return None
        self._max_stack.pop()
        return self._stack.pop()

    def max(self):
        """Time Complexity: O(1)"""
        if not self._max_stack:
            return None
        return self._max_stack[-1]


# --- Test Suite ---

def run_tests():
    stack = MaxStack()

    results = []
    results.append(("Test 1", stack.max(), None))          # empty stack

    stack.push(3)
    results.append(("Test 2", stack.max(), 3))

    stack.push(1)
    results.append(("Test 3", stack.max(), 3))

    stack.push(5)
    results.append(("Test 4", stack.max(), 5))

    results.append(("Test 5", stack.pop(), 5))
    results.append(("Test 6", stack.max(), 3))              # max reverts after popping the 5

    stack.push(5)
    stack.push(5)
    results.append(("Test 7", stack.max(), 5))
    results.append(("Test 8", stack.pop(), 5))
    results.append(("Test 9", stack.max(), 5))              # duplicate max still present

    results.append(("Test 10", stack.pop(), 5))
    results.append(("Test 11", stack.pop(), 1))
    results.append(("Test 12", stack.max(), 3))
    results.append(("Test 13", stack.pop(), 3))
    results.append(("Test 14", stack.pop(), None))          # popping an empty stack
    results.append(("Test 15", stack.max(), None))          # empty again

    for name, result, expected in results:
        status = "PASS" if result == expected else "FAIL"
        print(f"{name}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
