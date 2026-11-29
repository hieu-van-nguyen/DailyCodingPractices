//go:build ignore

// This problem was asked by MIT.
//
// Blackjack is a two player card game whose rules are as follows:
//
// The player and then the dealer are each given two cards.
// The player can then "hit", or ask for arbitrarily many additional cards,
// so long as their total does not exceed 21.
// The dealer must then hit if their total is 16 or lower, otherwise pass.
// Finally, the two compare totals, and the one with the greatest sum not
// exceeding 21 is the winner.
// For this problem, cards values are counted as follows: each card between
// 2 and 10 counts as their face value, face cards count as 10, and aces
// count as 1.
//
// Given perfect knowledge of the sequence of cards in the deck, implement a
// blackjack solver that maximizes the player's score (that is, wins minus
// losses).
//
// Rules fixed by this implementation, where the prompt leaves room:
//   - The deck is a slice of card VALUES (1 for an ace, 10 for 10/J/Q/K),
//     dealt from the front and played through round after round.
//   - Deal order in a round: two cards to the player, two to the dealer;
//     then the player's hits come off the top, then the dealer's.
//   - The player may keep hitting while the total is 21 or less; going over
//     21 is a bust, a loss that ends the round at once (the dealer draws no
//     more cards).
//   - The dealer hits on 16 or less and stands on 17 or more.
//   - A round is won (+1) by a higher total not over 21, or when the dealer
//     busts; equal totals are a push (0).
//   - A round can only be played if the deck holds every card it needs. When
//     no option for the next round can be completed, the game is over.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// Solution holds the best total score and the number of hits to take in each
// successive round.
type Solution struct {
	Score int
	Plan  []int
}

// PlayRound plays one round from position with the player taking exactly hits
// extra cards. Returns (result, nextPosition, true) with result in {+1, 0, -1},
// or ok=false when the deck cannot supply the needed cards (including an
// intermediate bust: the player cannot hit a hand that is already over 21).
func PlayRound(deck []int, position, hits int) (result, next int, ok bool) {
	if position+4 > len(deck) {
		return 0, 0, false
	}

	player := deck[position] + deck[position+1]
	dealer := deck[position+2] + deck[position+3]
	cursor := position + 4

	for h := 0; h < hits; h++ {
		if player > 21 || cursor >= len(deck) {
			return 0, 0, false
		}
		player += deck[cursor]
		cursor++
	}

	if player > 21 {
		return -1, cursor, true
	}

	for dealer <= 16 {
		if cursor >= len(deck) {
			return 0, 0, false
		}
		dealer += deck[cursor]
		cursor++
	}

	if dealer > 21 || player > dealer {
		return 1, cursor, true
	}
	if player == dealer {
		return 0, cursor, true
	}
	return -1, cursor, true
}

// BestScore uses dynamic programming over positions in the deck. best(pos) is
// the highest wins-minus-losses obtainable from the cards at pos onward: try
// every number of hits for this round, add that round's result to the best of
// what remains after it, and take the maximum (the smallest hit count wins
// ties). Positions repeat across choices, so results are cached. Returns the
// score and the hits per round.
//
// Time Complexity: O(n^3) worst case (n positions, up to n hit counts each,
// and each option replays up to n cards)
// Space Complexity: O(n)
func BestScore(deck []int) Solution {
	cards := slices.Clone(deck)
	return solve(cards, 0, map[int]Solution{})
}

func solve(deck []int, position int, cache map[int]Solution) Solution {
	if cached, ok := cache[position]; ok {
		return cached
	}
	var best Solution
	found := false
	for hits := 0; hits < len(deck); hits++ {
		result, next, ok := PlayRound(deck, position, hits)
		if !ok {
			if hits > 0 && position+4+hits > len(deck) {
				break
			}
			continue
		}
		later := solve(deck, next, cache)
		total := result + later.Score
		if !found || total > best.Score {
			plan := []int{hits}
			plan = append(plan, later.Plan...)
			best = Solution{Score: total, Plan: plan}
			found = true
		}
	}
	if !found {
		best = Solution{Score: 0, Plan: []int{}}
	}
	cache[position] = best
	return best
}

// BestScoreBruteForce is an independent oracle: a card-by-card decision tree
// (hit or stand) with no caching, written without PlayRound, scoring each
// finished round directly.
func BestScoreBruteForce(deck []int) int {
	return goFrom(deck, 0)
}

func goFrom(deck []int, pos int) int {
	if pos+4 > len(deck) {
		return 0
	}
	var best optInt
	playerTurn(deck, pos, pos+4, deck[pos]+deck[pos+1], &best)
	if !best.set {
		return 0
	}
	return best.value
}

// optInt is the Go stand-in for Java's nullable Integer.
type optInt struct {
	value int
	set   bool
}

func playerTurn(deck []int, pos, cursor, player int, best *optInt) {
	// Option 1: stand (the player's total is final).
	if standValue, ok := dealerTurn(deck, pos, cursor, player); ok {
		consider(best, standValue)
	}
	// Option 2: hit, if allowed (total <= 21) and a card is left.
	if player <= 21 && cursor < len(deck) {
		newTotal := player + deck[cursor]
		if newTotal > 21 {
			consider(best, -1+goFrom(deck, cursor+1)) // bust: round over right away
		} else {
			playerTurn(deck, pos, cursor+1, newTotal, best)
		}
	}
}

func dealerTurn(deck []int, pos, cursorStart, player int) (int, bool) {
	if player > 21 {
		return 0, false
	}
	cursor := cursorStart
	dealer := deck[pos+2] + deck[pos+3]
	for dealer <= 16 {
		if cursor >= len(deck) {
			return 0, false
		}
		dealer += deck[cursor]
		cursor++
	}
	var outcome int
	switch {
	case dealer > 21 || player > dealer:
		outcome = 1
	case player == dealer:
		outcome = 0
	default:
		outcome = -1
	}
	return outcome + goFrom(deck, cursor), true
}

func consider(best *optInt, value int) {
	if !best.set || value > best.value {
		best.value = value
		best.set = true
	}
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

func is(s Solution, score int, plan ...int) bool {
	return s.Score == score && slices.Equal(s.Plan, plan)
}

func show(s Solution) string {
	parts := make([]string, len(s.Plan))
	for i, v := range s.Plan {
		parts[i] = strconv.Itoa(v)
	}
	return fmt.Sprintf("(%d, [%s])", s.Score, strings.Join(parts, ", "))
}

func repeat(cards []int, times int) []int {
	out := make([]int, len(cards)*times)
	for i := range out {
		out[i] = cards[i%len(cards)]
	}
	return out
}

func randomDeck(rng *rand.Rand, minLength, maxLength int) []int {
	values := []int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10}
	deck := make([]int, minLength+rng.Intn(maxLength-minLength+1))
	for i := range deck {
		deck[i] = values[rng.Intn(len(values))]
	}
	return deck
}

func main() {
	// Player 20, dealer 16 who must hit a 10 and busts.
	s := BestScore([]int{10, 10, 10, 6, 10})
	check(1, is(s, 1, 0), "the dealer busts | Expected: (1, [0]), Got: "+show(s))

	// Player 17 against 20 and no cards left to hit with: a forced loss.
	s = BestScore([]int{10, 7, 10, 10})
	check(2, is(s, -1, 0), "a forced loss | Expected: (-1, [0]), Got: "+show(s))

	s = BestScore([]int{10, 8, 10, 8})
	check(3, is(s, 0, 0), "equal totals are a push | Expected: (0, [0]), Got: "+show(s))

	// Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
	s = BestScore([]int{5, 5, 10, 7, 6, 5})
	check(4, is(s, 1, 2), "hitting twice turns a loss into a win | Expected: (1, [2]), Got: "+show(s))

	s = BestScore(repeat([]int{10, 10, 10, 6, 10}, 2))
	check(5, is(s, 2, 0, 0), "two rounds back to back | Expected: (2, [0, 0]), Got: "+show(s))

	check(6, is(BestScore([]int{}), 0) && is(BestScore([]int{10, 10, 10}), 0),
		"too few cards for a round: score 0, no rounds")

	// Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
	s = BestScore([]int{5, 5, 10, 10, 10, 5})
	check(7, is(s, 0, 1), "the best available is a push | Expected: (0, [1]), Got: "+show(s))

	rng := rand.New(rand.NewSource(57))
	bad := 0
	for round := 0; round < 250; round++ {
		deck := randomDeck(rng, 0, 14)
		if BestScore(deck).Score != BestScoreBruteForce(deck) {
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: %d", bad))

	bad = 0
	for round := 0; round < 100; round++ {
		deck := randomDeck(rng, 5, 14)
		solution := BestScore(deck)
		position := 0
		total := 0
		valid := true
		for _, hits := range solution.Plan {
			result, next, ok := PlayRound(deck, position, hits)
			if !ok {
				valid = false
				break
			}
			total += result
			position = next
		}
		if !valid || total != solution.Score {
			bad++
		}
	}
	check(9, bad == 0, fmt.Sprintf("replaying each returned plan reproduces its score | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
