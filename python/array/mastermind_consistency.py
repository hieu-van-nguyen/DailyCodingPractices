"""
This problem was asked by Facebook.

Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.

Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.

Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.

For example, for the following scores you should return True, since they correspond to the secret code 123456:

{175286: 2, 293416: 3, 654321: 0}
However, it is impossible for any key to result in the following scores, so in this case you should return False:

{123456: 4, 345678: 4, 567890: 4}
"""

CODE_LENGTH = 6


def find_code(guesses):
    """
    Backtracking over the six positions of the secret, left to right, trying
    each unused digit. For every guess we keep how many of its digits matched
    so far, and abandon a partial code as soon as it cannot lead to the
    required score:
      matches so far > score                 (already too many), or
      matches so far + positions left < score (cannot reach the score).
    A complete code that survives satisfies every score. The search space is
    at most 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far
    lower. The code must be a genuine six-digit number: distinct digits, no
    leading zero.

    guesses: a dict {guess: score} or an iterable of (guess, score) pairs;
    each guess is a six-digit integer (digits may repeat in a guess) and each
    score a count from 0 to 6, otherwise ValueError. Returns a consistent
    code as an int, or None if no code exists.

    Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
    Space Complexity: O(G)
    """
    pairs = list(guesses.items()) if isinstance(guesses, dict) else list(guesses)
    digits_of, scores = [], []
    for guess, score in pairs:
        text = str(guess)
        if not isinstance(guess, int) or isinstance(guess, bool) or len(text) != CODE_LENGTH or guess < 0:
            raise ValueError(f"guess must be a six-digit integer, got {guess!r}")
        if not isinstance(score, int) or isinstance(score, bool) or not 0 <= score <= CODE_LENGTH:
            raise ValueError(f"score must be between 0 and {CODE_LENGTH}, got {score!r}")
        digits_of.append([int(c) for c in text])
        scores.append(score)

    matches = [0] * len(scores)
    code = []
    used = [False] * 10

    def place(position):
        if position == CODE_LENGTH:
            return all(m == s for m, s in zip(matches, scores))
        left_after = CODE_LENGTH - position - 1
        for digit in range(10):
            if used[digit] or (position == 0 and digit == 0):
                continue
            ok = True
            for g in range(len(scores)):
                if digits_of[g][position] == digit:
                    matches[g] += 1
            for g in range(len(scores)):
                if matches[g] > scores[g] or matches[g] + left_after < scores[g]:
                    ok = False
                    break
            if ok:
                used[digit] = True
                code.append(digit)
                if place(position + 1):
                    return True
                code.pop()
                used[digit] = False
            for g in range(len(scores)):
                if digits_of[g][position] == digit:
                    matches[g] -= 1
        return False

    return int("".join(map(str, code))) if place(0) else None


def is_consistent(guesses):
    """True if some secret code could have produced all of the scores."""
    return find_code(guesses) is not None


def is_consistent_by_brute_force(guesses):
    """Independent oracle: test every code (permutations of 6 distinct digits, no leading zero) against every guess."""
    from itertools import permutations
    pairs = list(guesses.items()) if isinstance(guesses, dict) else list(guesses)
    for code in permutations("0123456789", CODE_LENGTH):
        if code[0] == "0":
            continue
        if all(sum(a == b for a, b in zip(code, str(g))) == s for g, s in pairs):
            return True
    return False


# --- Test Suite ---

def run_tests():
    import random

    first = {175286: 2, 293416: 3, 654321: 0}
    result = find_code(first)
    print(f"Test 1: {'PASS' if is_consistent(first) is True and result is not None else 'FAIL'} | prompt example 1: consistent (123456 works) | Got: {result}")
    checks = all(sum(a == b for a, b in zip(str(result), str(g))) == s for g, s in first.items())
    print(f"Test 2: {'PASS' if checks and len(set(str(result))) == 6 else 'FAIL'} | the code returned reproduces every score and has six distinct digits | Code: {result}")

    second = {123456: 4, 345678: 4, 567890: 4}
    print(f"Test 3: {'PASS' if is_consistent(second) is False and find_code(second) is None else 'FAIL'} | prompt example 2: impossible")

    print(f"Test 4: {'PASS' if is_consistent({}) is True and is_consistent({123456: 6}) is True and find_code({123456: 6}) == 123456 else 'FAIL'} | no guesses, or a perfect score, are consistent")

    print(f"Test 5: {'PASS' if is_consistent([(123456, 6), (123456, 5)]) is False and is_consistent([(123456, 5)]) is True else 'FAIL'} | the same guess with two different scores is rejected, while a lone score of 5 is possible (the sixth digit comes from 0, 7, 8 or 9)")

    print(f"Test 6: {'PASS' if is_consistent({112233: 6}) is False and is_consistent({112233: 2}) is True else 'FAIL'} | a guess with repeated digits can never score 6 but can score less")

    test_number = 6
    errors = []
    for bad in ([(12345, 1)], [(1234567, 1)], [("123456", 1)], [(123456, 7)], [(123456, -1)], [(123456, 1.5)], [(-12345, 1)]):
        try:
            find_code(bad)
            errors.append(bad)
        except ValueError:
            pass
    test_number += 1
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed guesses or scores raise ValueError | Accepted: {errors}")

    rng = random.Random(165)
    test_number += 1
    bad = []
    for _ in range(300):
        secret = [rng.randrange(1, 10)] + []
        pool = [d for d in range(10) if d != secret[0]]
        rng.shuffle(pool)
        secret += pool[:5]
        guesses = {}
        for _ in range(rng.randint(1, 5)):
            guess = [rng.randrange(1, 10)] + [rng.randrange(10) for _ in range(5)]
            guesses[int("".join(map(str, guess)))] = sum(a == b for a, b in zip(guess, secret))
        if not is_consistent(guesses):
            bad.append((secret, guesses))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random games generated from a hidden secret are all reported consistent | Bad: {bad[:1]}")

    test_number += 1
    bad, inconsistent = [], 0
    for _ in range(40):
        guesses = {}
        for _ in range(rng.randint(2, 4)):
            guesses[rng.randint(100000, 999999)] = rng.choice((0, 1, 2, 3, 4, 5))
        expected = is_consistent_by_brute_force(guesses)
        inconsistent += not expected
        if is_consistent(guesses) != expected:
            bad.append(guesses)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 40 seeded random score sets (so {inconsistent} are impossible) match the exhaustive check over all codes | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
