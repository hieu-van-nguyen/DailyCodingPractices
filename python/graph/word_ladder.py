"""
This problem was asked by Facebook.

Given a start word, an end word, and a dictionary of valid words, find
the shortest transformation sequence from start to end such that only
one letter is changed at each step of the sequence, and each transformed
word exists in the dictionary. If there is no possible transformation,
return null. Each word in the dictionary have the same length as start
and end and is lowercase.

For example, given start = "dog", end = "cat", and dictionary =
{"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].

Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
"dar"}, return null as there is no possible transformation from dog to
cat
"""

from collections import deque
from string import ascii_lowercase


def word_ladder(start, end, dictionary):
    """
    Breadth-first search over words, where two words are neighbours if
    they differ in exactly one letter and the neighbour is in the
    dictionary. BFS reaches `end` along a shortest sequence, and parent
    links let us rebuild it. The start word need not be in the
    dictionary; every later word (including `end`) must be.

    Several shortest sequences can exist; one of them is returned.
    start == end returns [start]. Returns None if no sequence exists.

    Time Complexity: O(n * L * 26), where n is the number of words and L
    the word length
    Space Complexity: O(n)
    """
    words = set(dictionary)
    if start == end:
        return [start]
    if end not in words:
        return None

    parent = {start: None}
    queue = deque([start])
    while queue:
        word = queue.popleft()
        for i in range(len(word)):
            for letter in ascii_lowercase:
                if letter == word[i]:
                    continue
                candidate = word[:i] + letter + word[i + 1:]
                if candidate in words and candidate not in parent:
                    parent[candidate] = word
                    if candidate == end:
                        path = []
                        while candidate is not None:
                            path.append(candidate)
                            candidate = parent[candidate]
                        return path[::-1]
                    queue.append(candidate)
    return None


def _is_valid_ladder(path, start, end, dictionary):
    if path[0] != start or path[-1] != end:
        return False
    if any(word not in dictionary for word in path[1:]):
        return False
    return all(sum(a != b for a, b in zip(x, y)) == 1 for x, y in zip(path, path[1:]))


# --- Test Suite ---

def run_tests():
    result = word_ladder("dog", "cat", {"dot", "dop", "dat", "cat"})
    print(f"Test 1: {'PASS' if result == ['dog', 'dot', 'dat', 'cat'] else 'FAIL'} | prompt example | Expected: ['dog', 'dot', 'dat', 'cat'], Got: {result}")

    result = word_ladder("dog", "cat", {"dot", "tod", "dat", "dar"})
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | no transformation exists | Expected: None, Got: {result}")

    result = word_ladder("hit", "cog", {"hot", "dot", "dog", "lot", "log", "cog"})
    dictionary = {"hot", "dot", "dog", "lot", "log", "cog"}
    ok = result is not None and len(result) == 5 and _is_valid_ladder(result, "hit", "cog", dictionary)
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | several shortest ladders exist: any valid 5-word one | Got: {result}")

    result = word_ladder("hit", "cog", {"hot", "dot", "dog", "lot", "log"})
    print(f"Test 4: {'PASS' if result is None else 'FAIL'} | end word missing from the dictionary | Expected: None, Got: {result}")

    result = word_ladder("same", "same", set())
    print(f"Test 5: {'PASS' if result == ['same'] else 'FAIL'} | start equals end | Expected: ['same'], Got: {result}")

    result = word_ladder("cat", "cot", {"cot"})
    print(f"Test 6: {'PASS' if result == ['cat', 'cot'] else 'FAIL'} | one step | Expected: ['cat', 'cot'], Got: {result}")

    # BFS must return the SHORTEST sequence even when a longer one exists.
    dictionary = {"bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit"}
    result = word_ladder("bat", "cat", dictionary)
    print(f"Test 7: {'PASS' if result == ['bat', 'cat'] else 'FAIL'} | shortest wins over a longer path | Expected: ['bat', 'cat'], Got: {result}")

    result = word_ladder("abc", "abd", [])
    print(f"Test 8: {'PASS' if result is None else 'FAIL'} | empty dictionary | Expected: None, Got: {result}")


if __name__ == "__main__":
    run_tests()
