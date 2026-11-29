//go:build ignore

// This problem was asked by Facebook.
//
// In chess, the Elo rating system is used to calculate player strengths based
// on game results.
//
// A simplified description of the Elo system is as follows. Every player
// begins at the same score. For each subsequent game, the loser transfers
// some points to the winner, where the amount of points transferred depends
// on how unlikely the win is. For example, a 1200-ranked player should gain
// much more points for beating a 2000-ranked player than for beating a
// 1300-ranked player.
//
// Implement this system.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"sort"
)

// EloRatingSystem is the standard Elo model. Two players rated a and b are expected to score
//
//	E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))
//
// against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
// stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
//
//	K * (actual score - expected score)
//
// so a win moves the winner up by K * (1 - E): LARGE when the win was unlikely (E near 0), SMALL when it was
// expected (E near 1). The loser gives up exactly the same amount, so the total number of points in the system
// never changes, which is the "transfer" in the prompt. K (default 32) caps how many points one game can move,
// and 400 is the conventional scale.
//
// Every player starts at initialRating (default 1000) the first time they are seen. Ratings are floats and are
// not rounded, so no points are created or lost to rounding. Players are identified by name.
//
// RecordGame: O(1), Leaderboard: O(P log P) for P players.
type EloRatingSystem struct {
	initialRating float64
	kFactor       float64
	scale         float64
	ratings       map[string]float64
	games         map[string]int
}

// RatingEntry is one leaderboard row.
type RatingEntry struct {
	Player string
	Rating float64
}

var (
	errBadParams = errors.New("k_factor and scale must be positive")
	errSelfPlay  = errors.New("a player cannot play themselves")
)

// NewDefaultEloRatingSystem uses initial rating 1000, K = 32 and scale 400.
func NewDefaultEloRatingSystem() *EloRatingSystem {
	system, _ := NewEloRatingSystem(1000, 32, 400)
	return system
}

// NewEloRatingSystem: K factor and scale must be positive (an error is returned otherwise).
func NewEloRatingSystem(initialRating, kFactor, scale float64) (*EloRatingSystem, error) {
	if !(kFactor > 0) || !(scale > 0) {
		return nil, errBadParams
	}
	return &EloRatingSystem{
		initialRating: initialRating,
		kFactor:       kFactor,
		scale:         scale,
		ratings:       map[string]float64{},
		games:         map[string]int{},
	}, nil
}

// Rating returns the player's rating (the initial rating for unseen players).
func (e *EloRatingSystem) Rating(player string) float64 {
	if value, ok := e.ratings[player]; ok {
		return value
	}
	return e.initialRating
}

// SetRating places a player at a chosen rating (for example to import existing rankings).
func (e *EloRatingSystem) SetRating(player string, value float64) {
	e.ratings[player] = value
	if _, ok := e.games[player]; !ok {
		e.games[player] = 0
	}
}

// GamesPlayed returns how many games the player has played.
func (e *EloRatingSystem) GamesPlayed(player string) int {
	return e.games[player]
}

// ExpectedScore is the expected score of player against opponent, between 0 and 1.
func (e *EloRatingSystem) ExpectedScore(player, opponent string) float64 {
	difference := e.Rating(opponent) - e.Rating(player)
	return 1 / (1 + math.Pow(10, difference/e.scale))
}

func (e *EloRatingSystem) apply(player, opponent string, score float64) (float64, error) {
	if player == opponent {
		return 0, errSelfPlay
	}
	delta := e.kFactor * (score - e.ExpectedScore(player, opponent))
	e.ratings[player] = e.Rating(player) + delta
	e.ratings[opponent] = e.Rating(opponent) - delta
	e.games[player]++
	e.games[opponent]++
	return delta, nil
}

// RecordGame records a win. Returns the number of points the loser transferred to the winner.
func (e *EloRatingSystem) RecordGame(winner, loser string) (float64, error) {
	return e.apply(winner, loser, 1)
}

// RecordDraw records a draw (each player scores 0.5). Returns the points moved to first, which is negative if
// first was the favourite (a draw costs the stronger player).
func (e *EloRatingSystem) RecordDraw(first, second string) (float64, error) {
	return e.apply(first, second, 0.5)
}

// Leaderboard lists players from highest to lowest rating (ties by name, so the order is stable).
func (e *EloRatingSystem) Leaderboard() []RatingEntry {
	entries := make([]RatingEntry, 0, len(e.ratings))
	for player, rating := range e.ratings {
		entries = append(entries, RatingEntry{player, rating})
	}
	sort.Slice(entries, func(i, j int) bool {
		if entries[i].Rating != entries[j].Rating {
			return entries[i].Rating > entries[j].Rating
		}
		return entries[i].Player < entries[j].Player
	})
	return entries
}

// TotalPoints sums every player's rating. Players are summed in name order so the result is deterministic.
func (e *EloRatingSystem) TotalPoints() float64 {
	names := make([]string, 0, len(e.ratings))
	for player := range e.ratings {
		names = append(names, player)
	}
	sort.Strings(names)
	total := 0.0
	for _, player := range names {
		total += e.ratings[player]
	}
	return total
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

func isClose(a, b float64) bool {
	return math.Abs(a-b) <= math.Max(1e-9*math.Max(math.Abs(a), math.Abs(b)), 0.0)
}

func gainForUpset(low, high float64) float64 {
	system := NewDefaultEloRatingSystem()
	system.SetRating("underdog", low)
	system.SetRating("favourite", high)
	gain, _ := system.RecordGame("underdog", "favourite")
	return gain
}

func main() {
	big := gainForUpset(1200, 2000)
	small := gainForUpset(1200, 1300)
	check(1, big > small && big > 30 && small < 22, fmt.Sprintf(
		"the prompt's claim: 1200 beating 2000 gains %.2f points, beating 1300 only %.2f", big, small))

	expectedBig := 32 * (1 - 1/(1+math.Pow(10, (2000-1200)/400.0)))
	check(2, isClose(big, expectedBig) && isClose(big, 31.683168316831683),
		"the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68")

	system := NewDefaultEloRatingSystem()
	gain, _ := system.RecordGame("ann", "bob")
	check(3, gain == 16 && system.Rating("ann") == 1016 && system.Rating("bob") == 984,
		fmt.Sprintf("equal ratings: the winner takes K/2 = 16 points from the loser | Got: %v, %v",
			system.Rating("ann"), system.Rating("bob")))

	system = NewDefaultEloRatingSystem()
	system.SetRating("strong", 1400)
	system.SetRating("weak", 1000)
	expectedStrong := system.ExpectedScore("strong", "weak")
	ok := isClose(expectedStrong+system.ExpectedScore("weak", "strong"), 1) && isClose(expectedStrong, 10.0/11)
	check(4, ok, fmt.Sprintf(
		"expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: %.4f",
		expectedStrong))

	favouriteGain, _ := system.RecordGame("strong", "weak")
	check(5, 0 < favouriteGain && favouriteGain < 16 && isClose(favouriteGain, 32.0/11), fmt.Sprintf(
		"the favourite winning gains little (32/11 = 2.91 points) but still something | Got: %.3f", favouriteGain))

	system = NewDefaultEloRatingSystem()
	system.SetRating("strong", 1400)
	system.SetRating("weak", 1000)
	moved, _ := system.RecordDraw("strong", "weak")
	ok = moved < 0 && isClose(system.Rating("strong")+system.Rating("weak"), 2400) && system.Rating("weak") > 1000
	check(6, ok, fmt.Sprintf("a draw takes points from the favourite and gives them to the underdog | Got: %.3f", moved))

	system, _ = NewEloRatingSystem(1500, 20, 400)
	system.RecordGame("x", "y")
	check(7, system.Rating("x") == 1510 && system.Rating("y") == 1490 && system.Rating("new") == 1500,
		"a custom starting rating and K factor are used (and unseen players start at the initial rating)")

	system = NewDefaultEloRatingSystem()
	rng := rand.New(rand.NewSource(140))
	players := []string{}
	for i := 0; i < 12; i++ {
		players = append(players, fmt.Sprintf("p%d", i))
	}
	for i := 0; i < 3000; i++ {
		a := rng.Intn(len(players))
		b := rng.Intn(len(players) - 1)
		if b >= a {
			b++
		}
		if rng.Float64() < 0.5 {
			system.RecordGame(players[a], players[b])
		} else {
			system.RecordDraw(players[a], players[b])
		}
	}
	ok = math.Abs(system.TotalPoints()-1000.0*float64(len(players))) <= 1e-6
	check(8, ok, fmt.Sprintf("after 3000 random games and draws the total points are unchanged (%.6f): every gain is "+
		"exactly some other player's loss", system.TotalPoints()))

	// Strong players should come out on top when results follow true strengths.
	strength := map[string]int{}
	for i, p := range players {
		strength[p] = 800 + 100*i
	}
	system = NewDefaultEloRatingSystem()
	for i := 0; i < 20000; i++ {
		ai := rng.Intn(len(players))
		bi := rng.Intn(len(players) - 1)
		if bi >= ai {
			bi++
		}
		a, b := players[ai], players[bi]
		aWins := rng.Float64() < 1/(1+math.Pow(10, float64(strength[b]-strength[a])/400.0))
		if aWins {
			system.RecordGame(a, b)
		} else {
			system.RecordGame(b, a)
		}
	}
	order := []string{}
	for _, entry := range system.Leaderboard() {
		order = append(order, entry.Player)
	}
	asSet := func(names []string) map[string]bool {
		set := map[string]bool{}
		for _, n := range names {
			set[n] = true
		}
		return set
	}
	top := asSet(order[:3])
	bottom := asSet(order[len(order)-3:])
	topOk := len(top) == 3 && top["p11"] && top["p10"] && top["p9"]
	bottomOk := len(bottom) == 3 && bottom["p0"] && bottom["p1"] && bottom["p2"]
	check(9, topOk && bottomOk,
		fmt.Sprintf("20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and "+
			"the three weakest last | Top: %v", order[:3]))

	_, err1 := NewDefaultEloRatingSystem().RecordGame("a", "a")
	_, err2 := NewDefaultEloRatingSystem().RecordDraw("a", "a")
	_, err3 := NewEloRatingSystem(1000, 0, 400)
	_, err4 := NewEloRatingSystem(1000, 32, -1)
	allRejected := err1 != nil && err2 != nil && err3 != nil && err4 != nil
	check(10, allRejected, "playing oneself and non-positive K or scale return an error")

	system = NewDefaultEloRatingSystem()
	system.RecordGame("a", "b")
	system.RecordGame("a", "c")
	check(11, system.GamesPlayed("a") == 2 && system.GamesPlayed("b") == 1 && system.GamesPlayed("zed") == 0,
		"games played are counted per player")

	// Extra (Java): the leaderboard breaks rating ties by name.
	system = NewDefaultEloRatingSystem()
	system.SetRating("b", 1000)
	system.SetRating("a", 1000)
	system.SetRating("c", 1100)
	board := system.Leaderboard()
	check(12, board[0].Player == "c" && board[1].Player == "a" && board[2].Player == "b",
		"leaderboard orders by rating, ties by name")

	if failures > 0 {
		os.Exit(1)
	}
}
