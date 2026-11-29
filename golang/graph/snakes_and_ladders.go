//go:build ignore

// This problem was asked by Flipkart.
//
// Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
// is get from square 1 to square 100. On each turn players will roll a
// six-sided die and move forward a number of spaces equal to the result. If
// they land on a square that represents a snake or ladder, they will be
// transported ahead or behind, respectively, to a new square.
//
// Find the smallest number of turns it takes to play snakes and ladders.
//
// For convenience, here are the squares representing snakes and ladders,
// and their outcomes:
//
// snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
// ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
//
// Notes on the prompt: "ahead or behind, respectively" is the wrong way
// round for its own tables (ladders go ahead, snakes go behind); the two
// tables are simply merged here. Two rules are not stated and are options:
//   - ladderAtStart: a player begins ON square 1, which has a ladder.
//     By default that ladder does not apply (a ladder is taken by landing on
//     its square after a roll), giving 7 turns. With ladderAtStart=true
//     the player is lifted to 38 before the first roll, giving 6.
//   - exactFinish: with true (default) a roll that would pass square 100 is
//     not allowed; with false it simply finishes the game. On this board
//     both rules give the same answer.
package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

var snakes = map[int]int{16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
var ladders = map[int]int{1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}

// Result is the minimum number of turns and one list of die values that
// achieves it. Reachable is false (Turns and Rolls unset) when the end is
// unreachable.
type Result struct {
	Turns     int
	Rolls     []int
	Reachable bool
}

// MinTurns solves the prompt board: ladder not applied at the start, exact finish.
func MinTurns() Result {
	return MinTurnsOn(snakes, ladders, 100, false, true)
}

// MinTurnsWith solves the prompt board with the given rule options.
func MinTurnsWith(ladderAtStart, exactFinish bool) Result {
	return MinTurnsOn(snakes, ladders, 100, ladderAtStart, exactFinish)
}

func merge(snakes, ladders map[int]int) map[int]int {
	jumps := make(map[int]int, len(snakes)+len(ladders))
	for k, v := range snakes {
		jumps[k] = v
	}
	for k, v := range ladders { // like Python's {**snakes, **ladders}: a ladder wins on a clash
		jumps[k] = v
	}
	return jumps
}

func jumpOf(jumps map[int]int, square int) int {
	if dest, ok := jumps[square]; ok {
		return dest
	}
	return square
}

// MinTurnsOn: breadth-first search over squares: every roll of 1..6 from a
// square is one edge, so the first time the final square is reached is by the
// fewest turns. A square hit by a roll is replaced by its snake or ladder
// destination (jumps are not chained: a destination is final, which cannot
// matter here because no destination is itself a jump).
//
// Returns the minimum number of turns and one list of die values that achieves
// it, or a Result with Reachable == false if the end is unreachable (for
// example, a snake guarding every approach).
//
// Time Complexity: O(size * 6)
// Space Complexity: O(size)
func MinTurnsOn(snakes, ladders map[int]int, size int, ladderAtStart, exactFinish bool) Result {
	jumps := merge(snakes, ladders)
	start := 1
	if ladderAtStart {
		start = jumpOf(jumps, 1)
	}

	type step struct{ prev, roll int }
	// cameFrom: square -> {previous square, roll}; the start has no entry value.
	cameFrom := map[int]*step{start: nil}
	queue := []int{start}
	for len(queue) > 0 {
		square := queue[0]
		queue = queue[1:]
		if square == size {
			var rolls []int
			current := square
			for cameFrom[current] != nil {
				s := cameFrom[current]
				current = s.prev
				rolls = append(rolls, s.roll)
			}
			slices.Reverse(rolls)
			return Result{Turns: len(rolls), Rolls: rolls, Reachable: true}
		}
		for roll := 1; roll <= 6; roll++ {
			target := square + roll
			if target > size {
				if exactFinish {
					continue
				}
				target = size
			}
			target = jumpOf(jumps, target)
			if _, seen := cameFrom[target]; !seen {
				cameFrom[target] = &step{square, roll}
				queue = append(queue, target)
			}
		}
	}
	return Result{}
}

// Replay is an independent check: play a list of rolls from the start on the
// prompt board and return the square reached.
func Replay(rolls []int) (int, error) {
	return ReplayOn(rolls, snakes, ladders, 100, false, true)
}

// ReplayOn plays a list of rolls on the given board; an overshoot with
// exactFinish is an error.
func ReplayOn(rolls []int, snakes, ladders map[int]int, size int, ladderAtStart, exactFinish bool) (int, error) {
	jumps := merge(snakes, ladders)
	square := 1
	if ladderAtStart {
		square = jumpOf(jumps, 1)
	}
	for _, roll := range rolls {
		target := square + roll
		if target > size {
			if exactFinish {
				return 0, errors.New("overshoot")
			}
			target = size
		}
		square = jumpOf(jumps, target)
	}
	return square, nil
}

// MinTurnsByRelaxation is an independent oracle: Bellman-Ford style. Keep a
// best-known turn count for every square and repeatedly relax all moves until
// nothing improves. Returns ok=false if the end is never reached.
func MinTurnsByRelaxation(snakes, ladders map[int]int, size int, ladderAtStart, exactFinish bool) (int, bool) {
	jumps := merge(snakes, ladders)
	start := 1
	if ladderAtStart {
		start = jumpOf(jumps, 1)
	}
	best := map[int]int{start: 0}
	changed := true
	for changed {
		changed = false
		type entry struct{ square, turns int }
		snapshot := make([]entry, 0, len(best))
		for square, turns := range best {
			snapshot = append(snapshot, entry{square, turns})
		}
		for _, e := range snapshot {
			for roll := 1; roll <= 6; roll++ {
				target := e.square + roll
				if target > size {
					if exactFinish {
						continue
					}
					target = size
				}
				target = jumpOf(jumps, target)
				if cur, ok := best[target]; !ok || cur > e.turns+1 {
					best[target] = e.turns + 1
					changed = true
				}
			}
		}
	}
	turns, ok := best[size]
	return turns, ok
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

// turnsText prints a Result's turns the way Java prints an Integer (null when unreachable).
func turnsText(r Result) string {
	if !r.Reachable {
		return "null"
	}
	return fmt.Sprint(r.Turns)
}

// turnsOrMinusOne maps an unreachable result to -1 so results can be compared.
func turnsOrMinusOne(r Result) int {
	if !r.Reachable {
		return -1
	}
	return r.Turns
}

func replayEnds(rolls []int, sn, la map[int]int, size int, ladderAtStart, exact bool) bool {
	end, err := ReplayOn(rolls, sn, la, size, ladderAtStart, exact)
	return err == nil && end == size
}

func main() {
	none := map[int]int{}

	base := MinTurns()
	check(1, base.Reachable && base.Turns == 7,
		"prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: "+turnsText(base))

	baseEnd, baseErr := Replay(base.Rolls)
	check(2, base.Reachable && base.Turns == len(base.Rolls) && baseErr == nil && baseEnd == 100,
		fmt.Sprintf("the returned rolls, replayed by independent code, finish on square 100 | Rolls: %v", base.Rolls))

	lifted := MinTurnsWith(true, true)
	check(3, lifted.Reachable && lifted.Turns == 6 && replayEnds(lifted.Rolls, snakes, ladders, 100, true, true),
		"with the ladder on square 1 applied at the start | Expected: 6, Got: "+turnsText(lifted))

	free := MinTurnsWith(false, false)
	check(4, free.Reachable && free.Turns == 7,
		"letting an overshoot finish the game does not change the answer | Got: "+turnsText(free))

	var oracle, solver []int
	for _, ladderAtStart := range []bool{false, true} {
		for _, exact := range []bool{true, false} {
			t, ok := MinTurnsByRelaxation(snakes, ladders, 100, ladderAtStart, exact)
			if !ok {
				t = -1
			}
			oracle = append(oracle, t)
			solver = append(solver, turnsOrMinusOne(MinTurnsWith(ladderAtStart, exact)))
		}
	}
	check(5, slices.Equal(oracle, solver) && slices.Equal(solver, []int{7, 7, 6, 6}),
		fmt.Sprintf("BFS equals the relaxation oracle under all four rule combinations | Got: %v vs %v", solver, oracle))

	empty := MinTurnsOn(none, none, 100, false, true)
	check(6, empty.Reachable && empty.Turns == 17 && replayEnds(empty.Rolls, none, none, 100, false, true),
		"empty board from square 1: ceil(99 / 6) = 17 turns | Got: "+turnsText(empty))

	// Every approach to square 10 is a snake back to 1: unreachable.
	blocked := map[int]int{}
	for s := 5; s <= 10; s++ {
		blocked[s] = 1
	}
	wall := MinTurnsOn(blocked, none, 10, false, true)
	check(7, !wall.Reachable && wall.Rolls == nil,
		"a wall of snakes makes the end unreachable | Got: "+turnsText(wall))

	tiny := MinTurnsOn(none, map[int]int{2: 10}, 10, false, true)
	check(8, tiny.Reachable && tiny.Turns == 1 && slices.Equal(tiny.Rolls, []int{1}),
		fmt.Sprintf("a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: %s, %v",
			turnsText(tiny), tiny.Rolls))

	rng := rand.New(rand.NewSource(48))
	bad := 0
	for round := 0; round < 200; round++ {
		size := 7 + rng.Intn(24)
		jumps := map[int]int{}
		count := rng.Intn(7)
		for k := 0; k < count; k++ {
			a := 2 + rng.Intn(size-2)
			b := 2 + rng.Intn(size-3)
			if b >= a {
				b++ // two distinct squares from 2..size-1, like Python's rng.sample
			}
			jumps[a] = b
		}
		startLift := rng.Intn(2) == 1
		exact := rng.Intn(2) == 1
		r := MinTurnsOn(jumps, none, size, startLift, exact)
		expected, expectedOK := MinTurnsByRelaxation(jumps, none, size, startLift, exact)
		valid := !r.Reachable || replayEnds(r.Rolls, jumps, none, size, startLift, exact)
		if r.Reachable != expectedOK || (r.Reachable && r.Turns != expected) || !valid {
			bad++
		}
	}
	check(9, bad == 0, fmt.Sprintf("200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
