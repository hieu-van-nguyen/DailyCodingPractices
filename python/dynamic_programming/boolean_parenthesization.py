"""
This problem was asked by Quantcast.

You are presented with an array representing a Boolean expression. The
elements are of two kinds:

T and F, representing the values True and False.
&, |, and ^, representing the bitwise operators for AND, OR, and XOR.
Determine the number of ways to group the array elements using parentheses
so that the entire expression evaluates to True.

For example, suppose the input is ['F', '|', 'T', '&', 'T']. In this case,
there are two acceptable groupings: (F | T) & T and F | (T & T)
"""


def _split(tokens):
    if len(tokens) % 2 == 0 or any(t not in ("T", "F") for t in tokens[0::2]) or any(t not in ("&", "|", "^") for t in tokens[1::2]):
        raise ValueError("expected operands T/F alternating with operators &, |, ^")
    return tokens[0::2], tokens[1::2]


def count_true_groupings(tokens):
    """
    Interval DP. For the operands i..j (a contiguous part of the
    expression) let true[i][j] and false[i][j] be the number of ways to
    parenthesise just that part so it evaluates to True / to False. The
    LAST operator applied in any grouping of i..j is some operator k
    splitting it into i..k and k+1..j, each grouped independently. With
    (lt, lf) and (rt, rf) the counts of the two halves and
    total = (lt + lf) * (rt + rf) the number of combined groupings:
        &  is True when both sides are True:        lt * rt
        |  is True unless both are False:           total - lf * rf
        ^  is True when exactly one side is True:   lt * rf + lf * rt
    and the rest of `total` evaluate to False. A single operand has exactly
    one way: T counts as (1 true, 0 false) and F as (0, 1).

    `tokens` is a list like ['F', '|', 'T', '&', 'T'] of operands and
    operators alternating, starting and ending with an operand (otherwise
    ValueError; so an empty list is also an error). Counts can be huge
    (the number of groupings is a Catalan number); Python's integers keep
    them exact.

    Time Complexity: O(n^3), n = number of operands
    Space Complexity: O(n^2)
    """
    operands, operators = _split(list(tokens))
    n = len(operands)
    true = [[0] * n for _ in range(n)]
    false = [[0] * n for _ in range(n)]
    for i, value in enumerate(operands):
        true[i][i], false[i][i] = (1, 0) if value == "T" else (0, 1)

    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            for k in range(i, j):
                lt, lf, rt, rf = true[i][k], false[i][k], true[k + 1][j], false[k + 1][j]
                total = (lt + lf) * (rt + rf)
                operator = operators[k]
                if operator == "&":
                    ways_true = lt * rt
                elif operator == "|":
                    ways_true = total - lf * rf
                else:
                    ways_true = lt * rf + lf * rt
                true[i][j] += ways_true
                false[i][j] += total - ways_true
    return true[0][n - 1]


def values_of_all_groupings(tokens):
    """
    Independent oracle: literally build every grouping, evaluate it with
    Python's own bitwise operators, and return the list of results (one
    entry per grouping, so its length is a Catalan number).
    """
    operands, operators = _split(list(tokens))
    values = [value == "T" for value in operands]

    def evaluate(i, j):
        if i == j:
            return [values[i]]
        results = []
        for k in range(i, j):
            for left in evaluate(i, k):
                for right in evaluate(k + 1, j):
                    operator = operators[k]
                    results.append(left & right if operator == "&" else left | right if operator == "|" else left ^ right)
        return results

    return evaluate(0, len(values) - 1)


# --- Test Suite ---

def run_tests():
    result = count_true_groupings(['F', '|', 'T', '&', 'T'])
    print(f"Test 1: {'PASS' if result == 2 else 'FAIL'} | prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: {result}")

    print(f"Test 2: {'PASS' if count_true_groupings(['T']) == 1 and count_true_groupings(['F']) == 0 else 'FAIL'} | a single operand")

    test_cases = [
        (['T', '&', 'F'], 0),
        (['T', '|', 'F'], 1),
        (['T', '^', 'T'], 0),
        (['T', '^', 'F'], 1),
        (['T', '^', 'T', '^', 'T'], 2),
        (['F', '^', 'F', '^', 'F'], 0),
        (['T', '|', 'T', '|', 'T'], 2),
        (['F', '&', 'T', '^', 'T'], 1),
    ]
    test_number = 2
    for tokens, expected in test_cases:
        test_number += 1
        result = count_true_groupings(tokens)
        oracle = sum(values_of_all_groupings(tokens))
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | {' '.join(tokens)} | Expected: {expected}, Got: {result}, enumeration: {oracle}")

    test_number += 1
    errors = []
    for bad in ([], ['T', '&'], ['&', 'T'], ['T', 'T'], ['T', '+', 'F'], ['T', '&', 'X'], ['T', '&', 'F', '|']):
        try:
            count_true_groupings(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed expressions raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(123)
    bad = []
    for _ in range(600):
        operands = rng.randint(1, 8)
        tokens = [rng.choice("TF")]
        for _ in range(operands - 1):
            tokens += [rng.choice("&|^"), rng.choice("TF")]
        if count_true_groupings(tokens) != sum(values_of_all_groupings(tokens)):
            bad.append(tokens)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: {bad[:1]}")

    test_number += 1
    from math import comb
    catalan = lambda m: comb(2 * m, m) // (m + 1)
    tokens = ['T', '|', 'T', '&', 'F', '^', 'T', '|', 'F', '&', 'T']
    true_ways = count_true_groupings(tokens)
    false_ways = len(values_of_all_groupings(tokens)) - true_ways
    print(f"Test {test_number}: {'PASS' if true_ways + false_ways == catalan(5) == len(values_of_all_groupings(tokens)) else 'FAIL'} | a 6-operand expression has Catalan(5) = {catalan(5)} groupings in total, split into {true_ways} true and {false_ways} false")

    test_number += 1
    long_expression = ['T'] + ['^', 'T'] * 40
    print(f"Test {test_number}: {'PASS' if count_true_groupings(long_expression) > 10 ** 20 else 'FAIL'} | 41 operands: the count is an exact big integer ({count_true_groupings(long_expression)})")


if __name__ == "__main__":
    run_tests()
