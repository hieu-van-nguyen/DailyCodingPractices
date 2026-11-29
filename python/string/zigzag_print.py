r"""
This problem was asked by PayPal.

Given a string and a number of lines k, print the string in zigzag form.
In zigzag, characters are printed out diagonally from top left to bottom
right until reaching the kth line, then back up to top right, and so on.

For example, given the sentence "thisisazigzag" and k = 4, you should
print:

t     a     g
 h   s z   a
  i i   i z
   s     g
"""


def zigzag_lines(text, k):
    """
    Character i of the text is printed in column i. Its line follows a
    bouncing counter: it moves down one line at a time until it reaches
    line k - 1, then up until line 0, and so on. Each character is written
    into its line's row of spaces, and every line is returned without
    trailing spaces. Exactly k lines are returned (lines the text never
    reaches are empty strings), and k = 1 gives the text itself.

    Raises ValueError for k < 1.

    Time Complexity: O(n * k) to build k rows of n cells
    Space Complexity: O(n * k)
    """
    if k < 1:
        raise ValueError("k must be at least 1")

    rows = [[" "] * len(text) for _ in range(k)]
    line, step = 0, 1
    for column, char in enumerate(text):
        rows[line][column] = char
        if k > 1:
            if line == 0:
                step = 1
            elif line == k - 1:
                step = -1
            line += step
    return ["".join(row).rstrip() for row in rows]


def print_zigzag(text, k):
    for line in zigzag_lines(text, k):
        print(line)


def zigzag_lines_by_formula(text, k):
    """Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded."""
    if k == 1:
        return [text]
    period = 2 * (k - 1)
    rows = [[" "] * len(text) for _ in range(k)]
    for i, char in enumerate(text):
        position = i % period
        rows[position if position < k else period - position][i] = char
    return ["".join(row).rstrip() for row in rows]


# --- Test Suite ---

def run_tests():
    expected = ["t     a     g",
                " h   s z   a",
                "  i i   i z",
                "   s     g"]
    result = zigzag_lines("thisisazigzag", 4)
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example (k = 4) | Got: {result}")

    result = zigzag_lines("abcdef", 1)
    print(f"Test 2: {'PASS' if result == ['abcdef'] else 'FAIL'} | one line is the plain string | Got: {result}")

    result = zigzag_lines("abcde", 2)
    print(f"Test 3: {'PASS' if result == ['a c e', ' b d'] else 'FAIL'} | two lines alternate | Got: {result}")

    result = zigzag_lines("abc", 5)
    print(f"Test 4: {'PASS' if result == ['a', ' b', '  c', '', ''] else 'FAIL'} | k larger than the text: only the descending diagonal, empty lines after | Got: {result}")

    result = zigzag_lines("", 3)
    print(f"Test 5: {'PASS' if result == ['', '', ''] else 'FAIL'} | empty text gives k empty lines | Got: {result}")

    result = zigzag_lines("abcdefg", 3)
    expected = ["a   e", " b d f", "  c   g"]
    print(f"Test 6: {'PASS' if result == expected else 'FAIL'} | k = 3 | Expected: {expected}, Got: {result}")

    try:
        zigzag_lines("abc", 0)
        print("Test 7: FAIL | k = 0 | Expected: ValueError")
    except ValueError:
        print("Test 7: PASS | k = 0 raises ValueError")

    import io
    from contextlib import redirect_stdout
    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_zigzag("thisisazigzag", 4)
    print(f"Test 8: {'PASS' if buffer.getvalue() == chr(10).join(['t     a     g', ' h   s z   a', '  i i   i z', '   s     g']) + chr(10) else 'FAIL'} | print_zigzag writes the prompt's picture")

    import random
    rng = random.Random(72)
    bad = []
    for _ in range(300):
        text = "".join(rng.choice("abcdefgh") for _ in range(rng.randint(0, 25)))
        k = rng.randint(1, 8)
        lines = zigzag_lines(text, k)
        if lines != zigzag_lines_by_formula(text, k) or len(lines) != k:
            bad.append((text, k))
        # Reading the picture column by column must give the text back.
        width = len(text)
        padded = [line.ljust(width) for line in lines]
        if "".join(next(row[c] for row in padded if row[c] != " ") for c in range(width)) != text:
            bad.append(("reread", text, k))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 300 seeded random cases match the formula-based layout and re-reading the columns gives the text back | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
