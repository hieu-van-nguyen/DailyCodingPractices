"""
This problem was asked by Bloomberg.

There are N prisoners standing in a circle, waiting to be executed. The
executions are carried out starting with the kth person, and removing
every successive kth person going clockwise until there is no one left.

Given N and k, write an algorithm to determine where a prisoner should
stand in order to be the last survivor.

For example, if N = 5 and k = 2, the order of executions would be
[2, 4, 1, 5, 3], so you should return 3.

Bonus: Find an O(log N) solution if k = 2
"""


def last_survivor(n, k):
    """
    The Josephus recurrence. With one prisoner the survivor is position 0
    (counting from 0). After the first execution of a circle of m, the
    count restarts k places further round with m - 1 people, so the
    survivor of m, in the numbering of the larger circle, is
    (survivor of m - 1 + k) mod m. Build up from m = 1 to n, then add 1 for
    the prompt's 1-based positions.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if n < 1 or k < 1:
        raise ValueError("n and k must be at least 1")

    survivor = 0
    for people in range(2, n + 1):
        survivor = (survivor + k) % people
    return survivor + 1


def last_survivor_k2(n):
    """
    Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with
    2^m the highest power of two not above n and 0 <= L < 2^m; the survivor
    is 2L + 1. Equivalently, rotate the binary digits of n left by one
    place, moving the leading 1 to the end. (After the first L executions
    only 2^m people remain, and in such a circle the person who started the
    counting always survives; that person is at position 2L + 1.)

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    if n < 1:
        raise ValueError("n must be at least 1")
    highest_power = 1 << (n.bit_length() - 1)
    return 2 * (n - highest_power) + 1


def execution_order(n, k):
    """Independent oracle: literally simulate the circle and record who is executed, in order."""
    people = list(range(1, n + 1))
    order, index = [], 0
    while people:
        index = (index + k - 1) % len(people)
        order.append(people.pop(index))
    return order


# --- Test Suite ---

def run_tests():
    order = execution_order(5, 2)
    print(f"Test 1: {'PASS' if order == [2, 4, 1, 5, 3] else 'FAIL'} | simulated order for N=5, k=2 matches the prompt | Got: {order}")

    result = last_survivor(5, 2)
    print(f"Test 2: {'PASS' if result == 3 else 'FAIL'} | prompt example | Expected: 3, Got: {result}")

    test_cases = [(1, 1, 1), (1, 7, 1), (2, 2, 1), (3, 2, 3), (7, 3, 4), (10, 2, 5), (41, 3, 31), (6, 1, 6)]
    test_number = 2
    for n, k, expected in test_cases:
        test_number += 1
        result = last_survivor(n, k)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | N={n}, k={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [(n, k) for n in range(1, 40) for k in range(1, 12) if last_survivor(n, k) != execution_order(n, k)[-1]]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: {bad[:3]}")

    test_number += 1
    bad = [n for n in range(1, 2000) if last_survivor_k2(n) != last_survivor(n, 2)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: {bad[:3]}")

    test_number += 1
    n = 10 ** 18
    result = last_survivor_k2(n)
    highest = 1 << (n.bit_length() - 1)
    print(f"Test {test_number}: {'PASS' if result == 2 * (n - highest) + 1 and 1 <= result <= n else 'FAIL'} | N = 10^18 is instant with the closed form | Got: {result}")

    for n, k in ((0, 2), (5, 0)):
        test_number += 1
        try:
            last_survivor(n, k)
            print(f"Test {test_number}: FAIL | N={n}, k={k} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | N={n}, k={k} raises ValueError")


if __name__ == "__main__":
    run_tests()
