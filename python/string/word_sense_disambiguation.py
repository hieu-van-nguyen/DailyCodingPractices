"""
This problem was asked by Quora.

Word sense disambiguation is the problem of determining which sense a word
takes on in a particular setting, if that word has multiple meanings. For
example, in the sentence "I went to get money from the bank", bank probably
means the place where people deposit money, not the land beside a river or
lake.

Suppose you are given a list of meanings for several words, formatted like
so:

{
    "word_1": ["meaning one", "meaning two", ...],
    ...
    "word_n": ["meaning one", "meaning two", ...]
}

Given a sentence, most of whose words are contained in the meaning list
above, create an algorithm that determines the likely sense of each possibly
ambiguous word.
"""

import re

STOP_WORDS = frozenset(
    "a an the of to in on at by for with from and or but is are was were be been am i you he she it we they "
    "my your his her its our their this that these those as if then so not no do does did have has had".split()
)


def _content_words(text):
    return {word for word in re.findall(r"[a-z0-9']+", text.lower()) if word not in STOP_WORDS}


def disambiguate(sentence, meanings):
    """
    A simplified Lesk algorithm. A word's sense is judged by the company
    it keeps: for every ambiguous word of the sentence, score each of its
    meanings by how many content words (everything except common
    function words like "the" and "of") the meaning's text shares with the REST of the
    sentence, and pick the meaning with the highest overlap. The word being
    decided is excluded from its own context, but other ambiguous words
    count, so "bank" is helped by "money" and "deposit".

    Ties (including no overlap at all) go to the FIRST listed meaning, so list the
    most common sense first, the usual dictionary convention.

    `meanings` is {word: [meaning text, ...]}; matching is case-insensitive.
    Returns {word: chosen meaning} for the words of the sentence that
    appear in `meanings` (words with an empty list of meanings are skipped; a
    word appearing twice is decided once).

    Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
    Space Complexity: O(L)
    """
    table = {word.lower(): options for word, options in meanings.items() if options}
    words = re.findall(r"[a-z0-9']+", sentence.lower())
    chosen = {}
    for position, word in enumerate(words):
        if word not in table or word in chosen:
            continue
        context = _content_words(" ".join(words[:position] + words[position + 1:]))
        best_score, best_meaning = -1, None
        for meaning in table[word]:
            score = len(_content_words(meaning) & context)
            if score > best_score:
                best_score, best_meaning = score, meaning
        chosen[word] = best_meaning
    return chosen


# --- Test Suite ---

def run_tests():
    meanings = {
        "bank": ["a financial institution where people deposit and borrow money", "the land beside a river or lake"],
        "bat": ["a flying nocturnal mammal that lives in caves", "a wooden club used to hit the ball in baseball"],
        "spring": ["the season after winter with new flowers", "a coiled piece of metal that returns to its shape", "a source of water from the ground"],
        "money": ["currency used to buy things"],
    }
    result = disambiguate("I went to get money from the bank", meanings)
    print(f"Test 1: {'PASS' if result['bank'].startswith('a financial institution') else 'FAIL'} | prompt example: bank next to money means the financial institution | Got: {result['bank']}")

    result = disambiguate("We sat on the bank of the river and watched the lake", meanings)
    print(f"Test 2: {'PASS' if result['bank'] == 'the land beside a river or lake' else 'FAIL'} | river and lake point to the land beside water | Got: {result['bank']}")

    print(f"Test 3: {'PASS' if disambiguate('He swung the bat and hit the ball', meanings)['bat'].startswith('a wooden club') else 'FAIL'} | hit the ball selects the baseball bat")
    reordered = {"bat": list(reversed(meanings["bat"]))}
    result = disambiguate("The bat is a nocturnal mammal that sleeps in caves", reordered)
    print(f"Test 4: {'PASS' if result['bat'].startswith('a flying') else 'FAIL'} | the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it) | Got: {result['bat']}")
    print(f"Test 5: {'PASS' if disambiguate('The spring was cold, with winter flowers', meanings)['spring'].startswith('the season') and disambiguate('Water came from a spring in the ground', meanings)['spring'].startswith('a source of water') else 'FAIL'} | three senses: season (winter, flowers), water source (water, ground)")

    result = disambiguate("Nothing here is ambiguous", meanings)
    print(f"Test 6: {'PASS' if result == {} else 'FAIL'} | sentences with no listed word give no decisions")

    result = disambiguate("bank", meanings)
    print(f"Test 7: {'PASS' if result['bank'].startswith('a financial') else 'FAIL'} | no context at all: ties go to the first listed (most common) sense")

    result = disambiguate("Bank money, BANK river", meanings)
    print(f"Test 8: {'PASS' if list(result) == ['bank', 'money'] else 'FAIL'} | case-insensitive, and a word that occurs twice is decided once | Got: {list(result)}")

    result = disambiguate("I saw the bat near the bank where people deposit money", {**meanings, "bat": ["a flying mammal", "a club to hit the ball"]})
    print(f"Test 9: {'PASS' if result['bank'].startswith('a financial') and result['bat'] == 'a flying mammal' else 'FAIL'} | several ambiguous words in one sentence are each decided | Got: {result}")

    print(f"Test 10: {'PASS' if disambiguate('the bank', {'bank': []}) == {} and disambiguate('', meanings) == {} else 'FAIL'} | words with no meanings, and an empty sentence, are skipped")


if __name__ == "__main__":
    run_tests()
