"""
This problem was asked by Google.

Given an iterator with methods next() and hasNext(), create a wrapper
iterator, PeekableInterface, which also implements peek(). peek shows
the next element that would be returned on next().

Here is the interface:

class PeekableInterface(object):
    def __init__(self, iterator):
        pass

    def peek(self):
        pass

    def next(self):
        pass

    def hasNext(self):
        pass
"""


class ListIterator:
    """The underlying iterator the prompt assumes: next() and hasNext()."""

    def __init__(self, items):
        self._items = list(items)
        self._position = 0

    def hasNext(self):
        return self._position < len(self._items)

    def next(self):
        if not self.hasNext():
            raise StopIteration
        value = self._items[self._position]
        self._position += 1
        return value


class PeekableInterface(object):
    """
    Wraps an iterator and buffers at most one element. peek() pulls the
    next element out of the underlying iterator into the buffer (only if
    the buffer is empty) and returns it without consuming it; next()
    returns the buffered element if there is one, otherwise reads
    straight from the underlying iterator. Repeated peek() calls
    therefore return the same value and never advance the iteration.

    peek() and next() raise StopIteration when the iterator is exhausted.

    Time Complexity: O(1) per operation
    Space Complexity: O(1)
    """

    _EMPTY = object()

    def __init__(self, iterator):
        self._iterator = iterator
        self._buffer = self._EMPTY

    def peek(self):
        if self._buffer is self._EMPTY:
            self._buffer = self._iterator.next()
        return self._buffer

    def next(self):
        if self._buffer is not self._EMPTY:
            value, self._buffer = self._buffer, self._EMPTY
            return value
        return self._iterator.next()

    def hasNext(self):
        return self._buffer is not self._EMPTY or self._iterator.hasNext()


# --- Test Suite ---

def run_tests():
    p = PeekableInterface(ListIterator([1, 2, 3]))

    # peek, peek, next, peek, next -- the double peek is the discriminator
    # for an implementation that advances on peek().
    sequence = [p.peek(), p.peek(), p.next(), p.peek(), p.next()]
    print(f"Test 1: {'PASS' if sequence == [1, 1, 1, 2, 2] else 'FAIL'} | peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: {sequence}")

    print(f"Test 2: {'PASS' if p.hasNext() and p.next() == 3 else 'FAIL'} | last element still available")
    print(f"Test 3: {'PASS' if not p.hasNext() else 'FAIL'} | hasNext False once exhausted")

    for name, call in (("peek()", p.peek), ("next()", p.next)):
        try:
            call()
            print(f"Test 4: FAIL | {name} when exhausted | Expected: StopIteration, Got: no exception")
        except StopIteration:
            print(f"Test 4: PASS | {name} when exhausted raises StopIteration")

    q = PeekableInterface(ListIterator([10, 20]))
    ok = q.hasNext() and q.peek() == 10 and q.hasNext() and q.next() == 10
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | hasNext is True with a peeked element buffered")

    # peek of the final element, then hasNext must still be True until consumed.
    q.peek()
    ok = q.hasNext() and q.next() == 20 and not q.hasNext()
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | final element peeked, then consumed")

    r = PeekableInterface(ListIterator([]))
    print(f"Test 7: {'PASS' if not r.hasNext() else 'FAIL'} | empty iterator")

    s = PeekableInterface(ListIterator([None, 0]))
    seen = [s.peek(), s.next(), s.peek(), s.next()]
    print(f"Test 8: {'PASS' if seen == [None, None, 0, 0] else 'FAIL'} | falsy values (None, 0) are not mistaken for 'empty' | Got: {seen}")


if __name__ == "__main__":
    run_tests()
