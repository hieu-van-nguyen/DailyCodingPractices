/*
 * This problem was asked by MIT.
 *
 * Blackjack is a two player card game whose rules are as follows:
 *
 * The player and then the dealer are each given two cards.
 * The player can then "hit", or ask for arbitrarily many additional cards,
 * so long as their total does not exceed 21.
 * The dealer must then hit if their total is 16 or lower, otherwise pass.
 * Finally, the two compare totals, and the one with the greatest sum not
 * exceeding 21 is the winner.
 * For this problem, cards values are counted as follows: each card between
 * 2 and 10 counts as their face value, face cards count as 10, and aces
 * count as 1.
 *
 * Given perfect knowledge of the sequence of cards in the deck, implement a
 * blackjack solver that maximizes the player's score (that is, wins minus
 * losses).
 *
 * Rules fixed by this implementation, where the prompt leaves room:
 *   - The deck is an array of card VALUES (1 for an ace, 10 for 10/J/Q/K),
 *     dealt from the front and played through round after round.
 *   - Deal order in a round: two cards to the player, two to the dealer;
 *     then the player's hits come off the top, then the dealer's.
 *   - The player may keep hitting while the total is 21 or less; going over
 *     21 is a bust, a loss that ends the round at once (the dealer draws no
 *     more cards).
 *   - The dealer hits on 16 or less and stands on 17 or more.
 *   - A round is won (+1) by a higher total not over 21, or when the dealer
 *     busts; equal totals are a push (0).
 *   - A round can only be played if the deck holds every card it needs. When
 *     no option for the next round can be completed, the game is over.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class BlackjackSolver {

    private BlackjackSolver() {
    }

    /** Best total score and the number of hits to take in each successive round. */
    public record Solution(int score, List<Integer> plan) {
    }

    /**
     * Plays one round from {@code position} with the player taking exactly {@code hits} extra cards. Returns
     * {result, nextPosition} with result in {+1, 0, -1}, or null when the deck cannot supply the needed cards
     * (including an intermediate bust: the player cannot hit a hand that is already over 21).
     */
    public static int[] playRound(int[] deck, int position, int hits) {
        if (position + 4 > deck.length) {
            return null;
        }

        int player = deck[position] + deck[position + 1];
        int dealer = deck[position + 2] + deck[position + 3];
        int cursor = position + 4;

        for (int h = 0; h < hits; h++) {
            if (player > 21 || cursor >= deck.length) {
                return null;
            }
            player += deck[cursor];
            cursor++;
        }

        if (player > 21) {
            return new int[]{-1, cursor};
        }

        while (dealer <= 16) {
            if (cursor >= deck.length) {
                return null;
            }
            dealer += deck[cursor];
            cursor++;
        }

        if (dealer > 21 || player > dealer) {
            return new int[]{1, cursor};
        }
        if (player == dealer) {
            return new int[]{0, cursor};
        }
        return new int[]{-1, cursor};
    }

    /**
     * Dynamic programming over positions in the deck. best(pos) is the highest wins-minus-losses obtainable from
     * the cards at pos onward: try every number of hits for this round, add that round's result to the best of
     * what remains after it, and take the maximum (the smallest hit count wins ties). Positions repeat across
     * choices, so results are cached. Returns the score and the hits per round.
     *
     * <p>Time Complexity: O(n^3) worst case (n positions, up to n hit counts each, and each option replays up
     * to n cards)
     * <p>Space Complexity: O(n)
     */
    public static Solution bestScore(int[] deck) {
        int[] cards = deck.clone();
        return solve(cards, 0, new HashMap<>());
    }

    private static Solution solve(int[] deck, int position, Map<Integer, Solution> cache) {
        Solution cached = cache.get(position);
        if (cached != null) {
            return cached;
        }
        Solution best = null;
        for (int hits = 0; hits < deck.length; hits++) {
            int[] outcome = playRound(deck, position, hits);
            if (outcome == null) {
                if (hits > 0 && position + 4 + hits > deck.length) {
                    break;
                }
                continue;
            }
            Solution later = solve(deck, outcome[1], cache);
            int total = outcome[0] + later.score();
            if (best == null || total > best.score()) {
                List<Integer> plan = new ArrayList<>();
                plan.add(hits);
                plan.addAll(later.plan());
                best = new Solution(total, plan);
            }
        }
        if (best == null) {
            best = new Solution(0, List.of());
        }
        cache.put(position, best);
        return best;
    }

    /**
     * Independent oracle: a card-by-card decision tree (hit or stand) with no caching, written without
     * {@link #playRound}, scoring each finished round directly.
     */
    public static int bestScoreBruteForce(int[] deck) {
        return go(deck, 0);
    }

    private static int go(int[] deck, int pos) {
        int n = deck.length;
        if (pos + 4 > n) {
            return 0;
        }
        Integer[] best = new Integer[1];
        playerTurn(deck, pos, pos + 4, deck[pos] + deck[pos + 1], best);
        return best[0] == null ? 0 : best[0];
    }

    private static void playerTurn(int[] deck, int pos, int cursor, int player, Integer[] best) {
        // Option 1: stand (the player's total is final).
        Integer standValue = dealerTurn(deck, pos, cursor, player);
        if (standValue != null) {
            consider(best, standValue);
        }
        // Option 2: hit, if allowed (total <= 21) and a card is left.
        if (player <= 21 && cursor < deck.length) {
            int newTotal = player + deck[cursor];
            if (newTotal > 21) {
                consider(best, -1 + go(deck, cursor + 1));          // bust: round over right away
            } else {
                playerTurn(deck, pos, cursor + 1, newTotal, best);
            }
        }
    }

    private static Integer dealerTurn(int[] deck, int pos, int cursorStart, int player) {
        if (player > 21) {
            return null;
        }
        int cursor = cursorStart;
        int dealer = deck[pos + 2] + deck[pos + 3];
        while (dealer <= 16) {
            if (cursor >= deck.length) {
                return null;
            }
            dealer += deck[cursor];
            cursor++;
        }
        int outcome;
        if (dealer > 21 || player > dealer) {
            outcome = 1;
        } else if (player == dealer) {
            outcome = 0;
        } else {
            outcome = -1;
        }
        return outcome + go(deck, cursor);
    }

    private static void consider(Integer[] best, int value) {
        if (best[0] == null || value > best[0]) {
            best[0] = value;
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean is(Solution s, int score, Integer... plan) {
        return s.score() == score && s.plan().equals(List.of(plan));
    }

    private static String show(Solution s) {
        return "(" + s.score() + ", " + s.plan() + ")";
    }

    private static int[] repeat(int[] cards, int times) {
        int[] out = new int[cards.length * times];
        for (int i = 0; i < out.length; i++) {
            out[i] = cards[i % cards.length];
        }
        return out;
    }

    private static int[] randomDeck(Random rng, int minLength, int maxLength) {
        int[] values = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10};
        int[] deck = new int[minLength + rng.nextInt(maxLength - minLength + 1)];
        for (int i = 0; i < deck.length; i++) {
            deck[i] = values[rng.nextInt(values.length)];
        }
        return deck;
    }

    public static void main(String[] args) {
        // Player 20, dealer 16 who must hit a 10 and busts.
        Solution s = bestScore(new int[]{10, 10, 10, 6, 10});
        check(1, is(s, 1, 0), "the dealer busts | Expected: (1, [0]), Got: " + show(s));

        // Player 17 against 20 and no cards left to hit with: a forced loss.
        s = bestScore(new int[]{10, 7, 10, 10});
        check(2, is(s, -1, 0), "a forced loss | Expected: (-1, [0]), Got: " + show(s));

        s = bestScore(new int[]{10, 8, 10, 8});
        check(3, is(s, 0, 0), "equal totals are a push | Expected: (0, [0]), Got: " + show(s));

        // Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
        s = bestScore(new int[]{5, 5, 10, 7, 6, 5});
        check(4, is(s, 1, 2), "hitting twice turns a loss into a win | Expected: (1, [2]), Got: " + show(s));

        s = bestScore(repeat(new int[]{10, 10, 10, 6, 10}, 2));
        check(5, is(s, 2, 0, 0), "two rounds back to back | Expected: (2, [0, 0]), Got: " + show(s));

        check(6, is(bestScore(new int[]{}), 0) && is(bestScore(new int[]{10, 10, 10}), 0),
                "too few cards for a round: score 0, no rounds");

        // Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
        s = bestScore(new int[]{5, 5, 10, 10, 10, 5});
        check(7, is(s, 0, 1), "the best available is a push | Expected: (0, [1]), Got: " + show(s));

        Random rng = new Random(57);
        int bad = 0;
        for (int round = 0; round < 250; round++) {
            int[] deck = randomDeck(rng, 0, 14);
            if (bestScore(deck).score() != bestScoreBruteForce(deck)) {
                bad++;
            }
        }
        check(8, bad == 0, "250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: " + bad);

        bad = 0;
        for (int round = 0; round < 100; round++) {
            int[] deck = randomDeck(rng, 5, 14);
            Solution solution = bestScore(deck);
            int position = 0;
            Integer total = 0;
            for (int hits : solution.plan()) {
                int[] outcome = playRound(deck, position, hits);
                if (outcome == null) {
                    total = null;
                    break;
                }
                total += outcome[0];
                position = outcome[1];
            }
            if (total == null || total != solution.score()) {
                bad++;
            }
        }
        check(9, bad == 0, "replaying each returned plan reproduces its score | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
