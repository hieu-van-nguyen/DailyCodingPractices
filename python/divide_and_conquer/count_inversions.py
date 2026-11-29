"""
This problem was asked by Google.

We can determine how "out of order" an array A is by counting the number
of inversions it has. Two elements A[i] and A[j] form an inversion if
A[i] > A[j] but i < j. That is, a smaller element appears after a larger
element.

Given an array, count the number of inversions it has. Do this faster
than O(N^2) time.

You may assume each element in the array is distinct.

For example, a sorted list has zero inversions. The array
[2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
inversion.
"""


def count_inversions(arr):
    """
    Modified merge sort: sorting the array is unavoidable already takes
    O(n log n), and every inversion is a pair that gets "fixed" by some
    merge step -- specifically, whenever the merge takes an element from
    the right half before the left half is exhausted, that right-half
    element is smaller than every remaining left-half element, so it
    contributes one inversion per remaining left-half element.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    def sort_and_count(a):
        if len(a) <= 1:
            return a, 0

        mid = len(a) // 2
        left, left_inv = sort_and_count(a[:mid])
        right, right_inv = sort_and_count(a[mid:])

        merged = []
        i = j = 0
        split_inv = 0

        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1
                split_inv += len(left) - i

        merged.extend(left[i:])
        merged.extend(right[j:])

        return merged, left_inv + right_inv + split_inv

    _, total = sort_and_count(arr)
    return total


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 4, 1, 3, 5], 3),
        ([5, 4, 3, 2, 1], 10),
        ([1, 2, 3, 4, 5], 0),
        ([], 0),
        ([1], 0),
        ([2, 1], 1),
    ]

    for i, (arr, expected) in enumerate(test_cases, 1):
        result = count_inversions(arr)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {arr} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
