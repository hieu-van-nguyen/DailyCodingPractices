"""
This problem was asked by Salesforce.

Given an array of integers, find the maximum XOR of any two elements
"""


def max_xor_pair(nums):
    """
    Binary trie. Insert every number as a fixed-width string of bits, most
    significant bit first. To find the best partner for x, walk down the
    trie and at each level prefer the child holding the OPPOSITE bit (it
    makes that bit of the XOR a 1, and a high bit outweighs all lower ones);
    fall back to the same bit only when the opposite one doesn't exist.
    The best XOR over all x is the answer.

    The two elements must be different positions of the array (equal
    values at two positions XOR to 0). Fewer than two elements, or a
    negative number, raise ValueError.

    Time Complexity: O(n * b) for b bits per number
    Space Complexity: O(n * b)
    """
    if len(nums) < 2:
        raise ValueError("need at least two elements")
    if any(x < 0 for x in nums):
        raise ValueError("numbers must be non-negative")

    bits = max(max(nums).bit_length(), 1)
    root = {}
    best = 0

    def insert(x):
        node = root
        for shift in range(bits - 1, -1, -1):
            node = node.setdefault(x >> shift & 1, {})

    def best_partner_xor(x):
        node, result = root, 0
        for shift in range(bits - 1, -1, -1):
            bit = x >> shift & 1
            if 1 - bit in node:
                result |= 1 << shift
                node = node[1 - bit]
            else:
                node = node[bit]
        return result

    insert(nums[0])
    for x in nums[1:]:                           # compare against earlier elements only: distinct positions
        best = max(best, best_partner_xor(x))
        insert(x)
    return best


def max_xor_pair_brute_force(nums):
    """Independent oracle: every pair of positions."""
    return max(nums[i] ^ nums[j] for i in range(len(nums)) for j in range(i + 1, len(nums)))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([3, 10, 5, 25, 2, 8], 28),          # 5 ^ 25
        ([1, 2], 3),
        ([5, 5], 0),
        ([0, 0], 0),
        ([7, 7, 7], 0),
        ([8, 1], 9),
        ([14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70], 127),
        ([1, 2, 4, 8, 16], 24),               # 8 ^ 16
        ([2 ** 40, 1], 2 ** 40 + 1),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = max_xor_pair(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(68)
    bad = []
    for _ in range(500):
        nums = [rng.randint(0, 2 ** rng.randint(1, 12)) for _ in range(rng.randint(2, 15))]
        if max_xor_pair(nums) != max_xor_pair_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random arrays match the all-pairs scan | Bad: {bad[:2]}")

    test_number += 1
    big = [rng.randrange(2 ** 30) for _ in range(20000)]
    result = max_xor_pair(big)
    ok = result >= max(big[0] ^ x for x in big[1:]) and result < 2 ** 30
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 20000 thirty-bit numbers handled quickly and the answer is at least the best pair involving the first element | Got: {result}")

    for bad_input in ([5], [], [1, -2]):
        test_number += 1
        try:
            max_xor_pair(bad_input)
            print(f"Test {test_number}: FAIL | {bad_input} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | {bad_input} raises ValueError")


if __name__ == "__main__":
    run_tests()
