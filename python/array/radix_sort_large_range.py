"""
This problem was asked by Amazon.

Given an array of a million integers between zero and a billion, out of
order, how can you efficiently sort it? Assume that you cannot store an
array of a billion elements in memory.
"""


def radix_sort(nums, bits_per_pass=15):
    """
    LSD (least significant digit) radix sort. A direct counting sort would
    need a table with one slot per possible value, a billion of them, which
    is exactly what the prompt rules out. Instead, split every number into
    digits of `bits_per_pass` bits and sort by one digit at a time, least
    significant first, each pass with a small bucket table (2^15 = 32768
    buckets) and keeping the previous order among equal digits (stability
    is what makes the passes combine into a full sort). Numbers below a
    billion need 30 bits, so two passes of 15 bits suffice; the number of
    passes adapts to the largest value present.

    Cost for n numbers below 2^b: about ceil(b / bits_per_pass) passes of
    O(n + 2^bits_per_pass), i.e. O(n) for a fixed range, versus O(n log n)
    for a comparison sort. Memory is O(n + 2^bits_per_pass), nowhere near a
    billion. (A comparison sort such as the built-in sort is also fine at
    a million elements; radix sort shows how to exploit the bounded range.
    For data too big for memory one would sort chunks and merge them.)

    Returns a new sorted list; the input is not modified. Negative numbers
    raise ValueError.

    Time Complexity: O(passes * (n + 2^bits_per_pass))
    Space Complexity: O(n + 2^bits_per_pass)
    """
    if any(x < 0 for x in nums):
        raise ValueError("numbers must be non-negative")
    if bits_per_pass < 1:
        raise ValueError("bits_per_pass must be at least 1")

    result = list(nums)
    if len(result) < 2:
        return result

    mask = (1 << bits_per_pass) - 1
    largest = max(result)
    shift = 0
    while largest >> shift:
        buckets = [[] for _ in range(mask + 1)]
        for x in result:
            buckets[(x >> shift) & mask].append(x)
        result = [x for bucket in buckets for x in bucket]
        shift += bits_per_pass
    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([], []),
        ([5], [5]),
        ([3, 1, 2], [1, 2, 3]),
        ([0, 0, 0], [0, 0, 0]),
        ([1000000000, 0, 999999999, 1], [0, 1, 999999999, 1000000000]),
        ([2, 2, 1, 1, 3, 3], [1, 1, 2, 2, 3, 3]),
        ([32768, 1, 32767, 65536, 32769], [1, 32767, 32768, 32769, 65536]),   # digit boundaries at 2^15
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        snapshot = list(nums)
        result = radix_sort(nums)
        print(f"Test {test_number}: {'PASS' if result == expected and nums == snapshot else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    rng = random.Random(71)

    test_number += 1
    bad = []
    for bits in (1, 3, 8, 15, 16):
        data = [rng.randrange(10 ** 9 + 1) for _ in range(3000)]
        if radix_sort(data, bits_per_pass=bits) != sorted(data):
            bad.append(bits)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: {bad}")

    test_number += 1
    import time
    data = [rng.randrange(10 ** 9 + 1) for _ in range(1000000)]
    started = time.perf_counter()
    result = radix_sort(data)
    elapsed = time.perf_counter() - started
    ok = result == sorted(data) and elapsed < 10
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | one million integers up to a billion, equal to the built-in sort | Radix took {elapsed:.2f}s")

    test_number += 1
    try:
        radix_sort([3, -1])
        print(f"Test {test_number}: FAIL | negative number | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative number raises ValueError")


if __name__ == "__main__":
    run_tests()
