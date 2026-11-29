r"""
This problem was asked by Google.

A cryptarithmetic puzzle is a mathematical game where the digits of some
numbers are represented by letters. Each letter represents a unique digit.

For example, a puzzle of the form:

  SEND
+ MORE
--------
 MONEY

may have the solution:

{'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}

Given a three-word puzzle like the one above, create an algorithm that
finds a solution.
"""


def solve_cryptarithm(first, second, result):
    """
    Finds digits for the letters so that first + second = result, with
    different letters getting different digits and no multi-letter word
    starting with 0. Returns a dict {letter: digit}, or None if there is
    no solution.

    Column-by-column backtracking. Letters are assigned in the order they
    appear when reading the columns from the rightmost (units) column
    leftwards. As soon as every letter of a column and all the columns to
    its right are known, that column's sum (plus the carry from the
    column before) is checked against its result digit, so wrong choices
    are cut off after only a few letters instead of after all of them.
    That is what makes 8 letters (about 1.8 million digit assignments)
    quick.

    Words are upper-cased first. If several solutions exist, one is
    returned. More than 10 distinct letters can never work (None).

    Time Complexity: exponential in the number of letters, heavily pruned
    Space Complexity: O(letters)
    """
    words = [first.upper(), second.upper(), result.upper()]
    a, b, c = words
    width = len(c)
    if len(a) > width or len(b) > width:
        return None                               # the sum cannot be shorter than an addend

    order = []
    for column in range(width):
        for word in words:
            if column < len(word) and word[-1 - column] not in order:
                order.append(word[-1 - column])
    if len(order) > 10:
        return None

    first_letters = {word[0] for word in words if len(word) > 1}

    def digit_at(word, column, values):
        return values[word[-1 - column]] if column < len(word) else 0

    def columns_hold(values, upto):
        carry = 0
        for column in range(upto + 1):
            total = digit_at(a, column, values) + digit_at(b, column, values) + carry
            if total % 10 != digit_at(c, column, values):
                return False
            carry = total // 10
        return True if upto < width - 1 else carry == 0

    assigned_columns = []                         # how many columns are fully known after each letter
    known = set()
    for letter in order:
        known.add(letter)
        complete = -1
        for column in range(width):
            needed = {word[-1 - column] for word in words if column < len(word)}
            if needed <= known:
                complete = column
            else:
                break
        assigned_columns.append(complete)

    values, used = {}, set()

    def place(index):
        if index == len(order):
            return True
        letter = order[index]
        for digit in range(10):
            if digit in used or (digit == 0 and letter in first_letters):
                continue
            values[letter] = digit
            used.add(digit)
            if (assigned_columns[index] < 0 or columns_hold(values, assigned_columns[index])) and place(index + 1):
                return True
            used.discard(digit)
            del values[letter]
        return False

    return dict(values) if place(0) else None


def evaluate(word, values):
    return int("".join(str(values[ch]) for ch in word.upper()))


def solve_by_permutations(first, second, result):
    """Independent oracle (only for few letters): try every injective assignment of digits."""
    from itertools import permutations
    words = [first.upper(), second.upper(), result.upper()]
    letters = sorted(set("".join(words)))
    if len(letters) > 10:
        return None
    for digits in permutations(range(10), len(letters)):
        values = dict(zip(letters, digits))
        if any(len(w) > 1 and values[w[0]] == 0 for w in words):
            continue
        if evaluate(words[0], values) + evaluate(words[1], values) == evaluate(words[2], values):
            return values
    return None


# --- Test Suite ---

def run_tests():
    solution = solve_cryptarithm("SEND", "MORE", "MONEY")
    expected = {"S": 9, "E": 5, "N": 6, "D": 7, "M": 1, "O": 0, "R": 8, "Y": 2}
    print(f"Test 1: {'PASS' if solution == expected else 'FAIL'} | SEND + MORE = MONEY, the prompt's solution | Got: {solution}")

    for number, puzzle in ((2, ("TWO", "TWO", "FOUR")), (3, ("CROSS", "ROADS", "DANGER")), (4, ("A", "B", "C"))):
        solution = solve_cryptarithm(*puzzle)
        ok = (solution is not None
              and evaluate(puzzle[0], solution) + evaluate(puzzle[1], solution) == evaluate(puzzle[2], solution)
              and len(set(solution.values())) == len(solution)
              and all(solution[w[0]] != 0 for w in puzzle if len(w) > 1))
        print(f"Test {number}: {'PASS' if ok else 'FAIL'} | {puzzle[0]} + {puzzle[1]} = {puzzle[2]} has a valid solution | Got: {solution}")

    print(f"Test 5: {'PASS' if solve_cryptarithm('AA', 'BB', 'CCC') is None else 'FAIL'} | AA + BB = CCC is impossible | Expected: None")
    print(f"Test 6: {'PASS' if solve_cryptarithm('ABC', 'D', 'EF') is None else 'FAIL'} | the sum is shorter than an addend | Expected: None")
    print(f"Test 7: {'PASS' if solve_cryptarithm('ABCDEF', 'GHIJKL', 'MNOPQRS') is None else 'FAIL'} | 13 distinct letters cannot get distinct digits | Expected: None")
    print(f"Test 8: {'PASS' if solve_cryptarithm('A', 'A', 'B') is not None else 'FAIL'} | A + A = B (solutions exist, e.g. 1 + 1 = 2)")

    solution = solve_cryptarithm("send", "more", "money")
    print(f"Test 9: {'PASS' if solution == expected else 'FAIL'} | lower-case input is accepted")

    import random
    rng = random.Random(69)
    bad, solvable = [], set()
    for _ in range(80):
        alphabet = "ABCDE"
        words = ["".join(rng.choice(alphabet) for _ in range(rng.randint(1, 3))) for _ in range(3)]
        ours = solve_cryptarithm(*words)
        theirs = solve_by_permutations(*words)
        solvable.add(theirs is not None)
        valid = ours is None or (evaluate(words[0], ours) + evaluate(words[1], ours) == evaluate(words[2], ours)
                                 and len(set(ours.values())) == len(ours)
                                 and all(ours[w[0]] != 0 for w in words if len(w) > 1))
        if (ours is None) != (theirs is None) or not valid:
            bad.append(words)
    ok = not bad and solvable == {True, False}
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | 80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every solution is valid | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
