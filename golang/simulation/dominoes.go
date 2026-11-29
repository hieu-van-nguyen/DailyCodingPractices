//go:build ignore

// This problem was asked by Microsoft.
//
// You are given an string representing the initial conditions of some
// dominoes. Each element can take one of three values:
//
// L, meaning the domino has just been pushed to the left,
// R, meaning the domino has just been pushed to the right, or
// ., meaning the domino is standing still.
// Determine the orientation of each tile when the dominoes stop falling.
// Note that if a domino receives a force from the left and right side
// simultaneously, it will remain upright.
//
// For example, given the string .L.R....L, you should return LL.RRRLLL.
//
// Given the string ..R...L.L, you should return ..RR.LLLL

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// FinalDominoes uses the force-array method: two sweeps, no simulation of time steps.
//   - Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
//     blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
//     pushes it, if nothing blocks it in between.
//   - Right to left: the same with 'L' and a leftward (negative) force.
//
// Adding both: a positive total means the nearest push came from the left and is closer than any from the
// right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
// tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func FinalDominoes(dominoes string) string {
	n := len(dominoes)
	forces := make([]int, n)

	force := 0
	for i := 0; i < n; i++ {
		switch dominoes[i] {
		case 'R':
			force = n
		case 'L':
			force = 0
		default:
			force = max(force-1, 0)
		}
		forces[i] += force
	}

	force = 0
	for i := n - 1; i >= 0; i-- {
		switch dominoes[i] {
		case 'L':
			force = n
		case 'R':
			force = 0
		default:
			force = max(force-1, 0)
		}
		forces[i] -= force
	}

	sb := make([]byte, n)
	for i, f := range forces {
		switch {
		case f > 0:
			sb[i] = 'R'
		case f < 0:
			sb[i] = 'L'
		default:
			sb[i] = '.'
		}
	}
	return string(sb)
}

// FinalDominoesBySimulation is an independent oracle: advance time one step at a time until nothing changes.
func FinalDominoesBySimulation(dominoes string) string {
	current := dominoes
	for {
		next := []byte(current)
		for i := 0; i < len(current); i++ {
			if current[i] != '.' {
				continue
			}
			fromLeft := i > 0 && current[i-1] == 'R'
			fromRight := i+1 < len(current) && current[i+1] == 'L'
			if fromLeft != fromRight { // exactly one side pushes; both cancel out
				if fromLeft {
					next[i] = 'R'
				} else {
					next[i] = 'L'
				}
			}
		}
		nextString := string(next)
		if nextString == current {
			return current
		}
		current = nextString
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

func main() {
	testCases := [][2]string{
		{".L.R....L", "LL.RRRLLL"},
		{"..R...L.L", "..RR.LLLL"},
		{"", ""},
		{"...", "..."},
		{"R...", "RRRR"},
		{"...L", "LLLL"},
		{"R.L", "R.L"}, // equal force from both sides: stays upright
		{"R..L", "RRLL"},
		{"RL", "RL"},
		{"L.R", "L.R"},
		{"R.R.L", "RRR.L"},
		{".R.L.", ".R.L."},
		{"L...R", "L...R"},
		{"R.....L", "RRR.LLL"},
	}

	number := 0
	for _, tc := range testCases {
		number++
		result := FinalDominoes(tc[0])
		check(number, result == tc[1], fmt.Sprintf("'%s' | Expected: '%s', Got: '%s'", tc[0], tc[1], result))
	}

	number++
	rng := rand.New(rand.NewSource(96))
	choices := ".LR.."
	bad := []string{}
	upright := 0
	for round := 0; round < 2000; round++ {
		var sb strings.Builder
		length := rng.Intn(15)
		for i := 0; i < length; i++ {
			sb.WriteByte(choices[rng.Intn(len(choices))])
		}
		dominoes := sb.String()
		result := FinalDominoes(dominoes)
		if strings.Contains(result, ".") {
			upright++
		}
		if result != FinalDominoesBySimulation(dominoes) {
			bad = append(bad, dominoes)
		}
	}
	ok := len(bad) == 0 && upright > 100
	check(number, ok, fmt.Sprintf("2000 seeded random strings match the step-by-step simulation (%d keep a tile upright) | Bad: %v",
		upright, bad[:min(2, len(bad))]))

	number++
	big := "R" + strings.Repeat(".", 49999) + "L" + strings.Repeat(".", 50000) + "R" + strings.Repeat(".", 49999)
	result := FinalDominoes(big)
	ok = len(result) == len(big) && result[0] == 'R' && result[50000] == 'L' &&
		result[25000] == '.' && result[1:25000] == strings.Repeat("R", 24999) &&
		result[25001:50000] == strings.Repeat("L", 24999) &&
		result[50001:100001] == strings.Repeat(".", 50000) && strings.HasSuffix(result, strings.Repeat("R", 50000))
	check(number, ok, "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)")

	if failures > 0 {
		os.Exit(1)
	}
}
