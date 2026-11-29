//go:build ignore

// This problem was asked by LinkedIn.
//
// You are given a binary tree in a peculiar string representation. Each node is
// written in the form (lr), where l corresponds to the left child and r
// corresponds to the right child.
//
// If either l or r is null, it will be represented as a zero. Otherwise, it will
// be represented by a new (lr) pair.
//
// Here are a few examples:
//
// A root node with no children: (00)
// A root node with two children: ((00)(00))
// An unbalanced tree with three consecutive left children: ((((00)0)0)0)
// Given this representation, determine the depth of the tree.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// TreeDepth returns the depth of the tree, i.e. the number of nodes on the longest root-to-leaf path, which in
// this notation is the deepest nesting of parentheses: "(00)" is 1, "((00)(00))" is 2 and "((((00)0)0)0)" is 4.
// The lone string "0" is an empty tree with depth 0.
//
// One left-to-right pass with an explicit stack (no recursion, so a tree 100000 levels deep is fine). The
// stack holds, for every node still open, how many of its two children have been completed:
//   - '(' opens a node (its parent must not already have two children);
//   - '0' completes a null child of the open node;
//   - ')' closes the node, which must have exactly two children, and completes it as a child of its parent.
//
// The deepest the stack ever gets is the depth. Anything else (empty text, wrong characters, a node with
// fewer or more than two children, unbalanced brackets, text after the root) returns an error.
//
// Time Complexity: O(n)
// Space Complexity: O(depth)
func TreeDepth(text string) (int, error) {
	if text == "" {
		return 0, errors.New("expected a non-empty string")
	}
	if text == "0" {
		return 0, nil
	}
	var openNodes []int // children completed so far, per open node
	depth := 0
	rootClosed := false
	for position := 0; position < len(text); position++ {
		ch := text[position]
		if rootClosed {
			return 0, fmt.Errorf("unexpected text after the root at position %d", position)
		}
		switch ch {
		case '(':
			if n := len(openNodes); n > 0 && openNodes[n-1] >= 2 {
				return 0, fmt.Errorf("a node has more than two children at position %d", position)
			}
			openNodes = append(openNodes, 0)
			depth = max(depth, len(openNodes))
		case '0':
			n := len(openNodes)
			if n == 0 || openNodes[n-1] >= 2 {
				return 0, fmt.Errorf("misplaced null child at position %d", position)
			}
			openNodes[n-1]++
		case ')':
			n := len(openNodes)
			if n == 0 || openNodes[n-1] != 2 {
				return 0, fmt.Errorf("a node must have exactly two children at position %d", position)
			}
			openNodes = openNodes[:n-1]
			if n-1 > 0 {
				openNodes[n-2]++
			} else {
				rootClosed = true
			}
		default:
			return 0, fmt.Errorf("unexpected character '%c' at position %d", ch, position)
		}
	}
	if !rootClosed {
		return 0, errors.New("unbalanced parentheses")
	}
	return depth, nil
}

// TreeDepthRecursive is an independent oracle: a recursive-descent parser that returns the depth of the
// subtree it reads.
func TreeDepthRecursive(text string) (int, error) {
	position := 0
	depth, err := parseChild(text, &position)
	if err != nil {
		return 0, err
	}
	if position != len(text) {
		return 0, errors.New("trailing text")
	}
	return depth, nil
}

func parseChild(text string, position *int) (int, error) {
	if *position >= len(text) {
		return 0, errors.New("unexpected end")
	}
	if text[*position] == '0' {
		*position++
		return 0, nil
	}
	if text[*position] != '(' {
		return 0, errors.New("unexpected character")
	}
	*position++
	left, err := parseChild(text, position)
	if err != nil {
		return 0, err
	}
	right, err := parseChild(text, position)
	if err != nil {
		return 0, err
	}
	if *position >= len(text) || text[*position] != ')' {
		return 0, errors.New("expected )")
	}
	*position++
	return 1 + max(left, right), nil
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

// tNode is the tree used by the random tests: nil is an empty subtree.
type tNode struct {
	left  *tNode
	right *tNode
}

func randomTree(rng *rand.Rand, budget int) *tNode {
	if budget == 0 || rng.Float64() < 0.25 {
		return nil
	}
	if rng.Float64() < 0.85 {
		left := randomTree(rng, budget-1)
		right := randomTree(rng, budget-1)
		return &tNode{left, right}
	}
	return &tNode{nil, nil}
}

func write(node *tNode) string {
	if node == nil {
		return "0"
	}
	return "(" + write(node.left) + write(node.right) + ")"
}

func trueDepth(node *tNode) int {
	if node == nil {
		return 0
	}
	return 1 + max(trueDepth(node.left), trueDepth(node.right))
}

func depthOrError(text string, recursive bool) int {
	var depth int
	var err error
	if recursive {
		depth, err = TreeDepthRecursive(text)
	} else {
		depth, err = TreeDepth(text)
	}
	if err != nil {
		return -1
	}
	return depth
}

func mustDepth(text string) int {
	depth, err := TreeDepth(text)
	if err != nil {
		panic(err)
	}
	return depth
}

func mustDepthRecursive(text string) int {
	depth, err := TreeDepthRecursive(text)
	if err != nil {
		panic(err)
	}
	return depth
}

func main() {
	texts := []string{"(00)", "((00)(00))", "((((00)0)0)0)", "0", "(0(00))", "((00)0)", "(((00)0)(0(00)))",
		"((0(00))((00)0))"}
	expecteds := []int{1, 2, 4, 0, 2, 2, 3, 3}
	number := 0
	for i := range texts {
		number++
		result := mustDepth(texts[i])
		check(number, result == expecteds[i] && expecteds[i] == mustDepthRecursive(texts[i]),
			fmt.Sprintf("%s | Expected: %d, Got: %d", texts[i], expecteds[i], result))
	}

	malformed := []string{"", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)", "00", "(0 0)",
		"(a0)", "(0(00)0)", "((00)(00)(00))", ")(", "(()0)", "(00)0", "()"}
	number++
	var accepted []string
	for _, text := range malformed {
		if _, err := TreeDepth(text); err == nil {
			accepted = append(accepted, text)
		}
	}
	check(number, len(accepted) == 0, fmt.Sprintf("%d malformed strings all return an error | Accepted: %v",
		len(malformed), accepted))

	// Java passes null here; a Go string cannot be nil, so the nearest case is the empty string.
	number++
	_, err := TreeDepth("")
	check(number, err != nil, "empty input (Go's nearest case to null) returns an error")

	number++
	rng := rand.New(rand.NewSource(161))
	var bad []string
	depthSet := map[int]struct{}{}
	for round := 0; round < 1500; round++ {
		tree := randomTree(rng, rng.Intn(8))
		text := write(tree)
		depthSet[trueDepth(tree)] = struct{}{}
		if mustDepth(text) != trueDepth(tree) || mustDepthRecursive(text) != trueDepth(tree) {
			bad = append(bad, text)
		}
	}
	depths := []int{}
	for depth := range depthSet {
		depths = append(depths, depth)
	}
	slices.Sort(depths)
	check(number, len(bad) == 0 && len(depths) >= 6,
		fmt.Sprintf("1500 seeded random trees: depth equals the structural depth (depths seen: %v) | Bad: %v",
			depths, bad[:min(2, len(bad))]))

	number++
	bad = nil
	for round := 0; round < 1500; round++ {
		text := write(randomTree(rng, 1+rng.Intn(6)))
		mutated := []byte(text)
		index := rng.Intn(len(mutated))
		mutated[index] = "()0"[rng.Intn(3)]
		corrupted := string(mutated)
		if depthOrError(corrupted, false) != depthOrError(corrupted, true) {
			bad = append(bad, corrupted)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("1500 randomly corrupted strings: the stack parser and the recursive parser agree "+
		"on validity and depth | Bad: %v", bad[:min(2, len(bad))]))

	number++
	n := 100000
	deep := strings.Repeat("(", n) + "00)" + strings.Repeat("0)", n-1)
	deepResult := mustDepth(deep)
	check(number, deepResult == n, fmt.Sprintf("a left-leaning tree %d levels deep (no recursion limit) | Got: %d", n, deepResult))

	if failures > 0 {
		os.Exit(1)
	}
}
