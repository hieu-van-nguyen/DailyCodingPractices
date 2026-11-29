"""
This problem was asked by Postmates.

The “active time” of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:

(delivery id, timestamp, pickup/dropoff)
Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.

For example, if the input is the following:

(1, 1573280047, 'pickup')
(1, 1570320725, 'dropoff')
(2, 1570321092, 'pickup')
(3, 1570321212, 'pickup')
(3, 1570322352, 'dropoff')
(2, 1570323012, 'dropoff')
The total active time would be 1260 seconds.
"""


def total_active_time(events):
    """
    The courier is "active" at any moment when at least one picked-up order
    has not yet been dropped off; overlapping deliveries are counted once
    (picking up three orders and dropping them all at once is one stretch of
    time, not three). Sweep the events in time order, keeping the number of
    orders on board, and add up the time spent with that number above zero.
    Equal timestamps are processed pickups first, so back-to-back orders
    (a dropoff at the instant of the next pickup) do not matter either way.

    events: iterable of (delivery_id, timestamp, 'pickup' | 'dropoff') in any
    order. ValueError for an unknown kind, a delivery picked up twice, a
    dropoff without a pickup, a dropoff earlier than its pickup, or a
    delivery never dropped off.

    Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped
    off (1570320725) long before its listed pickup (1573280047), which is
    invalid input and raises ValueError here, and the remaining deliveries 2
    and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not
    1260. The documented behaviour is the one above.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    pickups = {}
    dropped = set()
    ordered = sorted(events, key=lambda e: (e[1], e[2] != "pickup"))
    for delivery, timestamp, kind in ordered:
        if kind == "pickup":
            if delivery in pickups:
                raise ValueError(f"delivery {delivery} picked up twice")
            pickups[delivery] = timestamp
        elif kind == "dropoff":
            if delivery not in pickups:
                raise ValueError(f"delivery {delivery} dropped off before it was picked up")
            if delivery in dropped:
                raise ValueError(f"delivery {delivery} dropped off twice")
            dropped.add(delivery)
        else:
            raise ValueError(f"unknown event kind {kind!r}")
    if len(dropped) != len(pickups):
        missing = sorted(set(pickups) - dropped, key=str)
        raise ValueError(f"deliveries never dropped off: {missing}")

    total, on_board, since = 0, 0, None
    for delivery, timestamp, kind in ordered:
        if kind == "pickup":
            if on_board == 0:
                since = timestamp
            on_board += 1
        else:
            on_board -= 1
            if on_board == 0:
                total += timestamp - since
    return total


def total_active_time_by_merging(events):
    """Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals."""
    starts, ends = {}, {}
    for delivery, timestamp, kind in events:
        (starts if kind == "pickup" else ends)[delivery] = timestamp
    intervals = sorted((starts[d], ends[d]) for d in starts)
    total, current_end = 0, None
    for start, end in intervals:
        if current_end is None or start > current_end:
            total += end - start
            current_end = end
        elif end > current_end:
            total += end - current_end
            current_end = end
    return total


# --- Test Suite ---

def run_tests():
    import random

    prompt = [(1, 1573280047, "pickup"), (1, 1570320725, "dropoff"), (2, 1570321092, "pickup"),
              (3, 1570321212, "pickup"), (3, 1570322352, "dropoff"), (2, 1570323012, "dropoff")]
    try:
        total_active_time(prompt)
        ok = False
    except ValueError:
        ok = True
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): ValueError")

    rest = prompt[2:]
    result = total_active_time(rest)
    print(f"Test 2: {'PASS' if result == 1920 == total_active_time_by_merging(rest) else 'FAIL'} | deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 = 1920 (not 1260) | Got: {result}")

    fixed = [(1, 1570320047, "pickup")] + prompt[1:]
    result = total_active_time(fixed)
    print(f"Test 3: {'PASS' if result == 678 + 1920 == total_active_time_by_merging(fixed) else 'FAIL'} | with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: {result}")

    test_cases = [
        ([], 0),
        ([(1, 10, "pickup"), (1, 25, "dropoff")], 15),
        ([(1, 10, "pickup"), (1, 20, "dropoff"), (2, 30, "pickup"), (2, 35, "dropoff")], 15),      # a gap in between is idle
        ([(1, 10, "pickup"), (2, 15, "pickup"), (1, 20, "dropoff"), (2, 30, "dropoff")], 20),       # partial overlap
        ([(2, 30, "dropoff"), (1, 20, "dropoff"), (2, 15, "pickup"), (1, 10, "pickup")], 20),       # same, shuffled
        ([(1, 10, "pickup"), (1, 20, "dropoff"), (2, 20, "pickup"), (2, 30, "dropoff")], 20),       # back to back
        ([(1, 5, "pickup"), (1, 5, "dropoff")], 0),                                                 # instantaneous
        ([("a", 0, "pickup"), ("b", 1, "pickup"), ("c", 2, "pickup"), ("c", 3, "dropoff"), ("b", 4, "dropoff"), ("a", 10, "dropoff")], 10),
    ]
    test_number = 3
    for events, expected in test_cases:
        test_number += 1
        result = total_active_time(events)
        print(f"Test {test_number}: {'PASS' if result == expected == total_active_time_by_merging(events) else 'FAIL'} | {len(events)} events | Expected: {expected}, Got: {result}")

    invalid = [[(1, 10, "pickup")], [(1, 10, "dropoff")], [(1, 10, "pickup"), (1, 12, "pickup"), (1, 20, "dropoff")],
               [(1, 10, "pickup"), (1, 20, "dropoff"), (1, 30, "dropoff")], [(1, 10, "pickup"), (1, 20, "teleport")],
               [(1, 20, "pickup"), (1, 10, "dropoff")]]
    test_number += 1
    accepted = []
    for events in invalid:
        try:
            total_active_time(events)
            accepted.append(events)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not accepted else 'FAIL'} | unmatched, repeated, unknown or out-of-order events raise ValueError | Accepted: {accepted}")

    test_number += 1
    rng = random.Random(179)
    bad = []
    for _ in range(1000):
        events = []
        for delivery in range(rng.randint(0, 8)):
            start = rng.randint(0, 100)
            events += [(delivery, start, "pickup"), (delivery, start + rng.randint(0, 40), "dropoff")]
        rng.shuffle(events)
        if total_active_time(events) != total_active_time_by_merging(events):
            bad.append(events)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random shuffled courier days equal the merged-intervals total | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
