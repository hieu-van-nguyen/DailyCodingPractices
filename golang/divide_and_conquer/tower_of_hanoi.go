//go:build ignore

// The Tower of Hanoi is a puzzle game with three rods and n disks, each a
// different size.
//
// All the disks start off on the first rod in a stack. They are ordered by
// size, with the largest disk on the bottom and the smallest one at the
// top.
//
// The goal of this puzzle is to move all the disks from the first rod to
// the last rod while following these rules:
//
// - You can only move one disk at a time.
// - A move consists of taking the uppermost disk from one of the stacks
//   and placing it on top of another stack.
// - You cannot place a larger disk on top of a smaller disk.
//
// Write a function that prints out all the steps necessary to complete the
// Tower of Hanoi. You should assume that the rods are numbered, with the
// first rod being 1, the second (auxiliary) rod being 2, and the last
// (goal) rod being 3.
//
// For example, with n = 3, we can do this in 7 moves:
//
// Move 1 to 3
// Move 1 to 2
// Move 3 to 2
// Move 1 to 3
// Move 2 to 1
// Move 2 to 3
// Move 1 to 3

package main

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"strings"
)

// Move is a single step: take the top disk of rod From and put it on rod To.
type Move [2]int

var errNegativeN = errors.New("n must be non-negative")

// HanoiMoves moves n disks from rod 1 to rod 3 using rod 2 as the auxiliary
// rod; each move is {fromRod, toRod}.
func HanoiMoves(n int) ([]Move, error) {
	return HanoiMovesWithRods(n, 1, 2, 3)
}

// HanoiMovesWithRods uses divide and conquer: to move n disks from source to
// target, first move the top n - 1 disks out of the way onto the auxiliary
// rod, move the largest disk straight to the target, then move the n - 1
// disks from the auxiliary rod onto the target. Each level makes two
// recursive calls, so the total is 2^n - 1 moves, which is the proven
// minimum.
//
// Returns the moves as {fromRod, toRod} pairs, or an error if n is negative.
// The move list holds 2^n - 1 entries, so n is limited by memory (n up to
// about 25 is comfortable).
//
// Time Complexity: O(2^n)
// Space Complexity: O(n) recursion depth (plus the output)
func HanoiMovesWithRods(n, source, auxiliary, target int) ([]Move, error) {
	if n < 0 {
		return nil, errNegativeN
	}
	moves := []Move{}
	collect(n, source, auxiliary, target, &moves)
	return moves, nil
}

func collect(n, source, auxiliary, target int, moves *[]Move) {
	if n == 0 {
		return
	}
	collect(n-1, source, target, auxiliary, moves)
	*moves = append(*moves, Move{source, target})
	collect(n-1, auxiliary, source, target, moves)
}

// PrintHanoi prints one line "Move X to Y" per step to standard output.
func PrintHanoi(n int) error {
	return printHanoiTo(os.Stdout, n)
}

// printHanoiTo is PrintHanoi with an injectable writer (so a test can capture
// the output instead of redirecting os.Stdout).
func printHanoiTo(w io.Writer, n int) error {
	moves, err := HanoiMoves(n)
	if err != nil {
		return err
	}
	for _, move := range moves {
		fmt.Fprintf(w, "Move %d to %d\n", move[0], move[1])
	}
	return nil
}

// IsValidSolution is an independent check: replay the moves on real stacks
// (rods 1..3, disks 1..n with the largest at the bottom) and verify every
// rule, ending with all disks on rod 3.
func IsValidSolution(n int, moves []Move) bool {
	var rods [4][]int // each slice holds a stack, top of the stack is the last element
	for disk := n; disk >= 1; disk-- {
		rods[1] = append(rods[1], disk)
	}
	for _, move := range moves {
		from, to := move[0], move[1]
		if len(rods[from]) == 0 {
			return false
		}
		disk := rods[from][len(rods[from])-1]
		if len(rods[to]) > 0 && rods[to][len(rods[to])-1] < disk {
			return false
		}
		rods[from] = rods[from][:len(rods[from])-1]
		rods[to] = append(rods[to], disk)
	}
	if len(rods[1]) != 0 || len(rods[2]) != 0 || len(rods[3]) != n {
		return false
	}
	expectedTop := 1
	for idx := len(rods[3]) - 1; idx >= 0; idx-- { // from the top of the stack downwards
		if rods[3][idx] != expectedTop {
			return false
		}
		expectedTop++
	}
	return true
}

func show(moves []Move) string {
	parts := make([]string, len(moves))
	for i, m := range moves {
		parts[i] = fmt.Sprintf("(%d, %d)", m[0], m[1])
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func sameMoves(actual []Move, expected []Move) bool {
	if len(actual) != len(expected) {
		return false
	}
	for i := range expected {
		if actual[i] != expected[i] {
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

func main() {
	expected3 := []Move{{1, 3}, {1, 2}, {3, 2}, {1, 3}, {2, 1}, {2, 3}, {1, 3}}
	result, _ := HanoiMoves(3)
	check(1, sameMoves(result, expected3), "n=3 matches the prompt | Got: "+show(result))

	result, _ = HanoiMoves(1)
	check(2, sameMoves(result, []Move{{1, 3}}), "n=1 | Expected: [(1, 3)], Got: "+show(result))

	result, _ = HanoiMoves(0)
	check(3, len(result) == 0, "n=0 | Expected: [], Got: "+show(result))

	ten, _ := HanoiMoves(10)
	count := len(ten)
	check(4, count == 1023, fmt.Sprintf("n=10 needs 2^10 - 1 moves | Expected: 1023, Got: %d", count))

	// Output is captured through an injectable writer rather than by swapping os.Stdout.
	var buffer bytes.Buffer
	_ = printHanoiTo(&buffer, 3)
	printed := buffer.String()
	expectedText := "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n"
	check(5, printed == expectedText, "printed output matches the prompt | Got: "+strings.ReplaceAll(printed, "\n", "\\n"))

	five, _ := HanoiMoves(5)
	valid := IsValidSolution(5, five)
	check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3")

	countsOk := true
	for i := 1; i < 9; i++ {
		m, _ := HanoiMoves(i)
		countsOk = countsOk && len(m) == (1<<i)-1
	}
	check(7, countsOk, "move count is 2^n - 1 for n = 1..8")

	_, err := HanoiMoves(-1)
	check(8, err != nil, "n=-1 returns an error")

	// The rods can be renamed; the replay oracle also rejects a corrupted solution.
	renamed, _ := HanoiMovesWithRods(2, 3, 2, 1)
	renamedOk := sameMoves(renamed, []Move{{3, 2}, {3, 1}, {2, 1}})
	broken, _ := HanoiMoves(3)
	first := broken[0]
	broken[0] = Move{first[1], first[0]} // moves from the empty rod 3
	two, _ := HanoiMoves(2)
	check(9, renamedOk && !IsValidSolution(3, broken) && !IsValidSolution(3, two),
		"custom rod numbering works and the replay check rejects corrupted or incomplete solutions")

	if failures > 0 {
		os.Exit(1)
	}
}
