"""
This problem was asked by Gusto.

Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.

If two bold tags overlap or are contiguous, they should be merged.

For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.

Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap
"""


def embolden(s, lst):
    """
    Mark which characters of s must be bold, then emit one tag pair per
    run of marked characters:
      1. For every substring in lst, find every occurrence in s (overlapping
         occurrences included: 'aa' in 'aaa' occurs at 0 and 1) and mark
         all of its characters.
      2. Walk through s; each maximal run of consecutive marked characters
         becomes <b>...</b>. Overlapping substrings and substrings that
         touch (the end of one right next to the start of the next) form one
         run, so they are merged automatically, as the prompt requires.
    Empty substrings are ignored. Matching is case sensitive.

    Time Complexity: O(n * m) for m substrings of length up to n (str.find is used for each start)
    Space Complexity: O(n)
    """
    bold = [False] * len(s)
    for word in lst:
        if not word:
            continue
        start = s.find(word)
        while start != -1:
            for i in range(start, start + len(word)):
                bold[i] = True
            start = s.find(word, start + 1)
    pieces = []
    for i, char in enumerate(s):
        if bold[i] and (i == 0 or not bold[i - 1]):
            pieces.append("<b>")
        pieces.append(char)
        if bold[i] and (i == len(s) - 1 or not bold[i + 1]):
            pieces.append("</b>")
    return "".join(pieces)


def embolden_by_intervals(s, lst):
    """Independent oracle: collect [start, end) intervals, merge overlapping or touching ones, then wrap them."""
    intervals = []
    for word in lst:
        if word:
            intervals += [(i, i + len(word)) for i in range(len(s) - len(word) + 1) if s.startswith(word, i)]
    intervals.sort()
    merged = []
    for start, end in intervals:
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    result, position = "", 0
    for start, end in merged:
        result += s[position:start] + "<b>" + s[start:end] + "</b>"
        position = end
    return result + s[position:]


# --- Test Suite ---

def run_tests():
    import random

    test_cases = [
        ("abcdefg", ["bc", "ef"], "a<b>bc</b>d<b>ef</b>g"),
        ("abcdefg", ["bcd", "def"], "a<b>bcdef</b>g"),
        ("abcdefg", ["bc", "de"], "a<b>bcde</b>fg"),          # contiguous: merged
        ("abcdefg", [], "abcdefg"),
        ("abcdefg", ["xyz"], "abcdefg"),
        ("abcdefg", [""], "abcdefg"),
        ("abcdefg", ["abcdefg"], "<b>abcdefg</b>"),
        ("aaa", ["aa"], "<b>aaa</b>"),                          # overlapping occurrences of one substring
        ("abab", ["ab"], "<b>abab</b>"),
        ("", ["a"], ""),
        ("Hello hello", ["hello"], "Hello <b>hello</b>"),
        ("abcabc", ["c", "a"], "<b>a</b>b<b>ca</b>b<b>c</b>"),
    ]
    test_number = 0
    for s, lst, expected in test_cases:
        test_number += 1
        result = embolden(s, lst)
        print(f"Test {test_number}: {'PASS' if result == expected == embolden_by_intervals(s, lst) else 'FAIL'} | s={s!r}, lst={lst} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(187)
    bad = []
    for _ in range(2000):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 14)))
        lst = ["".join(rng.choice("abc") for _ in range(rng.randint(0, 3))) for _ in range(rng.randint(0, 4))]
        result = embolden(s, lst)
        stripped = result.replace("<b>", "").replace("</b>", "")
        if result != embolden_by_intervals(s, lst) or stripped != s or "</b><b>" in result:
            bad.append((s, lst))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random strings: equals the interval-merge method, the text itself is unchanged, and no </b><b> seam is ever left | Bad: {bad[:1]}")

    test_number += 1
    s = "ab" * 50_000
    result = embolden(s, ["ab", "ba"])
    print(f"Test {test_number}: {'PASS' if result == '<b>' + s + '</b>' else 'FAIL'} | 100000 characters, overlapping substrings merge into one tag pair")


if __name__ == "__main__":
    run_tests()
