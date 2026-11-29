"""
This problem was asked by Amazon.

Given a string, find the longest palindromic contiguous substring. If
there are more than one with the maximum length, return any one.

For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
The longest palindromic substring of "bananas" is "anana".
"""


def longest_palindromic_substring(s):
    """
    Expand around center: every palindrome has either a single character
    center (odd length) or a gap between two characters as its center
    (even length). Trying both kinds of center for every position and
    growing outward with two pointers while characters match finds the
    longest palindrome without the O(n^2) space a full DP table would
    need.

    Time Complexity: O(n^2)
    Space Complexity: O(1) (excluding the returned substring)
    """
    if not s:
        return ""

    def expand(left, right):
        while left >= 0 and right < len(s) and s[left] == s[right]:
            left -= 1
            right += 1
        return left + 1, right - 1  # last valid bounds before the mismatch

    start, end = 0, 0

    for i in range(len(s)):
        odd_start, odd_end = expand(i, i)
        if odd_end - odd_start > end - start:
            start, end = odd_start, odd_end

        even_start, even_end = expand(i, i + 1)
        if even_end - even_start > end - start:
            start, end = even_start, even_end

    return s[start:end + 1]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("aabcdcb", "bcdcb"),
        ("bananas", "anana"),
        ("", ""),
        ("a", "a"),
        ("aa", "aa"),
        ("ab", "a"),         # any single character is a valid longest palindrome
        ("racecar", "racecar"),
    ]

    for i, (s, expected_one_option) in enumerate(test_cases, 1):
        result = longest_palindromic_substring(s)
        is_palindrome = result == result[::-1]
        correct_length = len(result) == len(expected_one_option)
        is_substring = result in s
        status = "PASS" if is_palindrome and correct_length and is_substring else "FAIL"
        print(f"Test {i}: {status} | Input: {s!r} | Got: {result!r} (len {len(result)}, expected len {len(expected_one_option)})")


if __name__ == "__main__":
    run_tests()
