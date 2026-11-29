"""
This problem was asked by LinkedIn.

Given a set of characters C and an integer k, a De Bruijn sequence is a
cyclic sequence in which every possible k-length string of characters in C
occurs exactly once.

For example, suppose C = {0, 1} and k = 3. Then our sequence should
contain the substrings {'000', '001', '010', '011', '100', '101', '110',
'111'}, and one possible solution would be 00010111.

Create an algorithm that finds a De Bruijn sequence.
"""


def de_bruijn(alphabet, k):
    """
    The classic recursive construction from Lyndon words (the
    Fredricksen-Kessler-Maiorana algorithm). The sequence is the
    concatenation, in lexicographic order, of every Lyndon word (a word
    strictly smaller than all of its rotations) whose length divides k.
    The recursion below generates exactly those words: `work[1..t]` is the
    word under construction, `period` the length of the Lyndon prefix it
    repeats, and a full-length word is emitted only when its period
    divides k. The result has length len(alphabet)^k and, read cyclically,
    contains each possible k-letter word exactly once.

    `alphabet` is a collection of single characters (duplicates are
    ignored; the characters are used in sorted order), and k >= 1.
    Returns the sequence as a string. For {'0', '1'} and k = 3 this is
    exactly the prompt's 00010111.

    Time Complexity: O(len(alphabet)^k) to produce the output
    Space Complexity: O(k) recursion plus the output
    """
    symbols = sorted(set(alphabet))
    if not symbols:
        raise ValueError("alphabet must not be empty")
    if k < 1:
        raise ValueError("k must be at least 1")

    n = len(symbols)
    work = [0] * (n * k + 1)
    sequence = []

    def build(t, period):
        if t > k:
            if k % period == 0:
                sequence.extend(work[1:period + 1])
            return
        work[t] = work[t - period]
        build(t + 1, period)
        for symbol in range(work[t - period] + 1, n):
            work[t] = symbol
            build(t + 1, t)

    build(1, 1)
    return "".join(symbols[i] for i in sequence)


def covers_every_word_once(sequence, alphabet, k):
    """Independent check: every cyclic window of length k is distinct, and there are len(alphabet)^k of them."""
    doubled = sequence + sequence[:k - 1]
    windows = [doubled[i:i + k] for i in range(len(sequence))]
    expected = len(set(alphabet)) ** k
    return len(sequence) == expected and len(set(windows)) == expected and all(set(w) <= set(alphabet) for w in windows)


# --- Test Suite ---

def run_tests():
    result = de_bruijn("01", 3)
    print(f"Test 1: {'PASS' if result == '00010111' else 'FAIL'} | prompt example | Expected: 00010111, Got: {result}")

    result = de_bruijn("01", 1)
    print(f"Test 2: {'PASS' if result == '01' else 'FAIL'} | k = 1 lists the alphabet | Got: {result}")

    result = de_bruijn("ab", 2)
    print(f"Test 3: {'PASS' if result == 'aabb' else 'FAIL'} | two letters, k = 2 | Got: {result}")

    result = de_bruijn("a", 4)
    print(f"Test 4: {'PASS' if result == 'a' and covers_every_word_once(result, 'a', 4) else 'FAIL'} | a one-letter alphabet | Got: {result}")

    result = de_bruijn("cba", 2)
    ok = result == de_bruijn("abc", 2) and covers_every_word_once(result, "abc", 2)
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | the alphabet order of the input does not matter | Got: {result}")

    bad = [(alphabet, k) for alphabet in ("01", "012", "0123", "abcde") for k in range(1, 6)
           if len(alphabet) ** k <= 4096 and not covers_every_word_once(de_bruijn(alphabet, k), alphabet, k)]
    print(f"Test 6: {'PASS' if not bad else 'FAIL'} | binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically | Bad: {bad[:3]}")

    result = de_bruijn("0123456789", 4)
    print(f"Test 7: {'PASS' if covers_every_word_once(result, '0123456789', 4) else 'FAIL'} | a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: {len(result)}")

    for number, (alphabet, k) in ((8, ("", 2)), (9, ("01", 0))):
        try:
            de_bruijn(alphabet, k)
            print(f"Test {number}: FAIL | alphabet={alphabet!r}, k={k} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | alphabet={alphabet!r}, k={k} raises ValueError")


if __name__ == "__main__":
    run_tests()
