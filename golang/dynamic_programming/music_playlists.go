//go:build ignore

// This problem was asked by Apple.
//
// You are going on a road trip, and would like to create a suitable music
// playlist.
//
// The trip will require N songs, though you only have M songs downloaded,
// where M < N. A valid playlist should select each song at least once, and
// guarantee a buffer of B songs between repeats.
//
// Given N, M, and B, determine the number of valid playlists.
package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"os"
)

// CountPlaylists counts ordered playlists of N slots over M distinct songs
// such that every song is used at least once and two plays of the same song
// always have at least B other songs between them (so equal songs are at
// least B + 1 positions apart).
//
// DP over the slots, tracking j, the number of DISTINCT songs used so far.
// Let ways[j] count playlists of the slots filled so far that have used
// exactly j distinct songs. The next slot is either
//   - a song not used yet: M - j choices (from a state with j used, to
//     j + 1 used); or
//   - a repeat: the song must not be among the last B played. Those last
//     B plays are B distinct songs whenever j > B (anything closer would
//     already have broken the buffer), so there are j - B eligible songs
//     (none if j <= B).
//
// After N slots the answer is ways[M]: all M songs used. The counts are
// exact *big.Int values (no modulus).
//
// If N < M, a playlist cannot use every song, so there are 0. Negative
// arguments return an error.
//
// Time Complexity: O(N * M)
// Space Complexity: O(M)
func CountPlaylists(n, m, b int) (*big.Int, error) {
	if n < 0 || m < 0 || b < 0 {
		return nil, errors.New("N, M and B must not be negative")
	}
	newZeros := func() []*big.Int {
		z := make([]*big.Int, m+1)
		for i := range z {
			z[i] = new(big.Int)
		}
		return z
	}
	ways := newZeros()
	ways[0].SetInt64(1)
	for slot := 0; slot < n; slot++ {
		next := newZeros()
		for used := 0; used <= m; used++ {
			if ways[used].Sign() == 0 {
				continue
			}
			if used < m {
				term := new(big.Int).Mul(ways[used], big.NewInt(int64(m-used)))
				next[used+1].Add(next[used+1], term)
			}
			if used > b {
				term := new(big.Int).Mul(ways[used], big.NewInt(int64(used-b)))
				next[used].Add(next[used], term)
			}
		}
		ways = next
	}
	return ways[m], nil
}

// countPlaylistsByEnumeration is an independent oracle: build every sequence
// of N songs out of M and test the two rules directly.
func countPlaylistsByEnumeration(n, m, b int) int64 {
	playlist := make([]int, n)
	return enumerate(playlist, 0, m, b)
}

func enumerate(playlist []int, position, m, b int) int64 {
	if position == len(playlist) {
		seen := make([]bool, m)
		distinct := 0
		for _, song := range playlist {
			if !seen[song] {
				seen[song] = true
				distinct++
			}
		}
		if distinct != m {
			return 0
		}
		lastSeen := make([]int, m)
		for i := range lastSeen {
			lastSeen[i] = -1
		}
		for p, song := range playlist {
			if lastSeen[song] >= 0 && p-lastSeen[song] <= b {
				return 0
			}
			lastSeen[song] = p
		}
		return 1
	}
	var count int64
	for song := 0; song < m; song++ {
		playlist[position] = song
		count += enumerate(playlist, position+1, m, b)
	}
	return count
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

// count returns CountPlaylists(n, m, b), panicking on error (tests only call it with valid input).
func count(n, m, b int) *big.Int {
	v, err := CountPlaylists(n, m, b)
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	testCases := [][4]int{
		{3, 3, 1, 6},  // no repeats possible: every ordering of the three songs
		{3, 2, 0, 6},  // with no buffer, any sequence that uses both songs
		{3, 2, 1, 2},  // a repeat needs one song between: ABA and BAB
		{2, 3, 1, 0},  // fewer slots than songs: cannot use them all
		{0, 0, 0, 1},  // nothing to play, nothing to choose
		{4, 2, 1, 2},  // ABAB, BABA
		{4, 2, 2, 0},  // a buffer of 2 cannot be kept with only 2 songs
		{5, 3, 1, 42}, //
		{1, 1, 5, 1},  //
	}
	testNumber := 0
	for _, tc := range testCases {
		testNumber++
		result := count(tc[0], tc[1], tc[2])
		oracle := countPlaylistsByEnumeration(tc[0], tc[1], tc[2])
		check(testNumber, result.Cmp(big.NewInt(int64(tc[3]))) == 0 && int64(tc[3]) == oracle,
			fmt.Sprintf("N=%d, M=%d, B=%d | Expected: %d, Got: %s, enumeration: %d",
				tc[0], tc[1], tc[2], tc[3], result, oracle))
	}

	testNumber++
	var bad []string
	for m := 0; m < 5; m++ {
		for n := 0; n < 8; n++ {
			for b := 0; b < 4; b++ {
				if math.Pow(float64(m), float64(n)) <= 20_000 &&
					count(n, m, b).Cmp(big.NewInt(countPlaylistsByEnumeration(n, m, b))) != 0 {
					bad = append(bad, fmt.Sprintf("(%d, %d, %d)", n, m, b))
				}
			}
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: %v",
			bad[:min(3, len(bad))]))

	testNumber++
	ok := true
	factorial := big.NewInt(1)
	for m := 0; m < 12; m++ {
		if m > 0 {
			factorial.Mul(factorial, big.NewInt(int64(m)))
		}
		for b := 0; b < 14; b++ {
			ok = ok && count(m, m, b).Cmp(factorial) == 0
		}
	}
	check(testNumber, ok, "with N = M (each song exactly once) the answer is M! whatever the buffer")

	testNumber++
	value := count(200, 100, 20)
	limit := new(big.Int).Exp(big.NewInt(10), big.NewInt(300), nil)
	check(testNumber, value.Cmp(limit) > 0 && count(200, 100, 20).Cmp(value) == 0,
		fmt.Sprintf("N = 200, M = 100, B = 20 is an exact %d-digit integer", len(value.String())))

	testNumber++
	invalid := [][3]int{{-1, 2, 1}, {3, -2, 1}, {3, 2, -1}}
	var accepted []string
	for _, a := range invalid {
		if _, err := CountPlaylists(a[0], a[1], a[2]); err == nil {
			accepted = append(accepted, fmt.Sprint(a))
		}
	}
	check(testNumber, len(accepted) == 0, fmt.Sprintf("negative arguments return an error | Accepted: %v", accepted))

	if failures > 0 {
		os.Exit(1)
	}
}
