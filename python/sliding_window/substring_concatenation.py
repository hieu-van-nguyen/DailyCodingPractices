"""
This problem was asked by Dropbox.

Given a string s and a list of words words, where each word is the same
length, find all starting indices of substrings in s that is a
concatenation of every word in words exactly once.

For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
index 13.

Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
there are no substrings composed of "dog" and "cat" in s.

The order of the indices does not matter.
"""

from collections import Counter


def find_concatenations(s, words):
    """
    Let L be the common word length and m the number of words. A match
    is a window of length L * m that splits into m consecutive L-sized
    chunks whose multiset equals `words`. Any start index falls into one
    of L residue classes mod L, so slide a word-sized window separately
    within each class: add the word entering on the right, and whenever a
    word is over-represented drop words from the left until it is fine
    again. When the window holds exactly m valid words, record the start.
    Repeated words in `words` are handled by counting multiplicities, and
    a word must be used exactly as many times as it appears.

    Returns the matching start indices in increasing order. An empty
    `words` list returns [].

    Time Complexity: O(n * L) (each of the L offsets scans n / L words
    in O(L) each)
    Space Complexity: O(m)
    """
    if not words or not s:
        return []

    word_len = len(words[0])
    total_words = len(words)
    need = Counter(words)
    results = []

    for offset in range(word_len):
        left = offset
        window = Counter()
        matched = 0
        for right in range(offset, len(s) - word_len + 1, word_len):
            word = s[right:right + word_len]
            if word in need:
                window[word] += 1
                matched += 1
                while window[word] > need[word]:
                    dropped = s[left:left + word_len]
                    window[dropped] -= 1
                    matched -= 1
                    left += word_len
                if matched == total_words:
                    results.append(left)
                    dropped = s[left:left + word_len]
                    window[dropped] -= 1
                    matched -= 1
                    left += word_len
            else:
                window.clear()
                matched = 0
                left = right + word_len

    return sorted(results)


def find_concatenations_brute_force(s, words):
    """Independent oracle: test every start by chunking and comparing multisets."""
    if not words or not s:
        return []
    word_len, total = len(words[0]), len(words)
    need = Counter(words)
    return [i for i in range(len(s) - word_len * total + 1)
            if Counter(s[i + k * word_len:i + (k + 1) * word_len] for k in range(total)) == need]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("dogcatcatcodecatdog", ["cat", "dog"], [0, 13]),
        ("barfoobazbitbyte", ["dog", "cat"], []),
        ("barfoothefoobarman", ["foo", "bar"], [0, 9]),
        ("wordgoodgoodgoodbestword", ["word", "good", "best", "word"], []),
        ("wordgoodgoodgoodbestword", ["word", "good", "best", "good"], [8]),
        ("aaaa", ["aa", "aa"], [0]),                  # non-overlapping chunks only
        ("aaa", ["a", "a"], [0, 1]),                  # overlapping windows both count
        ("", ["a"], []),
        ("abc", [], []),
        ("lingmindraboofooowingdingbarrwingmonkeypoundcake", ["fooo", "barr", "wing", "ding", "wing"], [13]),
        ("catcat", ["cat", "dog"], []),               # each word must be used exactly once
    ]

    test_number = 0
    for s, words, expected in test_cases:
        test_number += 1
        result = find_concatenations(s, words)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | s={s!r}, words={words} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(4)
    mismatches = []
    for _ in range(400):
        s = ''.join(rng.choice('ab') for _ in range(rng.randint(0, 14)))
        word_len = rng.randint(1, 2)
        words = [''.join(rng.choice('ab') for _ in range(word_len)) for _ in range(rng.randint(1, 3))]
        if find_concatenations(s, words) != find_concatenations_brute_force(s, words):
            mismatches.append((s, words))
    status = "PASS" if not mismatches else "FAIL"
    print(f"Test {test_number}: {status} | 400 seeded random cases (repeated words included) match the oracle | Mismatches: {mismatches[:2]}")


if __name__ == "__main__":
    run_tests()
