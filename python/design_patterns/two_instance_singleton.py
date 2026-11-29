"""
This problem was asked by Microsoft.

Implement the singleton pattern with a twist. First, instead of storing
one instance, store two instances. And in every even call of
getInstance(), return the first instance and in every odd call of
getInstance(), return the second instance
"""

import threading
from collections import Counter


class TwoInstanceSingleton:
    """
    Holds at most two instances for the whole class and alternates
    between them on every get_instance() call.

    Parity convention: calls are numbered from 0, so the 1st call is
    call 0 (even) and returns the first instance, the 2nd call returns
    the second, and so on. (Numbering from 1 would simply swap which
    instance comes first.)

    Instances are created lazily, only when their slot is first needed.
    A lock makes the call counter and creation thread-safe, so exactly two
    instances ever exist even under concurrent callers.

    Time Complexity: O(1) per call
    Space Complexity: O(1)
    """

    _instances = [None, None]
    _calls = 0
    _lock = threading.Lock()

    def __init__(self, slot):
        # Use get_instance(); constructing directly would bypass the pattern.
        self.slot = slot

    @classmethod
    def get_instance(cls):
        with cls._lock:
            slot = cls._calls % 2
            cls._calls += 1
            if cls._instances[slot] is None:
                cls._instances[slot] = cls(slot)
            return cls._instances[slot]

    @classmethod
    def _reset(cls):
        """Test helper: forget all instances and the call counter."""
        with cls._lock:
            cls._instances = [None, None]
            cls._calls = 0


# --- Test Suite ---

def run_tests():
    S = TwoInstanceSingleton

    # One class, five consecutive calls (the alternation is global state,
    # so a fresh object per case would hide a broken implementation).
    S._reset()
    got = [S.get_instance() for _ in range(5)]

    slots = [inst.slot for inst in got]
    print(f"Test 1: {'PASS' if slots == [0, 1, 0, 1, 0] else 'FAIL'} | five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: {slots}")

    same_pattern = got[0] is got[2] is got[4] and got[1] is got[3]
    print(f"Test 2: {'PASS' if same_pattern else 'FAIL'} | even calls share one object, odd calls the other")

    print(f"Test 3: {'PASS' if got[0] is not got[1] else 'FAIL'} | the two instances are distinct objects")

    S._reset()
    unique = {id(S.get_instance()) for _ in range(20)}
    print(f"Test 4: {'PASS' if len(unique) == 2 else 'FAIL'} | only two instances ever exist over 20 calls | Expected: 2, Got: {len(unique)}")

    S._reset()
    S.get_instance()
    lazy = S._instances[0] is not None and S._instances[1] is None
    print(f"Test 5: {'PASS' if lazy else 'FAIL'} | second instance not created until needed")

    # 10 threads x 10 calls = 100 calls. Whatever the interleaving, the
    # lock makes the counter alternate globally: each slot is returned
    # exactly 50 times and only two objects are ever created.
    S._reset()
    results = []
    results_lock = threading.Lock()

    def worker():
        for _ in range(10):
            inst = S.get_instance()
            with results_lock:
                results.append(inst)

    threads = [threading.Thread(target=worker) for _ in range(10)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    per_slot = Counter(inst.slot for inst in results)
    ok = per_slot == {0: 50, 1: 50} and len({id(inst) for inst in results}) == 2
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | thread-safe: 100 concurrent calls | Expected: {{0: 50, 1: 50}}, Got: {dict(per_slot)}")


if __name__ == "__main__":
    run_tests()
