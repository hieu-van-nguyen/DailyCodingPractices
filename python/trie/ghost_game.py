"""
This problem was asked by Two Sigma.

Ghost is a two-person word game where players alternate appending letters
to a word. The first person who spells out a word, or creates a prefix for
which there is no possible continuation, loses. Here is a sample game:

Player 1: g
Player 2: h
Player 1: o
Player 2: s
Player 1: t [loses]

Given a dictionary of words, determine the letters the first player should
start with, such that with optimal play they cannot lose.

For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
winning start letter would be b

Erratum: under the rules as stated the winning start letters for that
dictionary are b AND c. After "c" the second player is forced to play "a";
the first player then plays "l" (not "t", which spells "cat" and loses),
and the second player is forced to finish "calf" and loses. Only "d" loses
(d-o-g: the first player is forced to spell "dog"). The tests below
confirm this with an independent search that works on plain strings.
"""


def winning_first_letters(dictionary):
    """
    A game-tree search over a trie of the words. At a prefix, the player to
    move must append a letter; a letter that completes a dictionary word
    loses on the spot, and a letter that does not continue towards any
    word creates a prefix with no continuation and also loses, so only
    letters that lead to a longer, still incomplete prefix can ever be
    worth playing. The mover WINS from a prefix if some such letter
    leads to a prefix from which the opponent loses; a mover with no such
    letter (every move completes a word) loses. The first player's
    winning start letters are those first letters whose resulting prefix
    is a loss for the second player (and which do not themselves
    spell a one-letter word).

    Returns the letters as a sorted list ([] if the first player has no
    safe start). Words are assumed to be non-empty; duplicates are fine.

    Time Complexity: O(total letters in the dictionary)
    Space Complexity: O(total letters in the dictionary)
    """
    root = {}
    for word in dictionary:
        node = root
        for letter in word:
            node = node.setdefault(letter, {})
        node["$"] = True

    memo = {}

    def mover_wins(node):
        key = id(node)
        if key not in memo:
            memo[key] = any(
                "$" not in child and not mover_wins(child)
                for letter, child in node.items() if letter != "$"
            )
        return memo[key]

    return sorted(letter for letter, child in root.items()
                  if letter != "$" and "$" not in child and not mover_wins(child))


def winning_first_letters_by_strings(dictionary):
    """
    Independent oracle, no trie: the same game played on plain strings,
    looking up the dictionary by scanning it.
    """
    words = set(dictionary)

    def mover_wins(prefix):
        letters = {word[len(prefix)] for word in words
                   if word.startswith(prefix) and len(word) > len(prefix)}
        for letter in letters:
            new_prefix = prefix + letter
            if new_prefix in words:
                continue                              # spells a word: loses
            if not mover_wins(new_prefix):
                return True
        return False

    first_letters = {word[0] for word in words}
    return sorted(letter for letter in first_letters
                  if letter not in words and not mover_wins(letter))


# --- Test Suite ---

def run_tests():
    result = winning_first_letters(["cat", "calf", "dog", "bear"])
    print(f"Test 1: {'PASS' if result == ['b', 'c'] else 'FAIL'} | prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: ['b', 'c'], Got: {result}")

    # The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
    result = winning_first_letters(["ghost"])
    print(f"Test 2: {'PASS' if result == [] else 'FAIL'} | one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 must finish it | Expected: [], Got: {result}")

    result = winning_first_letters(["ghos"])
    print(f"Test 3: {'PASS' if result == ['g'] else 'FAIL'} | a four-letter word: Player 2 types the last letter and loses | Expected: ['g'], Got: {result}")

    result = winning_first_letters(["a", "bc"])
    print(f"Test 4: {'PASS' if result == ['b'] else 'FAIL'} | a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: {result}")

    result = winning_first_letters(["abc", "abd"])
    print(f"Test 5: {'PASS' if result == [] else 'FAIL'} | both words end on the third letter, which Player 1 must type | Expected: [], Got: {result}")

    print(f"Test 6: {'PASS' if winning_first_letters([]) == [] else 'FAIL'} | empty dictionary")

    result = winning_first_letters(["car", "cart"])
    print(f"Test 7: {'PASS' if result == [] else 'FAIL'} | a word that is the prefix of another: whoever types the r of car loses | Got: {result}")

    import random
    rng = random.Random(78)
    bad, nonempty = [], 0
    for _ in range(500):
        words = list({"".join(rng.choice("abc") for _ in range(rng.randint(1, 5))) for _ in range(rng.randint(0, 7))})
        ours, theirs = winning_first_letters(words), winning_first_letters_by_strings(words)
        nonempty += bool(ours)
        if ours != theirs:
            bad.append(words)
    ok = not bad and 20 < nonempty < 480
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | 500 seeded random dictionaries match the plain-string game search ({nonempty} have a winning letter) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
