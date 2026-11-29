"""
This problem was asked by Yelp.

Given a mapping of digits to letters (as in a phone number), and a digit
string, return all possible letters the number could represent. You can
assume each valid number in the mapping is a single digit.

For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
"23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].

(Normalized the prompt's mapping to all-string keys -- the original text
mixed a string key "2" with an int key 3.)
"""

DEFAULT_MAPPING = {
    "2": ["a", "b", "c"],
    "3": ["d", "e", "f"],
    "4": ["g", "h", "i"],
    "5": ["j", "k", "l"],
    "6": ["m", "n", "o"],
    "7": ["p", "q", "r", "s"],
    "8": ["t", "u", "v"],
    "9": ["w", "x", "y", "z"],
}


def letter_combinations(digits, mapping=None):
    """
    Backtracking: build up one combination at a time, choosing each
    possible letter for the current digit before recursing into the
    rest of the digit string. The order digits/letters are explored in
    directly produces the combinations in lexicographic order.

    Time Complexity: O(4^n), where n is the number of digits (4 is the
    max letters mapped to any one digit)
    Space Complexity: O(n) recursion depth, plus O(4^n) for the output
    """
    if mapping is None:
        mapping = DEFAULT_MAPPING

    if not digits:
        return []

    result = []
    current = []

    def backtrack(index):
        if index == len(digits):
            result.append(''.join(current))
            return
        for letter in mapping.get(digits[index], []):
            current.append(letter)
            backtrack(index + 1)
            current.pop()

    backtrack(0)
    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("23", ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"]),
        ("", []),
        ("2", ["a", "b", "c"]),
        ("7", ["p", "q", "r", "s"]),
    ]

    for i, (digits, expected) in enumerate(test_cases, 1):
        result = letter_combinations(digits)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | digits={digits!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
