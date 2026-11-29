"""
This problem was asked by Facebook.

Given a function f, and N return a debounced f of N milliseconds.

That is, as long as the debounced f continues to be invoked, f itself
will not be called for N milliseconds.
"""

import threading


class ThreadingScheduler:
    """Real-time scheduler: runs the callback on a daemon timer thread."""

    def schedule(self, delay_ms, fn):
        timer = threading.Timer(delay_ms / 1000.0, fn)
        timer.daemon = True
        timer.start()
        return timer

    def cancel(self, handle):
        handle.cancel()


class FakeScheduler:
    """Manually advanced clock so tests never sleep."""

    def __init__(self):
        self.now = 0
        self._pending = {}     # handle -> (due_time, fn)
        self._next_handle = 0

    def schedule(self, delay_ms, fn):
        handle = self._next_handle
        self._next_handle += 1
        self._pending[handle] = (self.now + delay_ms, fn)
        return handle

    def cancel(self, handle):
        self._pending.pop(handle, None)

    def advance(self, ms):
        target = self.now + ms
        while True:
            due = [(t, h) for h, (t, _) in self._pending.items() if t <= target]
            if not due:
                break
            due_time, handle = min(due)
            _, fn = self._pending.pop(handle)
            self.now = due_time
            fn()
        self.now = target


def debounce(f, n_ms, scheduler=None):
    """
    Trailing-edge debounce. The returned function remembers one pending
    timer: every call cancels the previous timer and schedules a new one
    n_ms in the future that will invoke f with that call's arguments. So
    f runs only once calls have been quiet for n_ms, and it receives the
    arguments of the *last* call in the burst.

    The scheduler is injectable so tests can drive time manually instead
    of sleeping; the default uses real threading timers.

    Time Complexity: O(1) per call
    Space Complexity: O(1)
    """
    scheduler = scheduler or ThreadingScheduler()
    lock = threading.Lock()
    pending = [None]

    def debounced(*args, **kwargs):
        with lock:
            if pending[0] is not None:
                scheduler.cancel(pending[0])
            pending[0] = scheduler.schedule(n_ms, lambda: f(*args, **kwargs))

    return debounced


# --- Test Suite ---

def run_tests():
    calls = []
    scheduler = FakeScheduler()
    d = debounce(lambda value: calls.append(value), 100, scheduler)

    d("a")                 # t=0   -> would fire at 100
    scheduler.advance(50)
    d("b")                 # t=50  -> would fire at 150
    scheduler.advance(50)
    d("c")                 # t=100 -> fires at 200

    scheduler.advance(99)  # t=199: still inside the window
    print(f"Test 1: {'PASS' if calls == [] else 'FAIL'} | f not called during the quiet window | Expected: [], Got: {calls}")

    scheduler.advance(1)   # t=200
    print(f"Test 2: {'PASS' if calls == ['c'] else 'FAIL'} | fires once, with the last call's args | Expected: ['c'], Got: {calls}")

    d("d")
    scheduler.advance(100)
    print(f"Test 3: {'PASS' if calls == ['c', 'd'] else 'FAIL'} | a later burst fires separately | Expected: ['c', 'd'], Got: {calls}")

    calls2 = []
    scheduler2 = FakeScheduler()
    d2 = debounce(lambda value: calls2.append(value), 100, scheduler2)
    scheduler2.advance(1000)
    print(f"Test 4: {'PASS' if calls2 == [] else 'FAIL'} | never invoked -> f never called | Expected: [], Got: {calls2}")

    # Continuous invocation every 50ms keeps postponing f indefinitely.
    for i in range(10):
        d2(i)
        if i < 9:
            scheduler2.advance(50)
    scheduler2.advance(99)
    before = list(calls2)
    scheduler2.advance(1)
    ok = before == [] and calls2 == [9]
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | steady invocations postpone f until quiet | Expected: [] then [9], Got: {before} then {calls2}")

    # Positional and keyword arguments both pass through.
    calls3 = []
    scheduler3 = FakeScheduler()
    d3 = debounce(lambda x, y=0: calls3.append((x, y)), 10, scheduler3)
    d3(1, y=2)
    scheduler3.advance(10)
    print(f"Test 6: {'PASS' if calls3 == [(1, 2)] else 'FAIL'} | args and kwargs forwarded | Expected: [(1, 2)], Got: {calls3}")


if __name__ == "__main__":
    run_tests()
