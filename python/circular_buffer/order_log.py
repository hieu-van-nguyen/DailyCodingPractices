"""
This problem was asked by Twitter.

You run an e-commerce website and want to record the last N order ids in a
log. Implement a data structure to accomplish this, with the following API:

record(order_id): adds the order_id to the log
get_last(i): gets the ith last element from the log. i is guaranteed to be
smaller than or equal to N.

You should be as efficient with time and space as possible.

Design note: get_last uses 1-based indexing, matching "the 1st last / most
recent element" as i=1, up through i=N for the oldest element still
retained in the last-N window.
"""


class OrderLog:
    """
    Fixed-size circular buffer of capacity N. Only the most recent N
    order ids are ever kept; older ones are overwritten in place.

    Time Complexity: O(1) for both record and get_last
    Space Complexity: O(N)
    """

    def __init__(self, capacity):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self._buffer = [None] * capacity
        self._total_recorded = 0

    def record(self, order_id):
        idx = self._total_recorded % self.capacity
        self._buffer[idx] = order_id
        self._total_recorded += 1

    def get_last(self, i):
        available = min(self._total_recorded, self.capacity)
        if i < 1 or i > available:
            raise IndexError(f"i must be between 1 and {available}, got {i}")

        idx = (self._total_recorded - i) % self.capacity
        return self._buffer[idx]


# --- Test Suite ---

def run_tests():
    results = []

    # Test 1: basic most-recent lookup (i=1).
    log = OrderLog(3)
    for order_id in (10, 20, 30, 40, 50):
        log.record(order_id)
    results.append(log.get_last(1) == 50)

    # Test 2: i=N returns the oldest order still retained (wraparound past
    # capacity has already overwritten 10 and 20).
    results.append(log.get_last(3) == 30)

    # Test 3: middle index.
    results.append(log.get_last(2) == 40)

    # Test 4: log with fewer records than capacity.
    small_log = OrderLog(5)
    small_log.record(1)
    small_log.record(2)
    results.append(small_log.get_last(1) == 2 and small_log.get_last(2) == 1)

    # Test 5: out-of-range i raises.
    try:
        small_log.get_last(3)
        results.append(False)
    except IndexError:
        results.append(True)

    # Test 6: i=0 raises.
    try:
        log.get_last(0)
        results.append(False)
    except IndexError:
        results.append(True)

    for idx, passed in enumerate(results, 1):
        print(f"Test {idx}: {'PASS' if passed else 'FAIL'}")


if __name__ == "__main__":
    run_tests()
