"""
This problem was asked by Two Sigma.

You’re tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.

Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
"""

import heapq
from fractions import Fraction


class StockPriceTracker:
    """
    Datapoints live in a dict timestamp -> price, together with a running
    exact sum (a Fraction, so repeated add/remove never drifts the way a
    float total would) and a count. average() is therefore O(1).
    max() and min() use a max-heap and a min-heap of (price, timestamp)
    entries with lazy deletion: update and remove do not search the heaps; an
    entry is simply ignored, and popped, when it surfaces on top while the
    dict no longer holds that exact (timestamp, price). Each entry is popped
    at most once, so every operation is O(log n) amortised.

    "All values seen thus far" is read as the datapoints currently held:
    an updated point counts with its new price, and a removed point no
    longer counts. max, min and average return None when there are none.
    add on an existing timestamp raises ValueError (use update); update or
    remove on an unknown timestamp raises KeyError. Prices must be finite
    numbers.

    Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
    Space Complexity: O(n + number of updates) until stale heap entries are purged
    """

    def __init__(self):
        self._prices = {}
        self._max_heap = []                      # (-price, timestamp)
        self._min_heap = []                      # (price, timestamp)
        self._total = Fraction(0)

    @staticmethod
    def _check_price(price):
        if isinstance(price, bool) or not isinstance(price, (int, float, Fraction)) or price != price or price in (float("inf"), float("-inf")):
            raise ValueError(f"price must be a finite number, got {price!r}")

    def _push(self, timestamp, price):
        heapq.heappush(self._max_heap, (-price, timestamp))
        heapq.heappush(self._min_heap, (price, timestamp))

    def add(self, timestamp, price):
        self._check_price(price)
        if timestamp in self._prices:
            raise ValueError(f"timestamp {timestamp} already has a price; use update")
        self._prices[timestamp] = price
        self._total += Fraction(price)
        self._push(timestamp, price)

    def update(self, timestamp, price):
        self._check_price(price)
        old = self._prices[timestamp]            # KeyError if unknown
        self._total += Fraction(price) - Fraction(old)
        self._prices[timestamp] = price
        if price != old:
            self._push(timestamp, price)

    def remove(self, timestamp):
        old = self._prices.pop(timestamp)        # KeyError if unknown
        self._total -= Fraction(old)

    def max(self):
        heap = self._max_heap
        while heap and self._prices.get(heap[0][1]) != -heap[0][0]:
            heapq.heappop(heap)
        return -heap[0][0] if heap else None

    def min(self):
        heap = self._min_heap
        while heap and self._prices.get(heap[0][1]) != heap[0][0]:
            heapq.heappop(heap)
        return heap[0][0] if heap else None

    def average(self):
        return float(self._total / len(self._prices)) if self._prices else None

    def __len__(self):
        return len(self._prices)


# --- Test Suite ---

def run_tests():
    import random

    tracker = StockPriceTracker()
    ok = tracker.max() is None and tracker.min() is None and tracker.average() is None and len(tracker) == 0
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | an empty tracker has no max, min or average")

    tracker.add(1600000000, 100.0)
    tracker.add(1600000060, 105.5)
    tracker.add(1600000120, 98.25)
    ok = tracker.max() == 105.5 and tracker.min() == 98.25 and abs(tracker.average() - (100 + 105.5 + 98.25) / 3) < 1e-12
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | three datapoints: max 105.5, min 98.25, average {tracker.average():.4f}")

    tracker.update(1600000060, 90.0)
    ok = tracker.max() == 100.0 and tracker.min() == 90.0 and abs(tracker.average() - (100 + 90 + 98.25) / 3) < 1e-12
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | updating the old maximum down to 90 moves max to 100 and min to 90 | Got: {tracker.max()}, {tracker.min()}")

    tracker.remove(1600000000)
    ok = tracker.max() == 98.25 and tracker.min() == 90.0 and len(tracker) == 2
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | removing the 100 datapoint leaves max 98.25 | Got: {tracker.max()}")

    tracker.update(1600000060, 90.0)
    tracker.update(1600000060, 99.0)
    tracker.update(1600000060, 90.0)
    ok = tracker.min() == 90.0 and tracker.max() == 98.25
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | a price going away and coming back is handled (stale heap entries are never trusted)")

    errors = 0
    for action in (lambda: tracker.add(1600000060, 1), lambda: tracker.update(5, 1), lambda: tracker.remove(5),
                   lambda: tracker.add(7, float("nan")), lambda: tracker.add(7, "9"), lambda: tracker.add(7, float("inf")), lambda: tracker.add(7, True)):
        try:
            action()
        except (ValueError, KeyError):
            errors += 1
    print(f"Test 6: {'PASS' if errors == 7 and len(tracker) == 2 else 'FAIL'} | duplicate add, unknown update/remove and non-finite or non-numeric prices are rejected without changing state")

    tracker = StockPriceTracker()
    for i in range(1000):
        tracker.add(i, 0.1)
    for i in range(1000):
        tracker.remove(i)
    tracker.add(5, 0.1)
    print(f"Test 7: {'PASS' if tracker.average() == 0.1 else 'FAIL'} | the exact running sum has no float drift after 1000 adds and removes (average is exactly 0.1) | Got: {tracker.average()!r}")

    test_number = 7
    for seed, span in ((176, 8), (177, 60), (178, 1000)):
        test_number += 1
        rng = random.Random(seed)
        tracker, oracle, bad = StockPriceTracker(), {}, None
        for step in range(5000):
            timestamp = rng.randrange(span)
            price = rng.choice((rng.randint(1, 50), round(rng.uniform(1, 50), 2)))
            if timestamp not in oracle:
                tracker.add(timestamp, price)
                oracle[timestamp] = price
            elif rng.random() < 0.5:
                tracker.update(timestamp, price)
                oracle[timestamp] = price
            else:
                tracker.remove(timestamp)
                del oracle[timestamp]
            if oracle:
                exact = float(sum(Fraction(v) for v in oracle.values()) / len(oracle))
                if tracker.max() != max(oracle.values()) or tracker.min() != min(oracle.values()) or tracker.average() != exact:
                    bad = f"mismatch at step {step}"
                    break
            elif tracker.max() is not None or tracker.average() is not None:
                bad = f"expected empty at step {step}"
                break
        print(f"Test {test_number}: {'PASS' if bad is None else 'FAIL'} | 5000 seeded random add/update/remove over {span} timestamps: max, min and average match a recomputation after every step | {bad or ''}")


if __name__ == "__main__":
    run_tests()
