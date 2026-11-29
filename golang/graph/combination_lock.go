//go:build ignore

// This problem was asked by Citrix.
//
// You are given a circular lock with three wheels, each of which display the
// numbers 0 through 9 in order. Each of these wheels rotate clockwise and
// counterclockwise.
//
// In addition, the lock has a certain number of "dead ends", meaning that if
// you turn the wheels to one of these combinations, the lock becomes stuck in
// that state and cannot be opened.
//
// Let us consider a "move" to be a rotation of a single wheel by one digit,
// in either direction. Given a lock initially set to 000, a target
// combination, and a list of dead ends, write a function that returns the
// minimum number of moves required to reach the target state, or None if this
// is impossible.
//
// (In Go, "None" is represented by ok=false returned from MinMoves.)

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"strings"
)

func checkCode(code string) error {
	runes := []rune(code)
	ok := len(runes) == 3
	for i := 0; ok && i < 3; i++ {
		ok = runes[i] >= '0' && runes[i] <= '9'
	}
	if !ok {
		return fmt.Errorf("a combination is three digits like '027', got %s", code)
	}
	return nil
}

// Neighbours returns the six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func Neighbours(code string) []string {
	result := make([]string, 0, 6)
	for wheel := 0; wheel < 3; wheel++ {
		digit := int(code[wheel] - '0')
		for _, step := range []int{1, -1} {
			result = append(result, code[:wheel]+string(rune('0'+(digit+step+10)%10))+code[wheel+1:])
		}
	}
	return result
}

// MinMoves does a breadth-first search over the 1000 possible combinations: each combination is a node, the six
// one-wheel turns are its edges, dead ends are removed from the graph, and the first time the target is reached
// is the shortest route (every move costs 1).
//
// Combinations are strings of three digits, such as "019" (anything else returns an error). If the starting
// combination 000 is itself a dead end the lock is stuck immediately, and if the target is a dead end it can
// never be reached: both give ok=false. A target of "000" (that is not a dead end) takes 0 moves. Returns
// ok=false whenever dead ends wall the target off. (A Go slice cannot be a null reference, so the "null
// deadEnds" error case of the Java version does not exist.)
//
// Time Complexity: O(1000 * 6), bounded by the size of the lock
// Space Complexity: O(1000)
func MinMoves(target string, deadEnds []string) (moves int, ok bool, err error) {
	if err := checkCode(target); err != nil {
		return 0, false, err
	}
	dead := map[string]bool{}
	for _, code := range deadEnds {
		if err := checkCode(code); err != nil {
			return 0, false, err
		}
		dead[code] = true
	}
	start := "000"
	if dead[start] || dead[target] {
		return 0, false, nil
	}

	distance := map[string]int{start: 0}
	queue := []string{start}
	for head := 0; head < len(queue); head++ {
		current := queue[head]
		if current == target {
			return distance[current], true, nil
		}
		for _, next := range Neighbours(current) {
			if _, seen := distance[next]; !dead[next] && !seen {
				distance[next] = distance[current] + 1
				queue = append(queue, next)
			}
		}
	}
	return 0, false, nil
}

// MinMovesNoDeadEnds is MinMoves with no dead ends.
func MinMovesNoDeadEnds(target string) (moves int, ok bool, err error) {
	return MinMoves(target, nil)
}

// MinMovesByRelaxation is an independent oracle: no queue. Start with every distance unknown except 000 = 0 and
// keep improving distances along allowed edges until nothing changes (Bellman-Ford style).
func MinMovesByRelaxation(target string, deadEnds []string) (moves int, ok bool) {
	dead := map[string]bool{}
	for _, code := range deadEnds {
		dead[code] = true
	}
	if dead["000"] || dead[target] {
		return 0, false
	}
	infinity := math.MaxInt
	var codes []string
	distance := map[string]int{}
	for i := 0; i < 1000; i++ {
		code := fmt.Sprintf("%03d", i)
		if !dead[code] {
			codes = append(codes, code)
			distance[code] = infinity
		}
	}
	distance["000"] = 0
	changed := true
	for changed {
		changed = false
		for _, code := range codes {
			here := distance[code]
			if here == infinity {
				continue
			}
			for _, next := range Neighbours(code) {
				if known, present := distance[next]; present && here+1 < known {
					distance[next] = here + 1
					changed = true
				}
			}
		}
	}
	result := distance[target]
	if result == infinity {
		return 0, false
	}
	return result, true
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

type testCase struct {
	target   string
	dead     []string
	expected int // -1 means None
}

func listString(items []string) string {
	return "[" + strings.Join(items, ", ") + "]"
}

func optString(moves int, ok bool) string {
	if !ok {
		return "None"
	}
	return fmt.Sprint(moves)
}

func main() {
	cases := []testCase{
		{"000", []string{}, 0},
		{"001", []string{}, 1},
		{"009", []string{}, 1}, // the wheels wrap around: 0 -> 9 is one move
		{"202", []string{}, 4},
		{"555", []string{}, 15},
		{"019", []string{}, 2},       // 0 + 1 + 1: the 9 is one turn back from 0
		{"002", []string{"001"}, 4},  // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
		{"001", []string{"001"}, -1}, // the target itself is a dead end
		{"123", []string{"000"}, -1}, // stuck from the start
		{"001", []string{"010", "100", "900", "090", "009", "001"}, -1}, // walled off
	}
	number := 0
	for _, c := range cases {
		number++
		moves, ok, err := MinMoves(c.target, c.dead)
		oracleMoves, oracleOk := MinMovesByRelaxation(c.target, c.dead)
		want := c.expected >= 0
		matches := err == nil && ok == want && (!want || moves == c.expected)
		oracleMatches := oracleOk == want && (!want || oracleMoves == c.expected)
		check(number, matches && oracleMatches,
			fmt.Sprintf("target=%s, dead ends=%s | Expected: %s, Got: %s, relaxation: %s", c.target, listString(c.dead),
				optString(c.expected, want), optString(moves, ok), optString(oracleMoves, oracleOk)))
	}

	number++
	walled := Neighbours("555")
	_, walledOk, walledErr := MinMoves("555", walled)
	check(number, !walledOk && walledErr == nil,
		"all six neighbours of the target are dead: it is walled off | Expected: None")

	number++
	var bad []string
	for i := 0; i < 1000; i++ {
		t := fmt.Sprintf("%03d", i)
		expectedMoves := 0
		for k := 0; k < 3; k++ {
			d := int(t[k] - '0')
			expectedMoves += min(d, 10-d)
		}
		got, ok, err := MinMovesNoDeadEnds(t)
		if err != nil || !ok || got != expectedMoves {
			bad = append(bad, t)
		}
	}
	check(number, len(bad) == 0, "without dead ends every target takes the sum of the wheel distances (each at most 5)"+
		" | Bad: "+listString(bad[:min(3, len(bad))]))

	number++
	var accepted []string
	// Go strings cannot be null, so the Java null target / null dead end entries become empty strings (also malformed).
	malformed := []struct {
		target string
		dead   []string
	}{
		{"12", nil}, {"abc", nil}, {"1234", nil}, {"001", []string{"12"}},
		{"", nil}, {"001", []string{""}}, {"00\u0663", nil},
	}
	for _, m := range malformed {
		if _, _, err := MinMoves(m.target, m.dead); err == nil {
			accepted = append(accepted, m.target)
		}
	}
	check(number, len(accepted) == 0, "malformed combinations (wrong length, non-digits, empty, non-ASCII digit)"+
		" return an error | Accepted: "+listString(accepted))

	number++
	rng := rand.New(rand.NewSource(126))
	var badRandom []string
	unreachable := 0
	reachable := 0
	for round := 0; round < 40; round++ {
		var dead []string
		count := rng.Intn(301)
		for i := 0; i < count; i++ {
			dead = append(dead, fmt.Sprintf("%03d", rng.Intn(1000)))
		}
		target := fmt.Sprintf("%03d", rng.Intn(1000))
		moves, ok, err := MinMoves(target, dead)
		if ok {
			reachable++
		} else {
			unreachable++
		}
		oracleMoves, oracleOk := MinMovesByRelaxation(target, dead)
		if err != nil || ok != oracleOk || moves != oracleMoves {
			badRandom = append(badRandom, target)
		}
	}
	ok := len(badRandom) == 0 && reachable > 5 && unreachable > 2
	check(number, ok, fmt.Sprintf("40 seeded random locks with up to 300 dead ends match the relaxation oracle (%d reachable, %d impossible) | Bad: %s",
		reachable, unreachable, listString(badRandom)))

	if failures > 0 {
		os.Exit(1)
	}
}
