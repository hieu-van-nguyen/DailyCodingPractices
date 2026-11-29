//go:build ignore

// This problem was asked by Facebook.
//
// Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
// as many words as possible that can be formed by a sequence of adjacent
// letters in the grid, using each cell at most once. Given a game board and
// a dictionary of valid words, implement a Boggle solver.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
)

var neighbours = [][2]int{{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}}

// errRaggedBoard is returned when the board rows have different lengths.
var errRaggedBoard = errors.New("all board rows must have the same length")

type trieNode struct {
	children map[rune]*trieNode
	word     string // meaningful only when isWord is true: a dictionary word ends here
	isWord   bool
}

func newTrieNode() *trieNode {
	return &trieNode{children: map[rune]*trieNode{}}
}

// SolveBoggleMinLength finds every dictionary word on the board that has at least minLength letters.
//
// Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
// fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
// exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
// Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
// reported once however many paths spell it.
//
// board is a slice of equal-length strings (any rectangular size; a ragged board returns an error). Words
// shorter than minLength are ignored (real Boggle uses 3; the default of 1 in SolveBoggle leaves the
// dictionary in charge). Empty words are never found. The result is a sorted slice.
//
// Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
// the trie in practice
// Space Complexity: O(total dictionary letters + L)
func SolveBoggleMinLength(board []string, dictionary []string, minLength int) ([]string, error) {
	return SolveBoggleGridMinLength(toGrid(board), dictionary, minLength)
}

// SolveBoggle is SolveBoggleMinLength with minLength 1.
func SolveBoggle(board []string, dictionary []string) ([]string, error) {
	return SolveBoggleMinLength(board, dictionary, 1)
}

// SolveBoggleGridMinLength is the same as SolveBoggleMinLength, for a board given as a grid of single letters.
func SolveBoggleGridMinLength(board [][]rune, dictionary []string, minLength int) ([]string, error) {
	root := newTrieNode()
	for _, word := range dictionary {
		letters := []rune(word)
		if len(letters) > 0 && len(letters) >= minLength {
			node := root
			for _, ch := range letters {
				child, ok := node.children[ch]
				if !ok {
					child = newTrieNode()
					node.children[ch] = child
				}
				node = child
			}
			node.word = word
			node.isWord = true
		}
	}

	rows := len(board)
	columns := 0
	if rows > 0 {
		columns = len(board[0])
	}
	for _, row := range board {
		if len(row) != columns {
			return nil, errRaggedBoard
		}
	}
	found := map[string]struct{}{}
	onPath := make([][]bool, rows)
	for r := range onPath {
		onPath[r] = make([]bool, columns)
	}
	for r := 0; r < rows; r++ {
		for c := 0; c < columns; c++ {
			search(board, onPath, found, r, c, root)
		}
	}
	result := make([]string, 0, len(found))
	for word := range found {
		result = append(result, word)
	}
	sort.Strings(result)
	return result, nil
}

// SolveBoggleGrid is SolveBoggleGridMinLength with minLength 1.
func SolveBoggleGrid(board [][]rune, dictionary []string) ([]string, error) {
	return SolveBoggleGridMinLength(board, dictionary, 1)
}

func search(board [][]rune, onPath [][]bool, found map[string]struct{}, r, c int, node *trieNode) {
	child, ok := node.children[board[r][c]]
	if !ok {
		return
	}
	if child.isWord {
		found[child.word] = struct{}{}
	}
	onPath[r][c] = true
	for _, d := range neighbours {
		nr := r + d[0]
		nc := c + d[1]
		if nr >= 0 && nr < len(board) && nc >= 0 && nc < len(board[0]) && !onPath[nr][nc] {
			search(board, onPath, found, nr, nc, child)
		}
	}
	onPath[r][c] = false
}

func toGrid(board []string) [][]rune {
	grid := make([][]rune, len(board))
	for i := range board {
		grid[i] = []rune(board[i])
	}
	return grid
}

// WordOnBoardGrid is an independent oracle: is this one word spelled by some path? (Plain DFS per word,
// no trie.)
func WordOnBoardGrid(board [][]rune, word string) bool {
	letters := []rune(word)
	if len(letters) == 0 {
		return false
	}
	columns := 0
	if len(board) > 0 {
		columns = len(board[0])
	}
	used := make([][]bool, len(board))
	for r := range used {
		used[r] = make([]bool, columns)
	}
	for r := range board {
		for c := range board[0] {
			if extend(board, letters, used, r, c, 0) {
				return true
			}
		}
	}
	return false
}

// WordOnBoard is WordOnBoardGrid for a board given as equal-length strings.
func WordOnBoard(board []string, word string) bool {
	return WordOnBoardGrid(toGrid(board), word)
}

func extend(board [][]rune, word []rune, used [][]bool, r, c, index int) bool {
	if board[r][c] != word[index] {
		return false
	}
	if index == len(word)-1 {
		return true
	}
	used[r][c] = true
	result := false
	for _, d := range neighbours {
		nr := r + d[0]
		nc := c + d[1]
		if nr >= 0 && nr < len(board) && nc >= 0 && nc < len(board[0]) && !used[nr][nc] &&
			extend(board, word, used, nr, nc, index+1) {
			result = true
			break
		}
	}
	used[r][c] = false
	return result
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

func randomWord(rng *rand.Rand, length int) string {
	letters := make([]byte, length)
	for i := range letters {
		letters[i] = "abc"[rng.Intn(3)]
	}
	return string(letters)
}

func main() {
	board := []string{"oaan",
		"etae",
		"ihkr",
		"iflv"}

	result, _ := SolveBoggle(board, []string{"oath", "pea", "eat", "rain"})
	check(1, slices.Equal(result, []string{"eat", "oath"}),
		fmt.Sprintf("4x4 board, two of four words are on it | Expected: [eat oath], Got: %v", result))

	result, _ = SolveBoggle(board, []string{"tat"})
	check(2, len(result) == 0, fmt.Sprintf("a cell cannot be reused (there is only one t) | Got: %v", result))

	result, _ = SolveBoggle(board, []string{"aaa", "aaaa"})
	check(3, slices.Equal(result, []string{"aaa"}),
		fmt.Sprintf("three mutually adjacent a's allow aaa but not aaaa | Got: %v", result))

	result, _ = SolveBoggle(board, []string{"oath", "oath", "oa"})
	check(4, slices.Equal(result, []string{"oa", "oath"}),
		fmt.Sprintf("duplicates reported once; a word and its prefix both count | Got: %v", result))

	result, _ = SolveBoggleMinLength(board, []string{"oa", "oath", "eat"}, 3)
	check(5, slices.Equal(result, []string{"eat", "oath"}), fmt.Sprintf("minLength=3 drops 'oa' | Got: %v", result))

	emptyBoard, _ := SolveBoggle([]string{}, []string{"a"})
	emptyDict, _ := SolveBoggle(board, []string{})
	check(6, len(emptyBoard) == 0 && len(emptyDict) == 0, "empty board or empty dictionary")

	twoByTwo := [][]rune{{'a', 'b'}, {'c', 'd'}}
	result, _ = SolveBoggleGrid(twoByTwo, []string{"abdc", "acdb", "ad", "ac", "bc", "abcd"})
	check(7, slices.Equal(result, []string{"abcd", "abdc", "ac", "acdb", "ad", "bc"}),
		fmt.Sprintf("2x2 board: every cell is adjacent to every other, diagonals included | Got: %v", result))

	rng := rand.New(rand.NewSource(46))
	var bad []string
	for round := 0; round < 200; round++ {
		rows := 1 + rng.Intn(4)
		columns := 1 + rng.Intn(4)
		grid := make([]string, rows)
		for r := range grid {
			grid[r] = randomWord(rng, columns)
		}
		var words []string // insertion-ordered set
		seen := map[string]struct{}{}
		for i := 0; i < 12; i++ {
			w := randomWord(rng, 1+rng.Intn(5))
			if _, ok := seen[w]; !ok {
				seen[w] = struct{}{}
				words = append(words, w)
			}
		}
		var expected []string
		for _, w := range words {
			if WordOnBoard(grid, w) {
				expected = append(expected, w)
			}
		}
		sort.Strings(expected)
		got, _ := SolveBoggle(grid, words)
		if !slices.Equal(got, expected) {
			bad = append(bad, fmt.Sprintf("%v %v", grid, words))
		}
	}
	badText := "[]"
	if len(bad) > 0 {
		badText = bad[0]
	}
	check(8, len(bad) == 0, "200 seeded random boards match a per-word DFS oracle | Bad: "+badText)

	if failures > 0 {
		os.Exit(1)
	}
}
