"""
This problem was asked by Apple.

Implement a job scheduler which takes in a function f and an integer n, and
calls f after n milliseconds.
"""

import threading


def schedule(f, n, *args, **kwargs):
    """
    Schedules f(*args, **kwargs) to run after n milliseconds on a background
    timer thread, and returns the underlying Timer so callers can cancel()
    it if needed.

    Time Complexity: O(1) to schedule; the callback itself runs after a
    delay of n milliseconds, off the calling thread.
    Space Complexity: O(1)
    """
    timer = threading.Timer(n / 1000.0, f, args=args, kwargs=kwargs)
    timer.daemon = True
    timer.start()
    return timer


# --- Test Suite ---

def run_tests():
    results = []

    # Test 1: callback fires after the requested delay, not before.
    fired = threading.Event()

    def mark_fired():
        fired.set()

    timer1 = schedule(mark_fired, 50)
    fired_before_delay = fired.is_set()   # should be False, we just started it
    timer1.join(timeout=1.0)
    results.append(not fired_before_delay and fired.is_set())

    # Test 2: arguments are passed through correctly.
    captured = []
    timer2 = schedule(lambda x, y: captured.append(x + y), 20, 3, y=4)
    timer2.join(timeout=1.0)
    results.append(captured == [7])

    # Test 3: cancel() prevents the callback from firing.
    cancel_fired = threading.Event()
    timer3 = schedule(cancel_fired.set, 100)
    timer3.cancel()
    timer3.join(timeout=1.0)
    results.append(not cancel_fired.is_set())

    for i, passed in enumerate(results, 1):
        print(f"Test {i}: {'PASS' if passed else 'FAIL'}")


if __name__ == "__main__":
    run_tests()
