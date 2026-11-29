"""
This problem was asked by Google.

Given an array of strictly the characters 'R', 'G', and 'B', segregate
the values of the array so that all the Rs come first, the Gs come
second, and the Bs come last. You can only swap elements of the array.

Do this in linear time and in-place.

For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].
"""


def sort_colors(arr):
    """
    Dutch National Flag three-way partition. Three pointers: everything
    before `low` is confirmed 'R', everything from `low` to `mid - 1` is
    confirmed 'G', everything after `high` is confirmed 'B'; `mid` scans
    the unknown middle region. A single left-to-right pass classifies and
    swaps each element into its final zone.

    Time Complexity: O(n), single pass
    Space Complexity: O(1), in-place
    """
    low, mid, high = 0, 0, len(arr) - 1

    while mid <= high:
        if arr[mid] == 'R':
            arr[low], arr[mid] = arr[mid], arr[low]
            low += 1
            mid += 1
        elif arr[mid] == 'G':
            mid += 1
        else:  # 'B'
            arr[mid], arr[high] = arr[high], arr[mid]
            high -= 1

    return arr


# --- Test Suite ---

def run_tests():
    test_cases = [
        (['G', 'B', 'R', 'R', 'B', 'R', 'G'], ['R', 'R', 'R', 'G', 'G', 'B', 'B']),
        ([], []),
        (['R'], ['R']),
        (['B', 'G', 'R'], ['R', 'G', 'B']),
        (['R', 'R', 'R'], ['R', 'R', 'R']),
        (['B', 'B', 'G', 'G', 'R', 'R'], ['R', 'R', 'G', 'G', 'B', 'B']),
    ]

    for i, (arr, expected) in enumerate(test_cases, 1):
        result = sort_colors(list(arr))
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {arr} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
