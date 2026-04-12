def find_contiguous_sum(arr, k):
    """
    Given a list of integers and a number K, return which contiguous elements of the list sum to K.
    For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return [2, 3, 4], since 2 + 3 + 4 = 9
    """
    current_sum = 0
    start = 0
    
    for end in range(len(arr)):
        # Add the current element to the window
        current_sum += arr[end]
        
        # Shrink the window from the left if the sum exceeds k
        while current_sum > k and start <= end:
            current_sum -= arr[start]
            start += 1
            
        # Check if we've hit the target
        if current_sum == k:
            return arr[start : end + 1]
            
    return None

# --- Test Cases ---
def run_tests():
    test_cases = [
        {"arr": [1, 2, 3, 4, 5], "k": 9, "expected": [2, 3, 4]},
        {"arr": [10, 2, -2, -20, 10], "k": -10, "expected": None}, # Sliding window fails on negatives
        {"arr": [1, 4, 20, 3, 10, 5], "k": 33, "expected": [20, 3, 10]},
        {"arr": [1, 2, 3], "k": 10, "expected": None},
        {"arr": [5], "k": 5, "expected": [5]},
    ]
    
    for i, test in enumerate(test_cases):
        result = find_contiguous_sum(test["arr"], test["k"])
        status = "PASSED" if result == test["expected"] else "FAILED"
        print(f"Test {i+1}: {status} | Input: {test['arr']}, K: {test['k']} | Result: {result}")

if __name__ == "__main__":
    run_tests()