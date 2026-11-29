//go:build ignore

/*
 * This problem was asked by Facebook.
 *
 * Given a start word, an end word, and a dictionary of valid words, find
 * the shortest transformation sequence from start to end such that only
 * one letter is changed at each step of the sequence, and each transformed
 * word exists in the dictionary. If there is no possible transformation,
 * return nil. Each word in the dictionary have the same length as start
 * and end and is lowercase.
 *
 * For example, given start = "dog", end = "cat", and dictionary =
 * {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
 *
 * Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
 * "dar"}, return nil as there is no possible transformation from dog to
 * cat
 */

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// WordLadder runs a breadth-first search over words, where two words are neighbours if they differ in exactly
// one letter and the neighbour is in the dictionary. BFS reaches end along a shortest sequence, and parent links
// let us rebuild it. The start word need not be in the dictionary; every later word (including end) must be.
//
// Several shortest sequences can exist; one of them is returned. start equals end returns [start].
// Returns nil if no sequence exists.
//
// Time Complexity: O(n * L * 26), where n is the number of words and L the word length
// Space Complexity: O(n)
func WordLadder(start, end string, dictionary []string) []string {
	words := make(map[string]struct{}, len(dictionary))
	for _, w := range dictionary {
		words[w] = struct{}{}
	}
	if start == end {
		return []string{start}
	}
	if _, ok := words[end]; !ok {
		return nil
	}

	parent := map[string]string{}
	seen := map[string]bool{start: true} // parent.put(start, null): start has no parent
	queue := []string{start}
	for head := 0; head < len(queue); head++ {
		word := queue[head]
		letters := []byte(word)
		for i := range letters {
			original := letters[i]
			for letter := byte('a'); letter <= 'z'; letter++ {
				if letter == original {
					continue
				}
				letters[i] = letter
				candidate := string(letters)
				if _, inDict := words[candidate]; inDict && !seen[candidate] {
					seen[candidate] = true
					parent[candidate] = word
					if candidate == end {
						path := []string{}
						for step := candidate; ; {
							path = append(path, step)
							p, hasParent := parent[step]
							if !hasParent {
								break
							}
							step = p
						}
						slices.Reverse(path)
						return path
					}
					queue = append(queue, candidate)
				}
			}
			letters[i] = original
		}
	}
	return nil
}

func isValidLadder(path []string, start, end string, dictionary []string) bool {
	if path[0] != start || path[len(path)-1] != end {
		return false
	}
	for i := 1; i < len(path); i++ {
		if !slices.Contains(dictionary, path[i]) {
			return false
		}
	}
	for i := 0; i+1 < len(path); i++ {
		x := path[i]
		y := path[i+1]
		if len(x) != len(y) {
			return false
		}
		differences := 0
		for j := 0; j < len(x); j++ {
			if x[j] != y[j] {
				differences++
			}
		}
		if differences != 1 {
			return false
		}
	}
	return true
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

// show formats a nullable word list the way Java prints it.
func show(path []string) string {
	if path == nil {
		return "null"
	}
	return "[" + strings.Join(path, ", ") + "]"
}

func main() {
	result := WordLadder("dog", "cat", []string{"dot", "dop", "dat", "cat"})
	check(1, slices.Equal(result, []string{"dog", "dot", "dat", "cat"}),
		"prompt example | Expected: [dog, dot, dat, cat], Got: "+show(result))

	result = WordLadder("dog", "cat", []string{"dot", "tod", "dat", "dar"})
	check(2, result == nil, "no transformation exists | Expected: null, Got: "+show(result))

	dictionary := []string{"hot", "dot", "dog", "lot", "log", "cog"}
	result = WordLadder("hit", "cog", dictionary)
	ok := result != nil && len(result) == 5 && isValidLadder(result, "hit", "cog", dictionary)
	check(3, ok, "several shortest ladders exist: any valid 5-word one | Got: "+show(result))

	result = WordLadder("hit", "cog", []string{"hot", "dot", "dog", "lot", "log"})
	check(4, result == nil, "end word missing from the dictionary | Expected: null, Got: "+show(result))

	result = WordLadder("same", "same", []string{})
	check(5, slices.Equal(result, []string{"same"}), "start equals end | Expected: [same], Got: "+show(result))

	result = WordLadder("cat", "cot", []string{"cot"})
	check(6, slices.Equal(result, []string{"cat", "cot"}), "one step | Expected: [cat, cot], Got: "+show(result))

	// BFS must return the SHORTEST sequence even when a longer one exists.
	dictionary = []string{"bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit"}
	result = WordLadder("bat", "cat", dictionary)
	check(7, slices.Equal(result, []string{"bat", "cat"}),
		"shortest wins over a longer path | Expected: [bat, cat], Got: "+show(result))

	result = WordLadder("abc", "abd", nil)
	check(8, result == nil, "empty dictionary | Expected: null, Got: "+show(result))

	if failures > 0 {
		os.Exit(1)
	}
}
