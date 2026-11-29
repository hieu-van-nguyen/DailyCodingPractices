"""
This problem was asked by MIT.

Blackjack is a two player card game whose rules are as follows:

The player and then the dealer are each given two cards.
The player can then "hit", or ask for arbitrarily many additional cards,
so long as their total does not exceed 21.
The dealer must then hit if their total is 16 or lower, otherwise pass.
Finally, the two compare totals, and the one with the greatest sum not
exceeding 21 is the winner.
For this problem, cards values are counted as follows: each card between
2 and 10 counts as their face value, face cards count as 10, and aces
count as 1.

Given perfect knowledge of the sequence of cards in the deck, implement a
blackjack solver that maximizes the player's score (that is, wins minus
losses).

Rules fixed by this implementation, where the prompt leaves room:
  - The deck is a list of card VALUES (1 for an ace, 10 for 10/J/Q/K),
    dealt from the front and played through round after round.
  - Deal order in a round: two cards to the player, two to the dealer;
    then the player's hits come off the top, then the dealer's.
  - The player may keep hitting while the total is 21 or less; going over
    21 is a bust, a loss that ends the round at once (the dealer draws no
    more cards).
  - The dealer hits on 16 or less and stands on 17 or more.
  - A round is won (+1) by a higher total not over 21, or when the dealer
    busts; equal totals are a push (0).
  - A round can only be played if the deck holds every card it needs. When
    no option for the next round can be completed, the game is over.
"""

from functools import lru_cache


def play_round(deck, position, hits):
    """
    Plays one round from `position` with the player taking exactly `hits`
    extra cards. Returns (result, next_position) with result in
    {+1, 0, -1}, or None when the deck cannot supply the needed cards
    (including an intermediate bust: the player cannot hit a hand that is
    already over 21).
    """
    if position + 4 > len(deck):
        return None

    player = deck[position] + deck[position + 1]
    dealer = deck[position + 2] + deck[position + 3]
    cursor = position + 4

    for _ in range(hits):
        if player > 21 or cursor >= len(deck):
            return None
        player += deck[cursor]
        cursor += 1

    if player > 21:
        return -1, cursor

    while dealer <= 16:
        if cursor >= len(deck):
            return None
        dealer += deck[cursor]
        cursor += 1

    if dealer > 21 or player > dealer:
        return 1, cursor
    if player == dealer:
        return 0, cursor
    return -1, cursor


def best_score(deck):
    """
    Dynamic programming over positions in the deck. best(pos) is the
    highest wins-minus-losses obtainable from the cards at pos onward: try
    every number of hits for this round, add that round's result to the
    best of what remains after it, and take the maximum. Positions repeat
    across choices, so results are cached. Returns (score, hits_per_round).

    Time Complexity: O(n^3) worst case (n positions, up to n hit counts
    each, and each option replays up to n cards)
    Space Complexity: O(n)
    """
    deck = tuple(deck)

    @lru_cache(maxsize=None)
    def solve(position):
        options = []
        for hits in range(len(deck)):
            outcome = play_round(deck, position, hits)
            if outcome is None:
                if hits > 0 and position + 4 + hits > len(deck):
                    break
                continue
            result, next_position = outcome
            later_score, later_plan = solve(next_position)
            options.append((result + later_score, (hits,) + later_plan))
        if not options:
            return 0, ()
        return max(options, key=lambda option: option[0])

    score, plan = solve(0)
    return score, list(plan)


def best_score_brute_force(deck):
    """
    Independent oracle: a card-by-card decision tree (hit or stand) with
    no caching, written without play_round, scoring each finished round
    directly.
    """
    n = len(deck)

    def go(pos):
        if pos + 4 > n:
            return 0
        best = [None]

        def player_turn(cursor, player):
            # Option 1: stand (the player's total is final).
            stand_value = dealer_turn(cursor, player)
            if stand_value is not None:
                consider(stand_value)
            # Option 2: hit, if allowed (total <= 21) and a card is left.
            if player <= 21 and cursor < n:
                new_total = player + deck[cursor]
                if new_total > 21:
                    consider(-1 + go(cursor + 1))          # bust: round over right away
                else:
                    player_turn(cursor + 1, new_total)

        def dealer_turn(cursor, player):
            if player > 21:
                return None
            dealer = deck[pos + 2] + deck[pos + 3]
            while dealer <= 16:
                if cursor >= n:
                    return None
                dealer += deck[cursor]
                cursor += 1
            if dealer > 21 or player > dealer:
                outcome = 1
            elif player == dealer:
                outcome = 0
            else:
                outcome = -1
            return outcome + go(cursor)

        def consider(value):
            if best[0] is None or value > best[0]:
                best[0] = value

        player_turn(pos + 4, deck[pos] + deck[pos + 1])
        return 0 if best[0] is None else best[0]

    return go(0)


# --- Test Suite ---

def run_tests():
    # Player 20, dealer 16 who must hit a 10 and busts.
    score, plan = best_score([10, 10, 10, 6, 10])
    print(f"Test 1: {'PASS' if (score, plan) == (1, [0]) else 'FAIL'} | the dealer busts | Expected: (1, [0]), Got: {(score, plan)}")

    # Player 17 against 20 and no cards left to hit with: a forced loss.
    score, plan = best_score([10, 7, 10, 10])
    print(f"Test 2: {'PASS' if (score, plan) == (-1, [0]) else 'FAIL'} | a forced loss | Expected: (-1, [0]), Got: {(score, plan)}")

    score, plan = best_score([10, 8, 10, 8])
    print(f"Test 3: {'PASS' if (score, plan) == (0, [0]) else 'FAIL'} | equal totals are a push | Expected: (0, [0]), Got: {(score, plan)}")

    # Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
    score, plan = best_score([5, 5, 10, 7, 6, 5])
    print(f"Test 4: {'PASS' if (score, plan) == (1, [2]) else 'FAIL'} | hitting twice turns a loss into a win | Expected: (1, [2]), Got: {(score, plan)}")

    score, plan = best_score([10, 10, 10, 6, 10] * 2)
    print(f"Test 5: {'PASS' if (score, plan) == (2, [0, 0]) else 'FAIL'} | two rounds back to back | Expected: (2, [0, 0]), Got: {(score, plan)}")

    print(f"Test 6: {'PASS' if best_score([]) == (0, []) and best_score([10, 10, 10]) == (0, []) else 'FAIL'} | too few cards for a round: score 0, no rounds")

    # Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
    score, plan = best_score([5, 5, 10, 10, 10, 5])
    print(f"Test 7: {'PASS' if (score, plan) == (0, [1]) else 'FAIL'} | the best available is a push | Expected: (0, [1]), Got: {(score, plan)}")

    import random
    rng = random.Random(57)
    bad = []
    for _ in range(250):
        deck = [rng.choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10]) for _ in range(rng.randint(0, 14))]
        score, plan = best_score(deck)
        if score != best_score_brute_force(deck):
            bad.append(deck)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: {bad[:2]}")

    bad = []
    for _ in range(100):
        deck = [rng.choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10]) for _ in range(rng.randint(5, 14))]
        score, plan = best_score(deck)
        position, total = 0, 0
        for hits in plan:
            outcome = play_round(tuple(deck), position, hits)
            if outcome is None:
                total = None
                break
            total += outcome[0]
            position = outcome[1]
        if total != score:
            bad.append(deck)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | replaying each returned plan reproduces its score | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
