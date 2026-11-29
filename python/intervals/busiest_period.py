"""
This problem was asked by Amazon.

You are given a list of data entries that represent entries and exits of
groups of people into a building. An entry looks like this:

{"timestamp": 1526579928, count: 3, "type": "enter"}

This means 3 people entered the building. An exit looks like this:

{"timestamp": 1526580382, count: 2, "type": "exit"}

This means that 2 people exited the building. timestamp is in Unix time.

Find the busiest period in the building, that is, the time with the most
people in the building. Return it as a pair of (start, end) timestamps.
You can assume the building always starts off and ends up empty, i.e.
with 0 people inside.

(The prompt's example writes `count` without quotes; the key is "count"
in the data used here.)
"""


def busiest_period(entries):
    """
    Sweep line. Events are grouped by timestamp and sorted; after
    applying *every* event at one timestamp the occupancy is constant
    until the next timestamp, so that interval [timestamp, next_timestamp)
    is a candidate. Grouping matters: if people exit and others enter at
    the same instant, only the net change counts, so a momentary
    enters-first peak that never really existed is not reported.

    Returns (start, end) of the first period (earliest) that holds the
    maximum occupancy, or None for no entries. The input need not be
    sorted and is not modified.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if not entries:
        return None

    net_change = {}
    for entry in entries:
        delta = entry["count"] if entry["type"] == "enter" else -entry["count"]
        net_change[entry["timestamp"]] = net_change.get(entry["timestamp"], 0) + delta

    timestamps = sorted(net_change)
    occupancy = 0
    best_count, best_period = -1, None
    for i, timestamp in enumerate(timestamps[:-1]):
        occupancy += net_change[timestamp]
        if occupancy > best_count:
            best_count = occupancy
            best_period = (timestamp, timestamps[i + 1])
    return best_period


# --- Test Suite ---

def run_tests():
    def enter(ts, count):
        return {"timestamp": ts, "count": count, "type": "enter"}

    def leave(ts, count):
        return {"timestamp": ts, "count": count, "type": "exit"}

    # occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
    entries = [enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4)]
    result = busiest_period(entries)
    print(f"Test 1: {'PASS' if result == (3, 5) else 'FAIL'} | single peak | Expected: (3, 5), Got: {result}")

    shuffled = [leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)]
    snapshot = list(shuffled)
    result = busiest_period(shuffled)
    print(f"Test 2: {'PASS' if result == (3, 5) and shuffled == snapshot else 'FAIL'} | unsorted input, input unchanged | Got: {result}")

    # Two equal peaks -> the earliest is returned.
    entries = [enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2)]
    result = busiest_period(entries)
    print(f"Test 3: {'PASS' if result == (1, 3) else 'FAIL'} | tie goes to the earliest period | Expected: (1, 3), Got: {result}")

    # At t=4 two leave while three arrive: net +1, so occupancy is 3 on
    # [4, 9). A naive "enters first" sweep would see a phantom peak of 5.
    entries = [enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3)]
    result = busiest_period(entries)
    print(f"Test 4: {'PASS' if result == (4, 9) else 'FAIL'} | simultaneous enter/exit uses the net change | Expected: (4, 9), Got: {result}")

    print(f"Test 5: {'PASS' if busiest_period([]) is None else 'FAIL'} | no entries | Expected: None")

    result = busiest_period([enter(10, 4), leave(20, 4)])
    print(f"Test 6: {'PASS' if result == (10, 20) else 'FAIL'} | a single visit | Expected: (10, 20), Got: {result}")

    # Realistic Unix timestamps.
    entries = [enter(1526579928, 3), enter(1526580000, 1), leave(1526580382, 2), leave(1526580500, 2)]
    result = busiest_period(entries)
    print(f"Test 7: {'PASS' if result == (1526580000, 1526580382) else 'FAIL'} | Unix timestamps | Got: {result}")


if __name__ == "__main__":
    run_tests()
