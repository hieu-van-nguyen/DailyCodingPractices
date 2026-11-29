//go:build ignore

// This problem was asked by Microsoft.
//
// Suppose an arithmetic expression is given as a binary tree. Each leaf is
// an integer and each internal node is one of '+', '-', '*', or '/'.
//
// Given the root to such a tree, write a function to evaluate it.
//
// For example, given the following tree:
//
//     *
//    / \
//   +    +
//  / \  / \
// 3  2  4  5
//
// You should return 45, as it is (3 + 2) * (4 + 5).

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"strconv"
)

// Sentinel errors (Java: ArithmeticException, NoSuchElementException, IllegalArgumentException).
var (
	ErrDivisionByZero  = errors.New("division by zero")
	ErrUnknownOperator = errors.New("unknown operator")
	ErrInvalidTree     = errors.New("invalid tree")
)

// Node is a tree node. A leaf holds a number (any Go integer or float type); an internal node holds one of the
// operator strings "+", "-", "*" or "/" and has both children.
type Node struct {
	Val   any
	Left  *Node
	Right *Node
}

// NewNode returns a node holding val with the given children (nil for none).
func NewNode(val any, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

// toNumber converts any Go numeric value to float64.
func toNumber(val any) (float64, bool) {
	switch v := val.(type) {
	case int:
		return float64(v), true
	case int8:
		return float64(v), true
	case int16:
		return float64(v), true
	case int32:
		return float64(v), true
	case int64:
		return float64(v), true
	case uint:
		return float64(v), true
	case uint8:
		return float64(v), true
	case uint16:
		return float64(v), true
	case uint32:
		return float64(v), true
	case uint64:
		return float64(v), true
	case float32:
		return float64(v), true
	case float64:
		return v, true
	}
	return 0, false
}

// Evaluate does a post-order recursion: a leaf (no children) evaluates to its own integer value; an internal
// node evaluates both subtrees first, then applies its operator to the two results.
//
// Arithmetic is done in float64 (Python's int arithmetic is unbounded and '/' is true division, so 20 / 4 is
// 5.0); integer results are therefore exact up to 2^53. Division by zero returns ErrDivisionByZero, an unknown
// operator returns ErrUnknownOperator, and a nil root, a node with only one child, or a leaf that is not a
// number returns ErrInvalidTree (all wrapped, so use errors.Is).
//
// Time Complexity: O(n)
// Space Complexity: O(h), where h is the tree height
func Evaluate(root *Node) (float64, error) {
	if root == nil {
		return 0, fmt.Errorf("%w: missing operand", ErrInvalidTree)
	}
	if root.Left == nil && root.Right == nil {
		value, ok := toNumber(root.Val)
		if !ok {
			return 0, fmt.Errorf("%w: a leaf must hold a number", ErrInvalidTree)
		}
		return value, nil
	}

	leftVal, err := Evaluate(root.Left)
	if err != nil {
		return 0, err
	}
	rightVal, err := Evaluate(root.Right)
	if err != nil {
		return 0, err
	}
	op, ok := root.Val.(string)
	if !ok {
		return 0, fmt.Errorf("%w: %v", ErrUnknownOperator, root.Val)
	}
	switch op {
	case "+":
		return leftVal + rightVal, nil
	case "-":
		return leftVal - rightVal, nil
	case "*":
		return leftVal * rightVal, nil
	case "/":
		if rightVal == 0 {
			return 0, ErrDivisionByZero
		}
		return leftVal / rightVal, nil
	default:
		return 0, fmt.Errorf("%w: %v", ErrUnknownOperator, root.Val)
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

// javaDouble formats like Java's Double.toString for the values used here (whole numbers print as 45.0).
func javaDouble(value float64) string {
	if value == math.Trunc(value) && math.Abs(value) < 1e7 {
		return strconv.FormatFloat(value, 'f', 1, 64)
	}
	return strconv.FormatFloat(value, 'g', -1, 64)
}

func main() {
	//     *
	//    / \
	//   +    +
	//  / \  / \
	// 3  2  4  5
	leaf := func(v int) *Node { return NewNode(v, nil, nil) }
	tree := NewNode("*", NewNode("+", leaf(3), leaf(2)), NewNode("+", leaf(4), leaf(5)))

	roots := []*Node{
		tree,
		leaf(7), // single leaf
		NewNode("-", leaf(10), leaf(3)),
		NewNode("/", leaf(20), leaf(4)),
		NewNode("+", NewNode("*", leaf(2), leaf(3)), leaf(4)), // (2*3)+4
	}
	expecteds := []float64{45, 7, 7, 5.0, 10}
	number := 0
	for i := range roots {
		number++
		result, _ := Evaluate(roots[i])
		check(number, result == expecteds[i], fmt.Sprintf("Expected: %s, Got: %s", javaDouble(expecteds[i]), javaDouble(result)))
	}

	number++
	_, err := Evaluate(NewNode("/", leaf(1), leaf(0)))
	check(number, errors.Is(err, ErrDivisionByZero), "division by zero returns ErrDivisionByZero")

	number++
	_, err = Evaluate(NewNode("%", leaf(1), leaf(2)))
	check(number, errors.Is(err, ErrUnknownOperator), "an unknown operator returns ErrUnknownOperator")

	number++
	_, err = Evaluate(NewNode("+", leaf(1), nil))
	check(number, errors.Is(err, ErrInvalidTree), "an operator with a missing operand returns ErrInvalidTree")

	number++
	// 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
	fractional, _ := Evaluate(NewNode("*", NewNode("/", leaf(1), leaf(2)), leaf(4)))
	check(number, fractional == 2.0, fmt.Sprintf("division is true division: (1 / 2) * 4 | Expected: 2.0, Got: %s", javaDouble(fractional)))

	if failures > 0 {
		os.Exit(1)
	}
}
