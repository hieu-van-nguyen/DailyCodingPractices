"""
This problem was asked by Facebook.

Given a string of parentheses, find the balanced string that can be
produced from it using the minimum number of insertions and deletions.
If there are multiple solutions, return any of them.

For example, given "(()", you could return "(())". Given "))()(", you
could return "()()()()"
"""


def balance_parentheses(s):
    """
    Scan left to right counting currently unmatched '('. A ')' with
    nothing to close is a dead end that must be fixed by either deleting
    it or inserting a '(' before it; a '(' still open at the end must be
    fixed by deleting it or inserting a ')'. Either way each unmatched
    character costs exactly one edit, so the minimum number of edits is
    (unmatched ')') + (unmatched '('), and no edit sequence can do better
    because every unmatched character needs at least one.

    This returns the insertion-only repair, which is what the prompt's
    examples show ("(()" -> "(())", "))()(" -> "()()()()"): insert '('
    before each unmatched ')', append ')' for each unmatched '('. (The
    deletion-only repair, dropping those characters, uses the same
    number of edits; see `min_parens_to_remove.py` for that variant.)
    Any other character raises ValueError.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    result = []
    open_count = 0
    for char in s:
        if char == "(":
            open_count += 1
        elif char == ")":
            if open_count == 0:
                result.append("(")
            else:
                open_count -= 1
        else:
            raise ValueError(f"unexpected character {char!r}")
        result.append(char)
    result.append(")" * open_count)
    return "".join(result)


def min_edits(s):
    """Minimum insertions plus deletions needed to balance s (without building the string)."""
    open_count = unmatched_close = 0
    for char in s:
        if char == "(":
            open_count += 1
        elif char == ")":
            if open_count:
                open_count -= 1
            else:
                unmatched_close += 1
        else:
            raise ValueError(f"unexpected character {char!r}")
    return unmatched_close + open_count


def is_balanced(s):
    depth = 0
    for char in s:
        depth += 1 if char == "(" else -1
        if depth < 0:
            return False
    return depth == 0


def min_edits_brute_force(s):
    """
    Independent oracle: the insert+delete distance from s to a target t is
    len(s) + len(t) - 2 * LCS(s, t). Take the minimum over every balanced
    t up to twice the length of s (more edits than that is never needed).
    """
    def balanced_strings(length):
        if length == 0:
            yield ""
            return

        def build(prefix, opened, closed):
            if opened == closed == length // 2:
                yield prefix
                return
            if opened < length // 2:
                yield from build(prefix + "(", opened + 1, closed)
            if closed < opened:
                yield from build(prefix + ")", opened, closed + 1)
        yield from build("", 0, 0)

    def lcs(a, b):
        table = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
        for i, x in enumerate(a):
            for j, y in enumerate(b):
                table[i + 1][j + 1] = (table[i][j] + 1) if x == y else max(table[i][j + 1], table[i + 1][j])
        return table[-1][-1]

    return min(len(s) + len(t) - 2 * lcs(s, t)
               for length in range(0, 2 * len(s) + 1, 2)
               for t in balanced_strings(length))


def is_subsequence(small, big):
    it = iter(big)
    return all(char in it for char in small)


# --- Test Suite ---

def run_tests():
    result = balance_parentheses("(()")
    print(f"Test 1: {'PASS' if result == '(())' else 'FAIL'} | prompt example | Expected: (()), Got: {result}")

    result = balance_parentheses("))()(")
    print(f"Test 2: {'PASS' if result == '()()()()' else 'FAIL'} | prompt example | Expected: ()()()(), Got: {result}")

    print(f"Test 3: {'PASS' if balance_parentheses('') == '' else 'FAIL'} | empty string")
    print(f"Test 4: {'PASS' if balance_parentheses('()()') == '()()' else 'FAIL'} | already balanced is unchanged")
    print(f"Test 5: {'PASS' if balance_parentheses(')(') == '()()' else 'FAIL'} | wrong order needs two insertions | Got: {balance_parentheses(')(')}")

    ok = min_edits("(()") == 1 and min_edits("))()(") == 3 and min_edits("((((") == 4 and min_edits("))))") == 4
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | edit counts: 1, 3, 4, 4")

    try:
        balance_parentheses("(a)")
        print("Test 7: FAIL | invalid character | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 7: PASS | invalid character raises ValueError")

    import random
    rng = random.Random(26)
    bad = []
    for _ in range(300):
        s = "".join(rng.choice("()") for _ in range(rng.randint(0, 6)))
        t = balance_parentheses(s)
        edits = len(t) - len(s)
        if (not is_balanced(t) or not is_subsequence(s, t)
                or edits != min_edits(s) or edits != min_edits_brute_force(s)):
            bad.append((s, t))
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 300 seeded random strings: balanced, contains the original, edit count equals the exhaustive minimum | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
