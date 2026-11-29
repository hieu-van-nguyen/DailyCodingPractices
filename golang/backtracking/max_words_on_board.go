//go:build ignore

// This problem was asked by Google.
//
// You are given an N by N matrix of random letters and a dictionary of words.
// Find the maximum number of words that can be packed on the board from the
// given dictionary.
//
// A word is considered to be able to be packed on the board if:
//
// - It can be found in the dictionary
// - It can be constructed from untaken letters by other words found so far on
//   the board
// - The letters are adjacent to each other (vertically and horizontally, not
//   diagonally).
// - Each tile can be visited only once by any word.
//
// For example, given the following dictionary:
//
// { 'eat', 'rain', 'in', 'rat' }
//
// and matrix:
//
// [['e', 'a', 'n'],
//  ['t', 't', 'i'],
//  ['a', 'r', 'a']]
//
// Your function should return 3, since we can make the words 'eat', 'in', and
// 'rat' without them touching each other. We could have alternatively made
// 'eat' and 'rain', but that would be incorrect since that's only 2 words.

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"slices"
	"strings"
)

var directions = [4][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}

// placements returns every distinct set of cells (as a big.Int bitmask, so any
// board size works) on which word can be traced by a path of adjacent tiles,
// each used once. The result is sorted by mask value.
func placements(board [][]rune, word []rune) []*big.Int {
	n := len(board)
	found := map[string]*big.Int{}
	for r := 0; r < n; r++ {
		for c := 0; c < n; c++ {
			extend(board, word, found, r, c, 0, new(big.Int))
		}
	}
	masks := make([]*big.Int, 0, len(found))
	for _, mask := range found {
		masks = append(masks, mask)
	}
	slices.SortFunc(masks, func(a, b *big.Int) int { return a.Cmp(b) })
	return masks
}

func extend(board [][]rune, word []rune, found map[string]*big.Int, r, c, index int, maskIn *big.Int) {
	if board[r][c] != word[index] {
		return
	}
	n := len(board)
	mask := new(big.Int).SetBit(maskIn, r*n+c, 1)
	if index == len(word)-1 {
		found[mask.String()] = mask
		return
	}
	for _, d := range directions {
		nr := r + d[0]
		nc := c + d[1]
		if nr >= 0 && nr < n && nc >= 0 && nc < n && mask.Bit(nr*n+nc) == 0 {
			extend(board, word, found, nr, nc, index+1, mask)
		}
	}
}

type packState struct {
	index int
	taken string
}

// uniqueSortedWords drops empty words and duplicates and sorts the rest.
func uniqueSortedWords(dictionary []string) []string {
	words := []string{}
	for _, word := range dictionary {
		if word != "" {
			words = append(words, word)
		}
	}
	slices.Sort(words)
	return slices.Compact(words)
}

var errNotSquare = errors.New("the board must be square")

// MaxWordsPacked works in two steps. First find, for every dictionary word,
// every distinct group of tiles it can occupy (a path of horizontally/
// vertically adjacent tiles, no tile twice), recorded as a bitmask over the
// n*n tiles. Second, pick the largest set of words with pairwise DISJOINT
// tiles: a set-packing search over the words, branching for each word on "skip
// it" or "place it on any placement that avoids the tiles already taken",
// memoised on (word index, taken tiles). Each dictionary word is used at most
// once (the prompt counts distinct words from the dictionary).
//
// board is a square grid of single characters (a non-square board returns an
// error); the dictionary is any collection of words. Empty words are ignored.
// Letters match exactly (case-sensitive).
//
// The packing is NP-hard in general, so the worst case is exponential; it is
// fast for the board sizes this puzzle is posed on.
//
// Time Complexity: exponential in the number of words in the worst case
// Space Complexity: O(states memoised)
func MaxWordsPacked(board [][]rune, dictionary []string) (int, error) {
	n := len(board)
	for _, row := range board {
		if len(row) != n {
			return 0, errNotSquare
		}
	}
	wordsWithOptions := [][]*big.Int{}
	for _, word := range uniqueSortedWords(dictionary) {
		options := placements(board, []rune(word))
		if len(options) > 0 {
			wordsWithOptions = append(wordsWithOptions, options)
		}
	}
	return bestPacking(wordsWithOptions, map[packState]int{}, 0, new(big.Int)), nil
}

func bestPacking(wordsWithOptions [][]*big.Int, memo map[packState]int, index int, taken *big.Int) int {
	if index == len(wordsWithOptions) {
		return 0
	}
	key := packState{index, taken.String()}
	if cached, ok := memo[key]; ok {
		return cached
	}
	result := bestPacking(wordsWithOptions, memo, index+1, taken)
	for _, mask := range wordsWithOptions[index] {
		if new(big.Int).And(mask, taken).Sign() == 0 {
			result = max(result, 1+bestPacking(wordsWithOptions, memo, index+1, new(big.Int).Or(taken, mask)))
		}
	}
	memo[key] = result
	return result
}

// MaxWordsByBoardSearch is an independent oracle that works on the board
// itself rather than on precomputed placements: for each word in turn, either
// skip it or trace it on the CURRENT set of free tiles (marking tiles taken,
// backing out on failure) and continue with the remaining words.
func MaxWordsByBoardSearch(board [][]rune, dictionary []string) int {
	n := len(board)
	words := [][]rune{}
	for _, word := range uniqueSortedWords(dictionary) {
		words = append(words, []rune(word))
	}
	taken := make([][]bool, n)
	for i := range taken {
		taken[i] = make([]bool, n)
	}
	search := &boardSearch{board: board, n: n, words: words, taken: taken}
	search.run(0, 0)
	return search.best
}

type boardSearch struct {
	board [][]rune
	n     int
	words [][]rune
	taken [][]bool
	best  int
}

func (s *boardSearch) run(i, count int) {
	s.best = max(s.best, count)
	if i == len(s.words) {
		return
	}
	s.run(i+1, count)
	for r := 0; r < s.n; r++ {
		for c := 0; c < s.n; c++ {
			s.placeWord(s.words[i], 0, r, c, func() { s.run(i+1, count+1) })
		}
	}
}

func (s *boardSearch) placeWord(word []rune, index, r, c int, continuation func()) {
	if s.board[r][c] != word[index] || s.taken[r][c] {
		return
	}
	s.taken[r][c] = true
	if index == len(word)-1 {
		continuation()
	} else {
		for _, d := range directions {
			nr := r + d[0]
			nc := c + d[1]
			if nr >= 0 && nr < s.n && nc >= 0 && nc < s.n {
				s.placeWord(word, index+1, nr, nc, continuation)
			}
		}
	}
	s.taken[r][c] = false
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

// packed ignores the error: only the non-square test inspects it.
func packed(board [][]rune, dictionary ...string) int {
	result, _ := MaxWordsPacked(board, dictionary)
	return result
}

func main() {
	board := [][]rune{{'e', 'a', 'n'}, {'t', 't', 'i'}, {'a', 'r', 'a'}}
	result := packed(board, "eat", "rain", "in", "rat")
	check(1, result == 3, fmt.Sprintf("prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: %d", result))

	check(2, packed(board, "eat", "rain") == 2, "eat and rain do fit together (2 words), so the answer is 2 here")
	check(3, packed(board, "rain") == 1 && packed(board, "xyz") == 0 && packed(board) == 0,
		"one word, an absent word, an empty dictionary")
	single := [][]rune{{'a'}}
	check(4, packed(single, "a") == 1 && packed(single, "a", "aa") == 1, "a 1 x 1 board")
	allA := [][]rune{{'a', 'a'}, {'a', 'a'}}
	check(5, packed(allA, "a", "aa", "aaa", "aaaa") == 2,
		"a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need "+
			"1 + 2 + 3 = 6 tiles")

	_, err := MaxWordsPacked([][]rune{{'a', 'b'}}, []string{"a"})
	check(6, err != nil, "a non-square board returns an error")

	rng := rand.New(rand.NewSource(148))
	bad := []string{}
	for round := 0; round < 150; round++ {
		n := 1 + rng.Intn(3)
		alphabet := 1 + rng.Intn(3)
		grid := make([][]rune, n)
		for r := range grid {
			grid[r] = make([]rune, n)
			for c := range grid[r] {
				grid[r][c] = rune('a' + rng.Intn(alphabet))
			}
		}
		words := map[string]struct{}{}
		wordCount := rng.Intn(6)
		for w := 0; w < wordCount; w++ {
			var sb strings.Builder
			length := 1 + rng.Intn(4)
			for i := 0; i < length; i++ {
				sb.WriteRune(rune('a' + rng.Intn(alphabet)))
			}
			words[sb.String()] = struct{}{}
		}
		wordList := make([]string, 0, len(words))
		for word := range words {
			wordList = append(wordList, word)
		}
		slices.Sort(wordList)
		if packed(grid, wordList...) != MaxWordsByBoardSearch(grid, wordList) {
			bad = append(bad, fmt.Sprintf("%c %v", grid, wordList))
		}
	}
	check(7, len(bad) == 0, fmt.Sprintf("150 seeded random boards (up to 3 x 3) match the independent board-search oracle | Bad: %v",
		bad[:min(1, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
